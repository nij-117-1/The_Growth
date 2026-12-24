/** Placeholder with the dashboard's shape, so the page does not jump when it arrives. */
export default function DashboardLoading() {
  return (
    <div role="status" className="mx-auto w-full max-w-[90rem] animate-pulse space-y-6 motion-reduce:animate-none">
      <span className="sr-only">Loading dashboard...</span>
      <div className="h-16 w-72 max-w-full rounded-lg bg-muted" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-24 rounded-xl bg-muted" />)}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-48 rounded-2xl bg-muted" />
        <div className="h-48 rounded-2xl bg-muted" />
      </div>
    </div>
  );
}
