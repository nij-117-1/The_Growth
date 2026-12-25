export const PANEL = "rounded-xl border bg-card p-4";

export function Messages({ error, notice }: { error: string; notice: string }) {
  return (
    <>
      {error && (
        <p role="alert" className="rounded-lg border border-destructive/40 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <p role="status" className={notice ? "rounded-lg border border-primary/40 bg-primary/5 p-3 text-sm" : "sr-only"}>
        {notice}
      </p>
    </>
  );
}
