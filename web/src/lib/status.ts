import type { CSSProperties } from "react";
import type { Status } from "@shared";

/**
 * Colours per status, from Ant Design's gold, blue, green and grey palettes.
 * Colour means status and nothing else in this app. The text shades are darker
 * than Ant Design's preset tags, so each small label has at least 4.5:1
 * contrast against its own background.
 */
export const STATUS_TAG_STYLE: Record<Status, CSSProperties> = {
  inquiry: { color: "#874d00", background: "#fffbe6", borderColor: "#ffe58f" },
  onboarding: { color: "#0958d9", background: "#e6f4ff", borderColor: "#91caff" },
  active: { color: "#237804", background: "#f6ffed", borderColor: "#b7eb8f" },
  churned: { color: "#434343", background: "#fafafa", borderColor: "#d9d9d9" },
};

/** The matching solid colour, for dots in the summary cards, menu and timeline. */
export const STATUS_DOT_COLOR: Record<Status, string> = {
  inquiry: "#faad14",
  onboarding: "#1677ff",
  active: "#52c41a",
  churned: "#8c8c8c",
};
