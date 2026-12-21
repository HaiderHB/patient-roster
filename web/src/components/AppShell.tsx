import type { ReactNode } from "react";
import { Link } from "react-router";

/** Three dots, one per stage a patient moves through. The same mark is the favicon. */
function Mark() {
  return (
    <span aria-hidden className="flex h-7 items-center gap-1 rounded-md bg-ink px-2">
      <span className="size-1.5 rounded-full bg-inquiry" />
      <span className="size-1.5 rounded-full bg-onboarding" />
      <span className="size-1.5 rounded-full bg-active" />
    </span>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 text-[17px] font-semibold tracking-tight">
            <Mark />
            Roster
          </Link>
          <p className="text-right text-sm text-muted">
            Demo data<span className="hidden sm:inline">. Every patient here is fictional.</span>
          </p>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
