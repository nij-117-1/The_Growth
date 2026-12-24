// src/features/practice/joke-coach/components/AiNotice.tsx
/** Plain-language AI disclosure: one line under each form, one label on each AI result. */

export function AiNotice() {
  return (
    <p className="text-xs text-muted-foreground">
      The text you enter is sent to an AI model to make this result.
    </p>
  );
}

export function AiLabel() {
  return <p className="text-xs text-muted-foreground">AI-generated. Its scores and predictions are guesses: a real room decides.</p>;
}
