/** Placeholder with a shape both dashboard modes share, so the page does not jump much. */
export default function DashboardLoading() {
  return (
    <div role="status" className="mx-auto w-full max-w-5xl animate-pulse space-y-4 motion-reduce:animate-none">
      <span className="sr-only">Loading dashboard...</span>
      <div className="h-11 w-60 max-w-full rounded-xl bg-muted sm:ml-auto" />
      <div className="h-16 w-72 max-w-full rounded-lg bg-muted" />
      <div className="h-40 rounded-2xl bg-muted" />
      <div className="h-64 rounded-2xl bg-muted" />
    </div>
  );
}
