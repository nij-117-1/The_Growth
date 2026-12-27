export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Hard conversation</h1>
        <p className="text-sm text-muted-foreground">Calm down, understand them, find your words, rehearse, then have the talk.</p>
      </header>
      <p role="status" className="p-6 text-center text-sm text-muted-foreground">Loading your saved plans…</p>
    </div>
  );
}
