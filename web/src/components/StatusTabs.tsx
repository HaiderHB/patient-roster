import { ChevronRight } from "lucide-react";
import { Fragment } from "react";
import { Link } from "react-router";
import { STATUS_LABELS, type Status } from "@shared";
import { StatusDot } from "./StatusBadge";

interface Props {
  counts: Record<Status, number>;
  total: number;
  selected: Status | null;
}

// The three stages a family moves through, in order. Churned is the way out, so it sits apart.
const PIPELINE: Status[] = ["inquiry", "onboarding", "active"];

/** The status filter, drawn as the path a patient takes, with a count at each stage. */
export function StatusTabs({ counts, total, selected }: Props) {
  return (
    <nav aria-label="Filter by status" className="overflow-x-auto">
      <ul className="flex min-w-max items-stretch gap-1 rounded-xl border border-line bg-surface p-1.5">
        <Tab label="All patients" count={total} selected={selected === null} />
        <Divider />
        {PIPELINE.map((status, index) => (
          <Fragment key={status}>
            {index > 0 && (
              <li aria-hidden className="flex items-center text-line-strong">
                <ChevronRight className="size-4" />
              </li>
            )}
            <Tab status={status} label={STATUS_LABELS[status]} count={counts[status]} selected={selected === status} />
          </Fragment>
        ))}
        <Divider />
        <Tab status="churned" label={STATUS_LABELS.churned} count={counts.churned} selected={selected === "churned"} />
      </ul>
    </nav>
  );
}

function Divider() {
  return <li aria-hidden className="mx-1 w-px self-stretch bg-line" />;
}

function Tab({ status, label, count, selected }: { status?: Status; label: string; count: number; selected: boolean }) {
  return (
    <li className="flex-1">
      <Link
        to={{ pathname: "/", search: status ? `?status=${status}` : "" }}
        aria-current={selected ? "page" : undefined}
        aria-label={`${label}: ${count}`}
        className={`flex min-w-28 flex-col gap-1 rounded-lg px-4 py-2.5 transition-colors ${
          selected ? "bg-ink text-white" : "hover:bg-ground"
        }`}
      >
        <span className="text-2xl font-semibold leading-none tabular-nums">{count}</span>
        <span className={`flex items-center gap-1.5 text-sm ${selected ? "text-white/85" : "text-muted"}`}>
          {status && <StatusDot status={status} />}
          {label}
        </span>
      </Link>
    </li>
  );
}
