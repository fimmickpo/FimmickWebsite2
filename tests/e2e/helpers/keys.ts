/**
 * Safari's Tab skips links (only form controls, buttons and summaries are stops) unless the user turns
 * on "Press Tab to highlight each item"; Option+Tab always reaches them. Playwright's WebKit follows
 * Safari, so a test that expects to land on a link presses Alt+Tab there.
 */
export function tabKey(browserName: string): "Tab" | "Alt+Tab" {
  return browserName === "webkit" ? "Alt+Tab" : "Tab";
}

export function shiftTabKey(browserName: string): "Shift+Tab" | "Alt+Shift+Tab" {
  return browserName === "webkit" ? "Alt+Shift+Tab" : "Shift+Tab";
}
