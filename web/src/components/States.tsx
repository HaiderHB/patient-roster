import { Button, Empty, Skeleton } from "antd";
import { Link } from "react-router";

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
    <Empty
      className="notice"
      image={Empty.PRESENTED_IMAGE_SIMPLE}
      description={
        <>
          <span className="notice-title">{title}</span>
          <span className="muted">{body}</span>
        </>
      }
    >
      {actionLabel && onAction && <Button onClick={onAction}>{actionLabel}</Button>}
      {linkLabel && linkTo && <Link to={linkTo}>{linkLabel}</Link>}
    </Empty>
  );
}

/** Grey bars in place of the roster while it loads. */
export function ListSkeleton() {
  return (
    <div role="status" aria-label="Loading patients">
      <Skeleton active title={false} paragraph={{ rows: 8, width: "100%" }} />
    </div>
  );
}
