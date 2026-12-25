import type { Feedback } from "../types";

export function FeedbackText({ feedback }: { feedback: Feedback }) {
  const rows = [
    ["What went well", feedback.wentWell],
    ["One thing to change", feedback.changeOne],
    ["A better line", feedback.betterLine],
  ] as const;
  return (
    <dl className="space-y-3 text-sm">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt className="font-medium">{label}</dt>
          <dd className="break-words whitespace-pre-wrap text-muted-foreground">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
