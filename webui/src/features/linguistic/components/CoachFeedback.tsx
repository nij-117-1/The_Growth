// src/features/linguistic/components/CoachFeedback.tsx
/**
 * The coach block shown under a character's reply: grammar critique, fluency score, goal status,
 * and suggested phrasings. Shared by the linguistic roleplay screens.
 */
import { Target } from "lucide-react";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { cn } from "@/lib/utils";
import type { RoleplayCoachFeedback } from "@/features/linguistic/roleplay/types";

export function CoachFeedback({ feedback }: { feedback: RoleplayCoachFeedback }) {
  return (
    <div className="space-y-2 rounded-lg border border-border bg-card p-3 text-card-foreground">
      <p className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
        <span className="flex items-center gap-1.5">
          <Target className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
          Coach Feedback
        </span>
        <span
          className={cn(
            "rounded-full px-2 py-0.5",
            feedback.is_goal_achieved ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"
          )}
        >
          Fluency {feedback.fluency_score}/10
          {feedback.is_goal_achieved ? " · Goal reached" : ""}
        </span>
      </p>
      {feedback.linguistic_critique && (
        <MarkdownContent
          content={feedback.linguistic_critique}
          listen={false}
          dir="auto"
          size="compact"
          className="text-xs leading-relaxed text-muted-foreground max-md:text-sm"
        />
      )}
      {feedback.suggested_strategies.length > 0 && (
        <ul className="space-y-1">
          {feedback.suggested_strategies.map((strategy, index) => (
            <li key={`${index}-${strategy}`} dir="auto" className="text-xs text-muted-foreground max-md:text-sm">
              • {strategy}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
