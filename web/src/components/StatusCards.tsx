import { Link } from "react-router";
import { STATUS_LABELS, STATUSES, type Status } from "@shared";
import { daysLabel } from "../lib/format";
import type { RosterSummary } from "../lib/roster";
import { STATUS_DOT_COLOR } from "../lib/status";

interface Props {
  summary: RosterSummary;
  selected: Status | null;
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** The one line under each count: the fact about that stage most worth acting on. */
function noteFor(status: Status, summary: RosterSummary): string {
  if (status === "inquiry" || status === "onboarding") {
    const longest = summary.longestWait[status];
    return longest === null ? "Nobody waiting" : `Longest wait: ${daysLabel(longest).toLowerCase()}`;
  }
  const recent = summary.recent[status];
  return status === "active" ? `${recent} started in the last 30 days` : `${recent} in the last 30 days`;
}

/**
 * The status filter, as a card per stage in the order a family moves through
 * them. Each card is a link, so the filter lives in the URL.
 */
export function StatusCards({ summary, selected }: Props) {
  return (
    <nav aria-label="Filter by status" className="stat-row">
      <StatCard
        to="/"
        label="All patients"
        count={summary.total}
        note={
          summary.needDetails === 0
            ? "Every incoming record is complete"
            : `${plural(summary.needDetails, "record needs", "records need")} details`
        }
        selected={selected === null}
      />
      {STATUSES.map((status) => (
        <StatCard
          key={status}
          to={`/?status=${status}`}
          status={status}
          label={STATUS_LABELS[status]}
          count={summary.counts[status]}
          note={noteFor(status, summary)}
          selected={selected === status}
        />
      ))}
    </nav>
  );
}

interface StatCardProps {
  to: string;
  label: string;
  count: number;
  note: string;
  selected: boolean;
  status?: Status;
}

function StatCard({ to, label, count, note, selected, status }: StatCardProps) {
  return (
    <Link to={to} className="stat" aria-current={selected ? "page" : undefined}>
      <span className="stat-label">
        {status && <span aria-hidden className="dot" style={{ background: STATUS_DOT_COLOR[status] }} />}
        {label}
      </span>
      <span className="stat-value">{count}</span>
      <span className="stat-note">{note}</span>
    </Link>
  );
}
