import Link from "next/link";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";

/** The one main action on a studio page: today's drill, with a real example and one button. Server-safe. */
export function StartToday({ example, href, minutes, studio }: { example: string; href: string; minutes: number; studio: string }) {
  return (
    <section aria-labelledby="start-today" className="grid gap-4 rounded-2xl border border-primary/30 bg-primary/5 p-4 sm:p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <div className="min-w-0 space-y-1">
        <h2 id="start-today" className="text-lg font-semibold">
          Today&apos;s drill, about {minutes} minutes
        </h2>
        <p className="text-base">{example}</p>
        <p className="text-xs text-muted-foreground">From {studio}. AI feedback on what you write can be wrong.</p>
      </div>
      <Button asChild className="h-11 w-full sm:w-auto">
        <Link href={href}>
          <Play className="size-4" aria-hidden="true" />
          Start today&apos;s drill
        </Link>
      </Button>
    </section>
  );
}
