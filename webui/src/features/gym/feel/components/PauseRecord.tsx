/** Your saved pauses, in plain words. Server-rendered, no state, no AI. */
import { describePause, type PauseHistory } from "../lib/pause";

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function PauseRecord({ history }: { history: PauseHistory }) {
  return (
    <section aria-labelledby="pause-record" className="space-y-2 rounded-xl border bg-card p-4">
      <h2 id="pause-record" className="font-semibold">Your pauses</h2>
      {history.total === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nothing saved yet. Each pause you finish is kept here, with how strong the feeling was before and after. For example: “Strong to Mild, better.”
        </p>
      ) : (
        <>
          <p className="text-sm">
            {history.total} saved. You felt better after {history.better} of them.
          </p>
          <ul className="space-y-1 text-sm">
            {history.entries.map((entry) => (
              <li key={entry.id}>
                <span className="text-muted-foreground">{day.format(new Date(entry.at))}:</span> {describePause(entry)}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
