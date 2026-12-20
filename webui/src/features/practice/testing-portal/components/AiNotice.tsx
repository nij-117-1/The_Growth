// src/features/practice/testing-portal/components/AiNotice.tsx
/**
 * Two small notices used across the Testing Portal:
 * - AiNotice labels output as AI-generated, next to the output.
 * - AiDataNote tells the user what leaves the page, above the submit button.
 */
import type { ReactNode } from "react";
import { Info, Sparkles } from "lucide-react";

export function AiNotice() {
  return (
    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
      <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden />
      AI-generated. Check important facts before you rely on them.
    </p>
  );
}

/** Pass `children` to say what a specific AI action sends; the default covers the forms. */
export function AiDataNote({ children }: { children?: ReactNode }) {
  return (
    <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
      <span>
        {children ?? (
          <>
            What you enter here is sent to an AI model to create this result. Leave out personal or confidential
            information.
          </>
        )}
      </span>
    </p>
  );
}
