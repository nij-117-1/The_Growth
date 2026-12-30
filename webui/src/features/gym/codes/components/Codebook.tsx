/** Progress on every code, grouped by level, with what it takes to move up. */
import { CODE_NAMES, LEVELS, MAX_LEVEL } from "../lib/ciphers";
import type { CodeProgress } from "../lib/progress";

export function Codebook({ progress }: { progress: CodeProgress }) {
  const { level, streak } = progress;
  const next =
    level === MAX_LEVEL ? "You are at the top level."
    : streak ? `One more clean solve reaches level ${level + 1}.`
    : `Two clean solves in a row reach level ${level + 1}.`;

  return (
    <section aria-labelledby="codebook" className="space-y-3 rounded-xl border bg-card p-4 text-sm">
      <h2 id="codebook" className="text-base font-semibold">Your codebook</h2>
      <p>{next} <span className="text-muted-foreground">A clean solve is the right method and message with at most one hint. Missing a message at your level can move you down.</span></p>
      {([1, 2, 3] as const).map((l) => (
        <div key={l} className="space-y-1.5">
          <h3 className="font-medium">
            Level {l}: {LEVELS[l].title}
            {l === level && <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">you are here</span>}
          </h3>
          <ul className="space-y-1.5">
            {LEVELS[l].kinds.map((kind) => {
              const stats = progress.kinds[kind];
              return (
                <li key={kind} className="space-y-1">
                  <p className="flex flex-wrap justify-between gap-x-3">
                    <span>{CODE_NAMES[kind]}</span>
                    <span className="text-muted-foreground">
                      {stats?.tried ? `decoded ${stats.solved} of ${stats.tried}, named ${stats.identified}` : "not tried yet"}
                    </span>
                  </p>
                  <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full bg-primary" style={{ width: `${stats?.tried ? (stats.solved / stats.tried) * 100 : 0}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <p className="text-xs text-muted-foreground">Counts first checks only. This record is not tied to a skill. It is shared across all your skills, because codebreaking is general practice.</p>
    </section>
  );
}
