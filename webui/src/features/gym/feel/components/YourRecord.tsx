/** What is already saved, in plain words, with the way to see all of it. Server-rendered, no state. */
import Link from "next/link";
import type { FeelRecord } from "../lib/record";

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function YourRecord({ record }: { record: FeelRecord }) {
  const empty = record.checkIns === 0 && !record.help;
  return (
    <section aria-labelledby="your-record" className="space-y-2 rounded-xl border bg-card p-4">
      <h2 id="your-record" className="font-semibold">Your record</h2>
      {empty ? (
        <p className="text-sm text-muted-foreground">
          Nothing saved yet. A check-in or a calm moment shows here, so you can see what is changing. For example: “Nervous, medium, before a meeting.”
        </p>
      ) : (
        <ul className="space-y-1 text-sm">
          {record.last && (
            <li>
              Last check-in: {day.format(new Date(record.last.createdAt))}, “{record.last.feeling}”
              <span className="text-muted-foreground"> · {record.checkIns} saved in total</span>
            </li>
          )}
          {record.help && (
            <li>
              What usually helps: {record.help.title}, better {record.help.better} of {record.help.tried} times
            </li>
          )}
        </ul>
      )}
      <Link
        href="/personal/feel/patterns"
        className="inline-flex min-h-11 items-center rounded font-medium text-foreground underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring"
      >
        See what helps me
      </Link>
    </section>
  );
}
