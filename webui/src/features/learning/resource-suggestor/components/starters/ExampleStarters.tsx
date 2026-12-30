// src/features/learning/resource-suggestor/components/starters/ExampleStarters.tsx
/**
 * One-tap example starts. Each chip fills the two topic fields and the format.
 * It does not run the suggestor: the person still presses the button.
 * `centered` is for the empty result panel on desktop; the form uses the left-aligned version.
 */
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { RESOURCE_STARTERS, type ResourceStarter } from "../../lib/starters";

export function ExampleStarters({
  onPick,
  disabled,
  centered = false,
}: {
  onPick: (starter: ResourceStarter) => void;
  disabled?: boolean;
  centered?: boolean;
}) {
  return (
    <div className={cn("w-full space-y-2", centered && "text-center")}>
      <div>
        <p id="resource-examples-label" className="text-sm font-medium">
          Start from an example
        </p>
        <p className="text-xs text-muted-foreground">Fills the fields. Nothing is sent until you press the button.</p>
      </div>
      <div
        className={cn("flex flex-wrap gap-2", centered && "justify-center")}
        role="group"
        aria-labelledby="resource-examples-label"
      >
        {RESOURCE_STARTERS.map((starter) => (
          <Button
            key={starter.id}
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => onPick(starter)}
            className="max-w-full whitespace-normal rounded-full"
          >
            {starter.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
