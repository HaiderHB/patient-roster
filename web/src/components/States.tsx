import { Link } from "react-router";
import { Button } from "./ui";

interface NoticeProps {
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
  linkLabel?: string;
  linkTo?: string;
}

/** An empty or failed screen: what happened, and the one thing to do next. */
export function Notice({ title, body, actionLabel, onAction, linkLabel, linkTo }: NoticeProps) {
  return (
    <div className="rounded-xl border border-dashed border-line-strong bg-surface px-6 py-14 text-center">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mx-auto mt-1 max-w-md text-muted">{body}</p>
      {actionLabel && onAction && (
        <Button className="mt-5" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
      {linkLabel && linkTo && (
        <Link to={linkTo} className="mt-5 inline-block font-semibold underline underline-offset-4">
          {linkLabel}
        </Link>
      )}
    </div>
  );
}

/** Grey bars in the shape of the roster while it loads. */
export function ListSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading patients" className="overflow-hidden rounded-xl border border-line bg-surface">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-6 border-b border-line px-5 py-4 last:border-b-0">
          <div className="h-4 w-44 animate-pulse rounded bg-line" />
          <div className="hidden h-4 w-12 animate-pulse rounded bg-line md:block" />
          <div className="ml-auto h-6 w-28 animate-pulse rounded-full bg-line" />
        </div>
      ))}
    </div>
  );
}
