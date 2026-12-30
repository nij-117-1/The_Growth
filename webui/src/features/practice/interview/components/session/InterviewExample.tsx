// src/features/practice/interview/components/session/InterviewExample.tsx
/**
 * Shown before the first interview: one sample question and its feedback, so the person can see what
 * the screen will hold. It is fixed text, labelled as an example, and never sent to a model.
 */
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const STEPS = [
  "Answer one question at a time, as you would say it out loud.",
  "Get a score out of 10, what to fix, and a stronger answer to compare.",
  "Finish to see a report of your weak areas and what to practise next.",
];

export function InterviewExample() {
  return (
    <section aria-labelledby="interview-example-heading" className="space-y-4">
      <div className="space-y-1">
        <h2 id="interview-example-heading" className="text-base font-semibold">
          Your interview appears here
        </h2>
        <p className="text-sm text-muted-foreground">Here is what one round looks like. This is an example, not your data.</p>
      </div>

      <Card className="border-dashed">
        <CardHeader className="space-y-1.5 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">Example</Badge>
            <Badge variant="secondary">Technical</Badge>
          </div>
          <CardTitle className="text-base font-medium leading-relaxed">
            Tell me about a time a backend service slowed down in production. What did you do first?
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="rounded-lg border border-border bg-muted/40 p-3 text-muted-foreground">
            Your answer goes here. Type it, or speak it.
          </p>
          <div className="flex flex-wrap items-baseline gap-2 border-t border-border pt-3">
            <span className="text-2xl font-bold tabular-nums">6.5</span>
            <span className="text-muted-foreground">out of 10 (example score)</span>
          </div>
          <div>
            <h3 className="mb-1 font-semibold">Fix this</h3>
            <p className="text-muted-foreground">You named the fix but not what you measured first. Start with the evidence.</p>
          </div>
        </CardContent>
      </Card>

      <ol className="list-decimal space-y-1.5 pl-5 text-sm text-muted-foreground">
        {STEPS.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </section>
  );
}
