/** Small shared pieces for the Task of the Day screen. */
export const cardClass = "rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-5";
export const errorClass = "rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive";
export const buttonClass = "h-11 w-full sm:h-9 sm:w-auto";
export const fieldClass =
  "w-full rounded-lg border border-input bg-background px-3 text-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-50";
export const choiceClass =
  "flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-input px-3 text-sm font-medium capitalize has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-disabled:cursor-not-allowed has-disabled:opacity-50 sm:min-h-9";
export const OPTION_LABEL = { review: "Review", next: "Next step", light: "Light day" } as const;
