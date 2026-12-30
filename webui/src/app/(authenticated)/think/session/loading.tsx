export default function Loading() {
  return (
    <div role="status" className="mx-auto w-full max-w-5xl space-y-4">
      <p className="text-sm text-muted-foreground">Loading today&apos;s session...</p>
      <div aria-hidden="true" className="h-48 rounded-2xl bg-muted motion-safe:animate-pulse" />
      <div aria-hidden="true" className="h-16 rounded-xl bg-muted motion-safe:animate-pulse" />
    </div>
  );
}
