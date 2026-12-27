// src/features/practice/flattery-trainer/components/ReportCard.tsx
/** Coaching after a conversation: how it landed, the scores, and a stronger line. */
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Disclosure } from "@/features/practice/components/Disclosure";
import type { Message, Report } from "../lib/schemas";
import { FEELING_LABELS, SCORE_PARTS, overallScore, scoreChange } from "../lib/score";

function Points({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="font-medium">{title}</h3>
      <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

export function ReportCard({ report, previous, messages, name }: { report: Report; previous: Report | null; messages: Message[]; name: string }) {
  const overall = overallScore(report);
  const thoughts = messages.filter((message) => message.thought);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {name} felt: {FEELING_LABELS[report.landed]}
        </CardTitle>
        <p className="text-2xl font-bold">
          {overall}
          <span className="text-sm font-normal text-muted-foreground"> / 10</span>
          {previous && (
            <span className="ml-2 text-sm font-medium text-muted-foreground">
              {scoreChange(overall, overallScore(previous))} from your last try ({overallScore(previous)})
            </span>
          )}
        </p>
      </CardHeader>
      <CardContent className="space-y-4 text-sm break-words">
        <dl className="grid grid-cols-2 gap-2">
          {SCORE_PARTS.map((part) => (
            <div key={part.key} className="rounded-lg border border-border p-2">
              <dt className="text-xs text-muted-foreground">{part.label}</dt>
              <dd className="font-semibold">
                {report[part.key]}
                {previous && (
                  <span className="ml-1 text-xs font-normal text-muted-foreground">({scoreChange(report[part.key], previous[part.key])})</span>
                )}
              </dd>
            </div>
          ))}
        </dl>
        <Points title="What worked" items={report.worked} />
        <Points title="What fell flat" items={report.fell_flat} />
        <div className="space-y-1">
          <h3 className="font-medium">A stronger line</h3>
          {report.weakest_line && <p className="text-muted-foreground">Instead of: “{report.weakest_line}”</p>}
          <p className="rounded-lg border border-border bg-muted p-3">{report.better_line}</p>
        </div>
        <p>
          <span className="font-medium">On your retry: </span>
          {report.next_focus}
        </p>
        {thoughts.length > 0 && (
          <Disclosure title={`What ${name} was thinking`}>
            <ol className="list-decimal space-y-1 pl-5">
              {thoughts.map((message, index) => (
                <li key={index}>{message.thought}</li>
              ))}
            </ol>
          </Disclosure>
        )}
        <p className="text-xs text-muted-foreground">AI-generated. Scores and reactions are guesses: real people differ.</p>
      </CardContent>
    </Card>
  );
}
