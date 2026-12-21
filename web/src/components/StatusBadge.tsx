import { STATUS_LABELS, type Status } from "@shared";
import { STATUS_STYLES } from "../lib/status";

export function StatusDot({ status }: { status: Status }) {
  return <span aria-hidden className={`size-2 shrink-0 rounded-full ${STATUS_STYLES[status].dot}`} />;
}

/** The status as a word with a coloured dot, so it never relies on colour alone. */
export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-semibold ${STATUS_STYLES[status].badge}`}>
      <StatusDot status={status} />
      {STATUS_LABELS[status]}
    </span>
  );
}
