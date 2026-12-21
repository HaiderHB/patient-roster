import { daysSince, STATUS_LABELS, type StatusChange } from "@shared";
import { formatDay } from "../lib/format";
import { STATUS_STYLES } from "../lib/status";

const duration = (days: number) => (days === 0 ? "less than a day" : days === 1 ? "1 day" : `${days} days`);

/** Every status the patient has been in, newest first, with how long each lasted. */
export function StatusTimeline({ history }: { history: StatusChange[] }) {
  const entries = history
    .map((change, index) => {
      const next = history[index + 1];
      return {
        ...change,
        isCurrent: !next,
        // A stage lasts until the next change, or until now if it is the current one.
        days: daysSince(change.at, next ? new Date(next.at) : new Date()),
      };
    })
    .reverse();

  return (
    <ol className="relative space-y-5 before:absolute before:bottom-2 before:left-[5px] before:top-2 before:w-px before:bg-line">
      {entries.map((entry) => (
        <li key={entry.at} className="relative pl-7">
          <span aria-hidden className={`absolute left-0 top-1.5 size-[11px] rounded-full ring-4 ring-surface ${STATUS_STYLES[entry.to].dot}`} />
          <p className="font-semibold">
            {entry.from ? `Moved to ${STATUS_LABELS[entry.to]}` : `Added as ${STATUS_LABELS[entry.to]}`}
          </p>
          <p className="text-sm text-muted">
            {formatDay(entry.at)}. {entry.isCurrent ? `In this status for ${duration(entry.days)}.` : `Stayed ${duration(entry.days)}.`}
          </p>
        </li>
      ))}
    </ol>
  );
}
