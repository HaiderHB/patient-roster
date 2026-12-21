import type { Status } from "@shared";

/**
 * Class names per status. Written out in full because Tailwind only generates
 * the classes it can find as complete strings in the source.
 */
export const STATUS_STYLES: Record<Status, { dot: string; badge: string }> = {
  inquiry: { dot: "bg-inquiry", badge: "bg-inquiry-soft text-inquiry-ink" },
  onboarding: { dot: "bg-onboarding", badge: "bg-onboarding-soft text-onboarding-ink" },
  active: { dot: "bg-active", badge: "bg-active-soft text-active-ink" },
  churned: { dot: "bg-churned", badge: "bg-churned-soft text-churned-ink" },
};
