import { Link } from "react-router";
import { daysSince, describeMissing, formatAge, formatUsDate, type Patient } from "@shared";
import { cityAndState, daysLabel, rosterName } from "../lib/format";
import { StatusMenu } from "./StatusMenu";

interface Props {
  patients: Patient[];
  /** Opens the edit panel for a patient whose record is incomplete. */
  onNeedsDetails: (patient: Patient, wantsActive: boolean) => void;
}

const headerCell = "px-4 py-3 font-medium";
const cell = "px-4 py-3.5 align-top";

/** Shown in place of a value that has not been entered yet. */
function NotEntered() {
  return (
    <span className="text-muted/50" title="Not entered yet">
      <span aria-hidden>&ndash;</span>
      <span className="sr-only">Not entered yet</span>
    </span>
  );
}

export function PatientList({ patients, onNeedsDetails }: Props) {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <table className="w-full text-left text-[15px]">
        <thead className="border-b border-line bg-ground/50 text-sm text-muted">
          <tr>
            <th scope="col" className={`${headerCell} sm:pl-5`}>Name</th>
            <th scope="col" className={`${headerCell} hidden md:table-cell`}>Age</th>
            <th scope="col" className={`${headerCell} hidden lg:table-cell`}>Date of birth</th>
            <th scope="col" className={headerCell}>Status</th>
            <th scope="col" className={`${headerCell} hidden sm:table-cell`}>In this status</th>
            <th scope="col" className={`${headerCell} hidden lg:table-cell`}>City</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {patients.map((patient) => (
            <PatientRow key={patient.id} patient={patient} onNeedsDetails={onNeedsDetails} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PatientRow({ patient, onNeedsDetails }: { patient: Patient; onNeedsDetails: Props["onNeedsDetails"] }) {
  const age = patient.dateOfBirth ? formatAge(patient.dateOfBirth) : null;
  const city = cityAndState(patient.address);
  const inStatus = daysLabel(daysSince(patient.statusSince));
  // Only flag missing details while the family is still on the way in.
  const stillComingIn = patient.status === "inquiry" || patient.status === "onboarding";
  const missing = stillComingIn ? describeMissing(patient) : null;

  return (
    <tr className="hover:bg-ground/50">
      <td className={`${cell} sm:pl-5`}>
        <Link to={`/patients/${patient.id}`} className="font-semibold underline-offset-4 hover:underline">
          {rosterName(patient)}
        </Link>
        {/* On small screens the hidden columns fold in under the name. */}
        {(age || city) && <p className="mt-0.5 text-sm text-muted md:hidden">{[age, city].filter(Boolean).join(", ")}</p>}
        {missing && (
          <button
            type="button"
            onClick={() => onNeedsDetails(patient, false)}
            className="mt-0.5 block text-left text-sm text-muted underline decoration-line-strong underline-offset-4 hover:text-ink"
          >
            Add {missing}
          </button>
        )}
      </td>
      <td className={`${cell} hidden tabular-nums md:table-cell`}>{age ?? <NotEntered />}</td>
      <td className={`${cell} hidden tabular-nums lg:table-cell`}>
        {patient.dateOfBirth ? formatUsDate(patient.dateOfBirth) : <NotEntered />}
      </td>
      <td className={cell}>
        <StatusMenu patient={patient} onNeedsDetails={(p) => onNeedsDetails(p, true)} />
        <p className="mt-1 text-sm text-muted sm:hidden">{inStatus}</p>
      </td>
      <td className={`${cell} hidden tabular-nums text-muted sm:table-cell`}>{inStatus}</td>
      <td className={`${cell} hidden lg:table-cell`}>{city ?? <NotEntered />}</td>
    </tr>
  );
}
