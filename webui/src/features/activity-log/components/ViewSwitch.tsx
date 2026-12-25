import { Button } from "@/components/ui/button";
import { setActivityViewAction } from "../actions";
import type { ActivityView } from "../types";

const OPTIONS: { view: ActivityView; label: string }[] = [
  { view: "classic", label: "Classic" },
  { view: "quest", label: "Quest" },
];

export function ViewSwitch({ current }: { current: ActivityView }) {
  return (
    <form action={setActivityViewAction} aria-label="View style" className="inline-flex gap-1 rounded-xl border border-border bg-muted p-1">
      {OPTIONS.map((option) => (
        <Button
          key={option.view}
          type="submit"
          name="view"
          value={option.view}
          variant={current === option.view ? "outline" : "ghost"}
          aria-pressed={current === option.view}
          className="h-11 min-w-24 sm:h-9"
        >
          {option.label}
        </Button>
      ))}
    </form>
  );
}
