// src/features/learning/guides/components/results/AiResultNotice.tsx
/**
 * Labels guide output as AI-generated and tells the reader what it was based on,
 * so they check facts and steps before acting on them.
 */

export function AiResultNotice() {
  return (
    <p className="text-xs text-muted-foreground">
      AI-generated. The details you entered were sent to an AI model. Check facts and steps before you rely on them.
    </p>
  );
}
