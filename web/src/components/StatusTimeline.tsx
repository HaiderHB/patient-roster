import { Timeline } from "antd";
import { daysSince, STATUS_LABELS, type StatusChange } from "@shared";
import { formatDay } from "../lib/format";
import { STATUS_DOT_COLOR } from "../lib/status";

const duration = (days: number) => (days === 0 ? "less than a day" : days === 1 ? "1 day" : `${days} days`);

/** Every status the patient has been in, newest first, with how long each lasted. */
export function StatusTimeline({ history }: { history: StatusChange[] }) {
  const items = history
    .map((change, index) => {
      const next = history[index + 1];
      // A stage lasts until the next change, or until now if it is the current one.
      const days = daysSince(change.at, next ? new Date(next.at) : new Date());
      return {
        key: change.at,
        color: STATUS_DOT_COLOR[change.to],
        content: (
          <>
            <strong>{change.from ? `Moved to ${STATUS_LABELS[change.to]}` : `Added as ${STATUS_LABELS[change.to]}`}</strong>
            <div className="cell-sub">
              {formatDay(change.at)}. {next ? `Stayed ${duration(days)}.` : `In this status for ${duration(days)}.`}
            </div>
          </>
        ),
      };
    })
    .reverse();

  return <Timeline items={items} />;
}
