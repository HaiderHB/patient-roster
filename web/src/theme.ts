import type { ThemeConfig } from "antd";

/**
 * The look, in one place. It follows the practice software this app would sit
 * beside: Ant Design components, an orange primary, compact type and quiet
 * greys (the README explains why). The same values are in app.css as CSS
 * variables for the few pieces that are not Ant Design components.
 */
export const theme: ThemeConfig = {
  token: {
    colorPrimary: "#ed762f",
    // Links stay blue: orange text on white is too faint to read comfortably.
    colorLink: "#0958d9",
    colorTextBase: "#141414",
    // Ant Design's default error red and placeholder grey are under 4.5:1 on white. These are the nearest shades that pass.
    colorError: "#d9363e",
    colorTextPlaceholder: "#767676",
    fontFamily: '"Inter Variable", -apple-system, "Segoe UI", Roboto, sans-serif',
    fontSize: 13,
    borderRadius: 6,
  },
  components: {
    Table: {
      headerBg: "#f3f4f8",
      headerSortActiveBg: "#f3f4f8",
      headerSortHoverBg: "#eceef3",
      headerSplitColor: "transparent",
      // No tint on the sorted column: the arrow in its header already says which one it is.
      bodySortBg: "transparent",
      rowHoverBg: "#fafbfc",
    },
    Card: { headerFontSize: 14 },
    // The same grey as other secondary text, in place of a default that is too faint on white.
    Descriptions: { labelColor: "#667085" },
  },
};
