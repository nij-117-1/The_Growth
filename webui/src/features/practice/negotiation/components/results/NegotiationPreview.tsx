// src/features/practice/negotiation/components/results/NegotiationPreview.tsx
/**
 * Shown before any negotiation exists. A fixed, hand-written example of the three steps (brief, talk,
 * debrief). It is labelled as an example and makes no model call, so nothing here is AI output.
 */
import { Handshake } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const STEPS = [
  { title: "Brief", text: "Your goal, your walk-away point and the other side's limits. The model writes it." },
  { title: "Talk", text: "Reply as you would in the real conversation. Ask the coach first to check a draft; the other side never sees it." },
  { title: "Debrief", text: "A score out of 100 across six skills, with lines you could say instead." },
];

export function NegotiationPreview() {
  return (
    <Card>
      <CardContent className="space-y-5 p-5">
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Handshake className="h-5 w-5" aria-hidden />
          </span>
          <h2 className="text-base font-semibold">No negotiation yet</h2>
          <p className="max-w-sm text-sm text-muted-foreground">
            Describe the talk you are dreading, or press Start and let the model choose one.
          </p>
        </div>

        <ol className="grid gap-2 text-sm sm:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="space-y-1 rounded-lg bg-muted/50 p-3">
              <p className="text-xs font-medium text-muted-foreground">Step {index + 1}</p>
              <p className="font-semibold">{step.title}</p>
              <p className="text-xs text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>

        <div className="space-y-2 rounded-lg border border-border p-3 text-sm">
          <p className="text-xs font-medium text-muted-foreground">Example brief, written by hand (not AI output)</p>
          <p>
            <span className="font-medium">You:</span> you lead a small team and want a raise after taking on more work this year.
          </p>
          <p>
            <span className="font-medium">Walk away if:</span> the raise is below what a comparable role pays elsewhere.
          </p>
          <p className="border-t border-border pt-2">
            <span className="font-medium">Manager opens:</span> “Budgets are tight this quarter. What did you have in mind?”
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
