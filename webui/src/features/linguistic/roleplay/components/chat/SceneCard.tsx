/**
 * What the learner is about to do: the scene, the goal to reach, and quick starts before the
 * first line.
 */
import { CheckCircle2, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RANDOM_SCENARIOS, type ScenarioPreset } from "../../lib/scenarios";
import { goalFrom } from "../../lib/scene";

interface SceneCardProps {
  title: string;
  persona: string;
  level: string;
  language: string;
  reached: boolean;
  /** One line of progress from progressLine(), e.g. "3 lines · average fluency 8/10". */
  progress?: string;
  /** Offer example scenes (only before the conversation starts). */
  showExamples: boolean;
  disabled: boolean;
  onPick: (scenario: ScenarioPreset) => void;
}

const EXAMPLES = RANDOM_SCENARIOS.filter((scenario) =>
  ["Ordering at a busy café", "Doctor's appointment", "Checking into a hotel"].includes(scenario.title),
);

export function SceneCard({ title, persona, level, language, reached, progress, showExamples, disabled, onPick }: SceneCardProps) {
  const goal = goalFrom(persona);
  return (
    <section aria-label="Current scene" className="space-y-2 rounded-xl border border-border bg-card p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 max-md:hidden">
        <h2 dir="auto" className="min-w-0 break-words text-sm font-semibold">{title}</h2>
        <p className="text-xs text-muted-foreground">{language} · {level}</p>
      </div>
      {goal ? (
        <p className="flex items-start gap-2 text-sm">
          {reached ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
          ) : (
            <Target className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
          )}
          <span><span className="font-medium">{reached ? "Goal reached: " : "Your goal: "}</span>{goal}</span>
        </p>
      ) : (
        <p dir="auto" className="line-clamp-3 break-words text-sm text-muted-foreground">
          {persona.trim() || "Choose a scene, or describe who you want to talk to."}
        </p>
      )}
      {progress && <p className="text-xs text-muted-foreground">{progress}</p>}
      {showExamples && (
        <div className="space-y-1.5 border-t border-border pt-2">
          <p className="text-xs text-muted-foreground">
            Type the first line in {language}. The character answers, and a coach corrects you. Or try another scene:
          </p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.filter((scenario) => scenario.title !== title).map((scenario) => (
              <Button
                key={scenario.title}
                type="button"
                variant="outline"
                size="sm"
                className="h-11 md:h-8"
                disabled={disabled}
                onClick={() => onPick(scenario)}
              >
                {scenario.title}
              </Button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
