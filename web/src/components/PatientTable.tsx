import { Table, type TableColumnsType } from "antd";
import { Link } from "react-router";
import { daysSince, describeMissing, formatAge, formatUsDate, type Patient } from "@shared";
import { cityAndState, daysLabel, rosterName } from "../lib/format";
import { StatusMenu } from "./StatusMenu";

export interface RosterSort {
  column: "name" | "waiting";
  order: "ascend" | "descend";
}

interface Props {
  patients: Patient[];
  sort: RosterSort;
  onSortChange: (sort: RosterSort) => void;
  /** Opens the edit panel for a patient whose record is incomplete. */
  onNeedsDetails: (patient: Patient, wantsActive: boolean) => void;
}

const byName = (a: Patient, b: Patient) =>
  a.lastName.localeCompare(b.lastName, "en", { sensitivity: "base" }) ||
  a.firstName.localeCompare(b.firstName, "en", { sensitivity: "base" });

// Ascending means fewest days in the status first, so the later start date sorts first.
const byDaysInStatus = (a: Patient, b: Patient) => b.statusSince.localeCompare(a.statusSince);

/** Shown in place of a value that has not been entered yet. */
function NotEntered() {
  return (
    <span className="muted">
      <span aria-hidden>&ndash;</span>
      <span className="sr-only">Not entered yet</span>
    </span>
  );
}

export function PatientTable({ patients, sort, onSortChange, onNeedsDetails }: Props) {
  const orderOf = (column: RosterSort["column"]) => (sort.column === column ? sort.order : null);

  const columns: TableColumnsType<Patient> = [
    {
      key: "name",
      title: "Name",
      className: "cell-wrap",
      sorter: byName,
      sortOrder: orderOf("name"),
      render: (_, patient) => <NameCell patient={patient} onNeedsDetails={onNeedsDetails} />,
    },
    {
      key: "age",
      title: "Age",
      responsive: ["md"],
      className: "tabular",
      render: (_, patient) => (patient.dateOfBirth ? formatAge(patient.dateOfBirth) : <NotEntered />),
    },
    {
      key: "dateOfBirth",
      title: "Date of birth",
      responsive: ["lg"],
      className: "tabular",
      render: (_, patient) => (patient.dateOfBirth ? formatUsDate(patient.dateOfBirth) : <NotEntered />),
    },
    {
      key: "status",
      title: "Status",
      render: (_, patient) => (
        <>
          <StatusMenu patient={patient} onNeedsDetails={(p) => onNeedsDetails(p, true)} />
          <div className="cell-sub below-sm">{daysLabel(daysSince(patient.statusSince))}</div>
        </>
      ),
    },
    {
      key: "waiting",
      title: "In this status",
      responsive: ["sm"],
      className: "tabular",
      sorter: byDaysInStatus,
      sortOrder: orderOf("waiting"),
      render: (_, patient) => daysLabel(daysSince(patient.statusSince)),
    },
    {
      key: "city",
      title: "City",
      className: "cell-wrap",
      responsive: ["lg"],
      render: (_, patient) => cityAndState(patient.address) ?? <NotEntered />,
    },
  ];

  return (
    <Table
      rowKey="id"
      size="small"
      columns={columns}
      dataSource={patients}
      pagination={false}
      // Two-state sorting: a column is always ascending or descending, never "unsorted".
      sortDirections={["ascend", "descend", "ascend"]}
      onChange={(_pagination, _filters, sorter) => {
        const { columnKey, order } = Array.isArray(sorter) ? sorter[0]! : sorter;
        if ((columnKey === "name" || columnKey === "waiting") && order) onSortChange({ column: columnKey, order });
      }}
    />
  );
}

function NameCell({ patient, onNeedsDetails }: Pick<Props, "onNeedsDetails"> & { patient: Patient }) {
  const age = patient.dateOfBirth ? formatAge(patient.dateOfBirth) : null;
  const city = cityAndState(patient.address);
  // Only flag missing details while the family is still on the way in.
  const stillComingIn = patient.status === "inquiry" || patient.status === "onboarding";
  const missing = stillComingIn ? describeMissing(patient) : null;

  return (
    <>
      <Link to={`/patients/${patient.id}`} className="name-link">
        {rosterName(patient)}
      </Link>
      {/* On narrow screens the Age and City columns are hidden, so they fold in here. */}
      {(age || city) && <div className="cell-sub below-md">{[age, city].filter(Boolean).join(", ")}</div>}
      {missing && (
        <div>
          <button type="button" className="link-button" onClick={() => onNeedsDetails(patient, false)}>
            Add {missing}
          </button>
        </div>
      )}
    </>
  );
}
