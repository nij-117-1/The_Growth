/** Which dashboard to show. Client-safe: the server reads the cookie, the toggle writes it. */
export const DASHBOARD_VIEW_COOKIE = "dashboard-view";

export type DashboardView = "focus" | "overview" | "skill";

const isView = (value: unknown): value is DashboardView => value === "focus" || value === "overview" || value === "skill";

/** ?view= wins over the remembered choice; Focus is the default. */
export function resolveView(param: unknown, cookie: unknown): DashboardView {
  if (isView(param)) return param;
  return isView(cookie) ? cookie : "focus";
}
