import { PlusOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Input } from "antd";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { STATUS_LABELS, STATUSES, type Status } from "@shared";
import { usePatients } from "../api/patients";
import { PatientTable, type RosterSort } from "../components/PatientTable";
import { ListSkeleton, Notice } from "../components/States";
import { StatusCards } from "../components/StatusCards";
import { usePatientPanel } from "../components/usePatientPanel";
import { matchesSearch } from "../lib/format";
import { summarizeRoster } from "../lib/roster";

const BY_NAME: RosterSort = { column: "name", order: "ascend" };
const LONGEST_WAITING: RosterSort = { column: "waiting", order: "descend" };

const isStatus = (value: string | null): value is Status => STATUSES.includes(value as Status);

export function RosterPage() {
  const { data: patients, isPending, isError, error, refetch } = usePatients();
  const { panel, openPanel } = usePatientPanel();

  // The status filter lives in the URL so it survives a refresh and the back button.
  // The search text does not: it is a patient's name, and URLs end up in browser history and logs.
  const [searchParams] = useSearchParams();
  const statusParam = searchParams.get("status");
  const selected = isStatus(statusParam) ? statusParam : null;
  const [query, setQuery] = useState("");

  // Families still on their way in are listed longest-waiting first, until a column header is clicked.
  const [chosenSort, setChosenSort] = useState<RosterSort | null>(null);
  const sort = chosenSort ?? (selected === "inquiry" || selected === "onboarding" ? LONGEST_WAITING : BY_NAME);

  const summary = useMemo(() => (patients ? summarizeRoster(patients) : null), [patients]);
  const visible = useMemo(
    () => (patients ?? []).filter((patient) => (!selected || patient.status === selected) && matchesSearch(patient, query)),
    [patients, selected, query],
  );

  return (
    <>
      <div className="page-head">
        <h1 className="page-title">Patients</h1>
        <Button type="primary" shape="round" icon={<PlusOutlined />} onClick={() => openPanel()}>
          Add patient
        </Button>
      </div>

      <StatusCards summary={summary} selected={selected} />

      <div className="toolbar">
        <Input
          className="toolbar-search"
          type="search"
          prefix={<SearchOutlined className="muted" />}
          placeholder="Search by name"
          aria-label="Search patients by name"
          autoComplete="off"
          allowClear
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {patients && patients.length > 0 && (
          <span className="muted" aria-live="polite">
            Showing {visible.length} of {patients.length} patients
          </span>
        )}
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
          onAction={() => openPanel()}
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
        <PatientTable patients={visible} sort={sort} onSortChange={setChosenSort} onNeedsDetails={openPanel} />
      )}

      {panel}
    </>
  );
}
