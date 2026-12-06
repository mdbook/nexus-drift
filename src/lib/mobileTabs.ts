/** On phones (`phone:`) the panels are tabs instead of one long page. Wider layouts ignore the tab. */
export type MobileTab = "field" | "upgrades" | "colony" | "log";

/** `phone:hidden` unless the open tab is one of `tabs`: how a panel opts in to the tabs it belongs on. */
export function onTabs(open: MobileTab, ...tabs: MobileTab[]) {
  return tabs.includes(open) ? "" : "phone:hidden";
}
