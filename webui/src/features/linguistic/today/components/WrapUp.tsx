/** Step 4: what was done, what comes back, and where to go next. */
"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { Place } from "../../shared/places";
import type { Session } from "../lib/session";

export function WrapUp({ session, place }: { session: Session; place: Place }) {
  const corrections = session.turns.filter((turn) => !turn.reply.is_correct).map((turn) => turn.reply.correction);
  const done = [
    session.reviewed > 0 && `Reviewed ${session.reviewed} saved ${session.reviewed === 1 ? "word" : "words"}`,
    session.lesson && `Learned ${session.lesson.phrases.length} phrases for: ${place.title}`,
    session.turns.length > 0 && `Answered ${session.turns.length} times in a scene`,
  ].filter((item): item is string => Boolean(item));

  return (
    <div className="space-y-4">
      {done.length > 0 ? (
        <ul className="list-disc space-y-1 pl-5">
          {done.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : (
        <p>You skipped every step this time.</p>
      )}

      <section className="space-y-1">
        <h3 className="font-semibold">What will come back</h3>
        {corrections.length > 0 ? (
          <>
            <p className="text-sm text-muted-foreground">These corrections are now in My Words for review:</p>
            <ul className="space-y-1">
              {corrections.map((text, index) => (
                <li key={index} dir="auto" className="break-words">
                  {text}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Words you saved and past corrections return when they are due for review.
          </p>
        )}
      </section>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button asChild className="h-11 md:h-9">
          <Link href={`/linguistic/everyday?place=${place.id}`}>More for {place.title}</Link>
        </Button>
        <Button asChild variant="outline" className="h-11 md:h-9">
          <Link href={`/linguistic/roleplay?place=${place.id}`}>Practise a longer conversation</Link>
        </Button>
      </div>
    </div>
  );
}
