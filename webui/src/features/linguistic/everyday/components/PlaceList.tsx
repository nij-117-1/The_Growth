import Link from "next/link";
import { Camera, CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PLACES } from "@/features/linguistic/shared/places";
import { cn } from "@/lib/utils";
import { practisedCount } from "../lib/progress";

/** The places in teaching order, with what has been practised and a progress line above them. */
export function PlaceList({ activeId, practised }: { activeId?: string; practised: readonly string[] }) {
  const done = practisedCount(practised);
  const percent = Math.round((done / PLACES.length) * 100);
  return (
    <div className="space-y-3">
      <div className="space-y-1.5 rounded-lg border border-border bg-card p-3">
        <p className="text-sm font-medium">
          {done} of {PLACES.length} places practised
        </p>
        <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className="h-full rounded-full bg-primary motion-safe:transition-[width] motion-safe:duration-500" style={{ width: `${percent}%` }} />
        </div>
      </div>
      <nav aria-label="Places" className="space-y-3">
        <ol className="space-y-1">
          {PLACES.map((place) => {
            const isDone = practised.includes(place.id);
            const active = place.id === activeId;
            return (
              <li key={place.id}>
                <Link
                  href={`/linguistic/everyday?place=${place.id}`}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "block min-h-11 rounded-lg border border-border bg-card px-3 py-2 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
                    active && "border-primary bg-primary/5",
                  )}
                >
                  <span className="flex items-center justify-between gap-2 text-sm font-medium">
                    {place.title}
                    {isDone && (
                      <span className="flex shrink-0 items-center gap-1 text-xs font-normal text-muted-foreground">
                        <CircleCheck className="size-3.5 text-success" aria-hidden />
                        Practised
                      </span>
                    )}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {isDone ? "You can" : "Learn to"} {place.canDo}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
        <Button asChild variant="outline" className="h-11 w-full gap-2 lg:h-9">
          <Link href="/linguistic/snap">
            <Camera className="size-4" aria-hidden />
            Snap something here
          </Link>
        </Button>
      </nav>
    </div>
  );
}
