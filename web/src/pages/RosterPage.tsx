import { Plus, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { STATUS_LABELS, STATUSES, type Patient, type Status } from "@shared";
import { usePatients } from "../api/patients";
import { PatientFormPanel } from "../components/PatientFormPanel";
import { PatientList } from "../components/PatientList";
import { ListSkeleton, Notice } from "../components/States";
import { StatusTabs } from "../components/StatusTabs";
import { Button, inputClass } from "../components/ui";
import { matchesSearch } from "../lib/format";

type Sort = "name" | "waiting";
type Panel = { patient?: Patient; wantsActive?: boolean } | null;

const isStatus = (value: string | null): value is Status => STATUSES.includes(value as Status);

function countByStatus(patients: Patient[]): Record<Status, number> {
  const counts: Record<Status, number> = { inquiry: 0, onboarding: 0, active: 0, churned: 0 };
  for (const patient of patients) counts[patient.status] += 1;
  return counts;
}

export function RosterPage() {
  const { data: patients, isPending, isError, error, refetch } = usePatients();

  // The status filter lives in the URL so it survives a refresh and the back button.
  // The search text does not: it is a patient's name, and URLs end up in browser history and logs.
  const [searchParams] = useSearchParams();
  const statusParam = searchParams.get("status");
  const selected = isStatus(statusParam) ? statusParam : null;
  const [query, setQuery] = useState("");

  // Families still on their way in are listed longest-waiting first unless a sort is chosen.
  const [chosenSort, setChosenSort] = useState<Sort | null>(null);
  const sort = chosenSort ?? (selected === "inquiry" || selected === "onboarding" ? "waiting" : "name");

  const [panel, setPanel] = useState<Panel>(null);

  const counts = useMemo(() => countByStatus(patients ?? []), [patients]);
  const visible = useMemo(() => {
    const rows = (patients ?? []).filter(
      (patient) => (!selected || patient.status === selected) && matchesSearch(patient, query),
    );
    // The API returns patients sorted by name already.
    return sort === "waiting" ? [...rows].sort((a, b) => a.statusSince.localeCompare(b.statusSince)) : rows;
  }, [patients, selected, query, sort]);

  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">Patients</h1>
        <Button variant="primary" onClick={() => setPanel({})}>
          <Plus aria-hidden className="size-4" />
          Add patient
        </Button>
      </div>

      <StatusTabs counts={counts} total={patients?.length ?? 0} selected={selected} />

      <div className="mb-4 mt-6 flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1 sm:max-w-sm">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name"
            aria-label="Search patients by name"
            autoComplete="off"
            className={`${inputClass} pl-9 pr-9 [&::-webkit-search-cancel-button]:hidden`}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-ink"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
        <label className="ml-auto flex items-center gap-2 whitespace-nowrap text-sm text-muted">
          Sort by
          <select
            value={sort}
            onChange={(event) => setChosenSort(event.target.value as Sort)}
            className={`${inputClass} w-auto pr-8 text-sm text-ink`}
          >
            <option value="name">Name</option>
            <option value="waiting">Longest in status</option>
          </select>
        </label>
      </div>

      {isPending ? (
        <ListSkeleton />
      ) : isError ? (
        <Notice title="The roster didn't load" body={error.message} actionLabel="Try again" onAction={() => void refetch()} />
      ) : patients.length === 0 ? (
        <Notice
          title="No patients yet"
          body="Add the first one. An inquiry only needs a name."
          actionLabel="Add patient"
          onAction={() => setPanel({})}
        />
      ) : visible.length === 0 ? (
        <Notice
          title="No patients match"
          body={
            query
              ? `Nobody${selected ? ` in ${STATUS_LABELS[selected]}` : ""} has a name matching "${query}".`
              : `Nobody is in ${selected ? STATUS_LABELS[selected] : "this view"} right now.`
          }
          actionLabel={query ? "Clear search" : undefined}
          onAction={() => setQuery("")}
        />
      ) : (
        <>
          <PatientList patients={visible} onNeedsDetails={(patient, wantsActive) => setPanel({ patient, wantsActive })} />
          <p className="mt-3 text-sm text-muted" aria-live="polite">
            Showing {visible.length} of {patients.length} patients
          </p>
        </>
      )}

      <PatientFormPanel
        // A fresh form each time it opens, so no state leaks from the last patient.
        key={panel ? `${panel.patient?.id ?? "new"}-${panel.wantsActive}` : "closed"}
        open={panel !== null}
        onClose={() => setPanel(null)}
        patient={panel?.patient}
        wantsActive={panel?.wantsActive}
      />
    </>
  );
}
