import { TeamOutlined } from "@ant-design/icons";
import { Tooltip } from "antd";
import type { ReactNode } from "react";
import { Link } from "react-router";

/**
 * The frame around every page: a top bar naming the practice, and a slim icon
 * rail for the app's sections. There is one section today, so one icon.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="shell">
      <header className="topbar">
        <Link to="/" className="brand">
          Roster
        </Link>
        <span aria-hidden className="topbar-divider" />
        <span className="practice">
          <span className="practice-state">NJ</span>
          Demo practice
        </span>
        <span className="topbar-right">
          <span className="env">Demo data</span>
          <span className="topbar-note muted">Every patient here is fictional</span>
        </span>
      </header>

      <nav className="rail" aria-label="Sections">
        <Tooltip title="Patients" placement="right">
          <Link to="/" className="rail-item active" aria-label="Patients" aria-current="page">
            <TeamOutlined />
          </Link>
        </Tooltip>
      </nav>

      <main className="page">{children}</main>
    </div>
  );
}
