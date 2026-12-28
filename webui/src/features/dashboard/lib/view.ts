/** Which dashboard to show. Client-safe: the server reads the cookie, the toggle writes it. */
export const DASHBOARD_VIEW_COOKIE = "dashboard-view";

export type DashboardView = "overview" | "skill";

/** "focus" was merged into the Overview; old links and remembered choices still say it. */
const toView = (value: unknown): DashboardView | null =>
  value === "skill" ? "skill" : value === "overview" || value === "focus" ? "overview" : null;

/** ?view= wins over the remembered choice; Overview is the default. */
export function resolveView(param: unknown, cookie: unknown): DashboardView {
  return toView(param) ?? toView(cookie) ?? "overview";
}
