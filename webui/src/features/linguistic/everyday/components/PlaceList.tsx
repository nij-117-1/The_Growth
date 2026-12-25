import Link from "next/link";
import { Camera, CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PLACES } from "@/features/linguistic/shared/places";
import { cn } from "@/lib/utils";

/** The places in teaching order, with what has been practised. */
export function PlaceList({ activeId, practised }: { activeId?: string; practised: readonly string[] }) {
  return (
    <nav aria-label="Places" className="space-y-3">
      <Button asChild variant="outline" className="h-11 w-full gap-2 lg:h-9">
        <Link href="/linguistic/snap">
          <Camera className="size-4" aria-hidden />
          Snap something here
        </Link>
      </Button>
      <ol className="space-y-1">
        {PLACES.map((place) => {
          const done = practised.includes(place.id);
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
                  {done && (
                    <span className="flex shrink-0 items-center gap-1 text-xs font-normal text-muted-foreground">
                      <CircleCheck className="size-3.5 text-success" aria-hidden />
                      Practised
                    </span>
                  )}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {done ? "You can" : "Learn to"} {place.canDo}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
