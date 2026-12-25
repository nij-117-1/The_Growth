export default function Loading() {
  return (
    <div role="status" className="mx-auto w-full max-w-6xl space-y-4">
      <span className="sr-only">Loading your scoreboard</span>
      <div className="h-8 w-48 rounded-lg bg-muted motion-safe:animate-pulse" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="h-64 rounded-xl bg-muted motion-safe:animate-pulse lg:col-start-2 lg:row-start-1" />
        <div className="h-64 rounded-xl bg-muted motion-safe:animate-pulse lg:col-start-1 lg:row-start-1" />
      </div>
    </div>
  );
}
