/** What a coach sees: the shared path, with confirmations and comments. */
"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { formatDate, formatValue } from "../../scores/lib/values";
import { addCommentAction, confirmCheckpointAction } from "../actions";
import { COACH_LIMITS, type SharedView } from "../types";
import { Messages, PANEL } from "./Messages";
import { useAction } from "./useAction";

export function SharedPath({ view }: { view: SharedView }) {
  const [text, setText] = useState("");
  const tick = useAction();
  const comment = useAction();

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
      <div className="min-w-0 space-y-3">
        <Messages error={tick.error} notice={tick.notice} />
        {!view.stages.length && <p className={`${PANEL} text-sm text-muted-foreground`}>This path has no stages yet.</p>}
        <ol className="space-y-3">
          {view.stages.map((stage, index) => {
            const here = stage.id === view.stageId;
            return (
              <li key={stage.id}>
                <details open={here || view.stages.length === 1} className={cn("rounded-xl border bg-card px-4 py-2", here && "border-primary")}>
                  <summary className="min-h-11 cursor-pointer py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <span className="font-semibold break-words">
                      {index + 1}. {stage.title}
                    </span>{" "}
                    {here && <Badge>Working on now</Badge>}
                  </summary>
                  {stage.summary && <p className="text-sm text-muted-foreground break-words">{stage.summary}</p>}
                  <ul className="divide-y divide-border">
                    {stage.checkpoints.map((point) => (
                      <li key={point.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                        <div className="min-w-0 flex-1 basis-48 text-sm">
                          <p className="break-words">{point.text}</p>
                          <p className="text-xs text-muted-foreground">
                            {point.done ? "Learner ticked this" : "Not ticked yet"}
                            {point.confirmed ? " · Coach confirmed" : ""}
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant={point.confirmed ? "secondary" : "outline"}
                          className="min-h-11 md:min-h-8"
                          aria-pressed={point.confirmed}
                          aria-label={`Coach confirmed: ${point.text}`}
                          disabled={tick.pending}
                          onClick={() =>
                            tick.run(
                              () => confirmCheckpointAction(view.learner, view.pathId, point.id, !point.confirmed),
                              point.confirmed ? "Confirmation removed." : "Confirmed.",
                            )
                          }
                        >
                          {point.confirmed && <Check aria-hidden />}
                          {point.confirmed ? "Confirmed" : "Confirm"}
                        </Button>
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            );
          })}
        </ol>

        {view.measures && (
          <section aria-labelledby="results" className={`${PANEL} space-y-2`}>
            <h2 id="results" className="font-semibold">
              Results
            </h2>
            {!view.measures.length && <p className="text-sm text-muted-foreground">No results recorded yet.</p>}
            {view.measures.map((measure) => (
              <details key={measure.id}>
                <summary className="min-h-11 cursor-pointer py-2 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {measure.name}
                  {measure.results[0] ? `: ${formatValue(measure.results[0].value, measure.unit)}` : ""}
                </summary>
                <p className="text-xs text-muted-foreground">
                  {measure.better === "higher" ? "Higher is better." : "Lower is better."}
                  {measure.target === null ? "" : ` Target ${formatValue(measure.target, measure.unit)}.`}
                </p>
                <ul className="text-sm">
                  {measure.results.map((result, index) => (
                    <li key={index}>
                      {formatDate(result.date)}: {formatValue(result.value, measure.unit)}
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </section>
        )}
      </div>

      <aside
        id="your-comment"
        aria-label="Comments"
        className={`${PANEL} min-w-0 space-y-3 lg:sticky lg:top-20 lg:max-h-[calc(100svh-6rem)] lg:overflow-y-auto`}
      >
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            comment.run(() => addCommentAction(view.learner, view.pathId, text), "Comment sent.", () => setText(""));
          }}
        >
          <label className="block space-y-1 text-sm font-semibold">
            Your comment
            <Textarea
              value={text}
              required
              rows={4}
              maxLength={COACH_LIMITS.comment}
              onChange={(event) => setText(event.target.value)}
              placeholder="For example: good progress. Next week, try two easy runs."
            />
          </label>
          <p className="text-xs text-muted-foreground">
            {text.length} of {COACH_LIMITS.comment}. The learner can read and delete it. Never include patient details.
          </p>
          <Messages error={comment.error} notice={comment.notice} />
          <Button type="submit" className="min-h-11 w-full" disabled={comment.pending || !text.trim()}>
            {comment.pending ? "Sending…" : "Send comment"}
          </Button>
        </form>
        {!view.comments.length && <p className="text-sm text-muted-foreground">No comments yet.</p>}
        <ul className="space-y-2">
          {view.comments.toReversed().map((item) => (
            <li key={item.id} className="rounded-lg border p-3 text-sm">
              <p className="whitespace-pre-wrap break-words">{item.text}</p>
              <p className="text-xs text-muted-foreground">{formatDate(item.at.slice(0, 10))}</p>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
