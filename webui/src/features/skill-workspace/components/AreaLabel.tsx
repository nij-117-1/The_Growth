import { cn } from "@/lib/utils";

/** The identification label on a card. The text carries the meaning; the fill only helps scanning. */
export function AreaLabel({ label }: { label: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-medium",
        label === "Agent" ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground",
      )}
    >
      {label}
    </span>
  );
}
