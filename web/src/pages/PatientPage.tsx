import { ArrowLeft, Pencil } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, useParams } from "react-router";
import { describeMissing, formatAge, formatUsDate } from "@shared";
import { ApiError } from "../api/client";
import { usePatient } from "../api/patients";
import { PatientFormPanel } from "../components/PatientFormPanel";
import { Notice } from "../components/States";
import { StatusMenu } from "../components/StatusMenu";
import { StatusTimeline } from "../components/StatusTimeline";
import { Button } from "../components/ui";
import { addressLines, fullName } from "../lib/format";

export function PatientPage() {
  const { id = "" } = useParams();
  const { data, isPending, isError, error, refetch } = usePatient(id);
  const [panel, setPanel] = useState<{ wantsActive: boolean } | null>(null);

  if (isPending) {
    return <div role="status" aria-label="Loading patient" className="h-64 animate-pulse rounded-xl bg-line/60" />;
  }
  if (isError) {
    return error instanceof ApiError && error.status === 404 ? (
      <Notice title="Patient not found" body="The link may be wrong." linkLabel="Go to all patients" linkTo="/" />
    ) : (
      <Notice title="This patient didn't load" body={error.message} actionLabel="Try again" onAction={() => void refetch()} />
    );
  }

  const { patient, statusHistory } = data;
  const address = addressLines(patient.address);
  // A churned record is closed, so nothing is being asked of it.
  const missing = patient.status === "churned" ? null : describeMissing(patient);

  return (
    <>
      <Link to="/" className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft aria-hidden className="size-4" />
        All patients
      </Link>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{fullName(patient)}</h1>
          <p className="mt-1 text-muted">
            {patient.dateOfBirth
              ? `Age ${formatAge(patient.dateOfBirth)}, born ${formatUsDate(patient.dateOfBirth)}`
              : "Date of birth not entered yet"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <StatusMenu patient={patient} onNeedsDetails={() => setPanel({ wantsActive: true })} />
          <Button onClick={() => setPanel({ wantsActive: false })}>
            <Pencil aria-hidden className="size-4" />
            Edit
          </Button>
        </div>
      </div>

      {missing && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-inquiry/40 bg-inquiry-soft px-5 py-3.5 text-inquiry-ink">
          <p>This record needs a {missing} before the patient can be Active.</p>
          <button
            type="button"
            onClick={() => setPanel({ wantsActive: false })}
            className="font-semibold underline underline-offset-4"
          >
            Add details
          </button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-labelledby="details-heading" className="rounded-xl border border-line bg-surface p-6">
          <h2 id="details-heading" className="mb-4 text-lg font-semibold">
            Details
          </h2>
          <dl className="divide-y divide-line">
            <Detail term="Legal name">{fullName(patient)}</Detail>
            <Detail term="Date of birth">{patient.dateOfBirth ? formatUsDate(patient.dateOfBirth) : null}</Detail>
            <Detail term="Address">
              {address.length > 0 ? address.map((line) => <span key={line} className="block">{line}</span>) : null}
            </Detail>
          </dl>
        </section>

        <section aria-labelledby="history-heading" className="rounded-xl border border-line bg-surface p-6">
          <h2 id="history-heading" className="mb-4 text-lg font-semibold">
            Status history
          </h2>
          <StatusTimeline history={statusHistory} />
        </section>
      </div>

      <PatientFormPanel
        key={panel ? `open-${panel.wantsActive}` : "closed"}
        open={panel !== null}
        onClose={() => setPanel(null)}
        patient={patient}
        wantsActive={panel?.wantsActive}
      />
    </>
  );
}

function Detail({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-3.5 sm:grid-cols-[10rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted sm:pt-0.5">{term}</dt>
      <dd>{children ?? <span className="text-muted">Not entered yet</span>}</dd>
    </div>
  );
}
