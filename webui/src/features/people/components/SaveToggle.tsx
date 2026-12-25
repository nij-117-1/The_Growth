"use client";

/** The opt-in switch for keeping results on the account. */
export function SaveToggle({ on, busy, error, onChange }: { on: boolean; busy: boolean; error: string; onChange: (on: boolean) => void }) {
  return (
    <div className="space-y-1">
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
        <input
          type="checkbox"
          className="size-5 shrink-0 accent-primary"
          checked={on}
          disabled={busy}
          onChange={(e) => {
            if (e.target.checked || window.confirm("Stop saving and delete these results from your account? This device keeps its own list.")) {
              onChange(e.target.checked);
            }
          }}
        />
        Keep my results on my account
      </label>
      <p className="text-xs text-muted-foreground">Scores, levels and titles only, never the conversation. Turning it off deletes the account copy.</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
