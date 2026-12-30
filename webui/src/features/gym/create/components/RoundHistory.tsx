import Link from "next/link";
import { History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState } from "@/features/common/components/states";
import type { RoundSummary } from "../lib/history";

/** Saved Idea Gym rounds, newest first. Reusing a question fills the box; nothing is saved or sent. */
export function RoundHistory({
  rounds,
  failed,
  example,
  onReuse,
}: {
  rounds: RoundSummary[];
  failed: boolean;
  /** A real starter question, shown when there is no history yet. */
  example: string;
  onReuse: (topic: string) => void;
}) {
  return (
    <section aria-labelledby="past-rounds" className="space-y-3 rounded-xl border bg-card p-4">
      <h2 id="past-rounds" className="font-semibold">
        Your past rounds
      </h2>
      {failed ? (
        <ErrorState message="Could not load your past rounds. You can still start a new round." />
      ) : rounds.length === 0 ? (
        <EmptyState
          icon={History}
          title="No saved rounds yet"
          className="border-0 bg-transparent py-2"
          action={
            <Button variant="outline" className="h-11" onClick={() => onReuse(example)}>
              Use an example question
            </Button>
          }
        >
          Save a round to see it here.
        </EmptyState>
      ) : (
        <ul aria-label="Saved rounds" className="space-y-2">
          {rounds.map((round) => (
            <li key={round.id} className="space-y-1 rounded-lg border p-3 text-sm">
              <p className="break-words font-medium">{round.topic}</p>
              <p className="break-words text-muted-foreground">
                {round.ideas} {round.ideas === 1 ? "idea" : "ideas"}
                {round.best ? <> · best: {round.best}</> : null} · <time dateTime={round.date} className="whitespace-nowrap">{round.date}</time>
              </p>
              <Button variant="link" className="h-11 px-0" onClick={() => onReuse(round.topic)}>
                Use this question again
              </Button>
            </li>
          ))}
        </ul>
      )}
      {!failed && rounds.length > 0 && (
        <Link href="/gym/x/create-idea-gym" className="inline-flex min-h-11 items-center text-sm text-muted-foreground underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring">
          See all saved work
        </Link>
      )}
    </section>
  );
}
