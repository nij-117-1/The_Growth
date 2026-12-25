import { HELP_DIRECTORY, HELPLINES } from "../lib/helplines";

const LINK = "inline-flex min-h-11 items-center rounded font-medium underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring";

/** Where to get help now, by country. */
export function HelpList() {
  return (
    <div className="space-y-1">
      <ul>
        {HELPLINES.map((line) => (
          <li key={line.country}>
            <span className="font-medium">{line.country}:</span> {line.name}{" "}
            <a href={`tel:${line.number.replace(/\s/g, "")}`} className={LINK}>{line.number}</a>. Emergency: {line.emergency}.
          </li>
        ))}
      </ul>
      <a href={HELP_DIRECTORY} target="_blank" rel="noopener noreferrer" className={LINK}>
        Another country: find a helpline (opens a new tab)
      </a>
    </div>
  );
}

export function SafetyNote() {
  return (
    <div role="alert" className="rounded-xl border border-ring bg-accent p-4 text-left text-sm text-accent-foreground">
      <p className="font-semibold">You matter, and you don&apos;t have to handle this alone.</p>
      <p>If you or someone else may be in danger, call your local emergency number now, or contact a person you trust. These lines are there to talk:</p>
      <HelpList />
    </div>
  );
}

/** Always within reach, closed until needed. */
export function HelpNow() {
  return (
    <details className="rounded-lg border border-border bg-card px-3 text-left text-sm">
      <summary className="flex min-h-11 cursor-pointer items-center font-medium focus-visible:ring-2 focus-visible:ring-ring">I need help now</summary>
      <div className="pb-3">
        <HelpList />
      </div>
    </details>
  );
}

export function PracticeLine({ children }: { children?: React.ReactNode }) {
  return (
    <p className="text-xs text-muted-foreground">
      This is practice, not therapy. If anyone is in danger, contact local emergency services or a trusted person. {children}
    </p>
  );
}
