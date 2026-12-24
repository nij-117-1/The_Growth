/** Verdict wording and colour. Stored values stay as the model returns them. */
import type { AIDetectionResponse } from "../../types";

export const VERDICT_STYLES: Record<AIDetectionResponse["verdict"], { label: string; className: string }> = {
  "Likely AI": {
    label: "Reads like AI",
    className: "border-destructive/40 bg-destructive/10 text-destructive",
  },
  "Likely Human": {
    label: "Reads like a person",
    className: "border-success/40 bg-success/10 text-foreground",
  },
  Mixed: {
    label: "Unclear or mixed",
    className: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  },
};
