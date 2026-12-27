// src/features/agent-builder/components/chat/cards/chat-card.tsx
/** Draws a display tool's input as a card: a quiz, a comparison table, numbered steps, post drafts, or ideas. */
"use client";

import { useState } from "react";
import { Check, Copy, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { characterCount, platformLimit } from "../../../lib/platform-limits";
import { cn } from "@/lib/utils";
import type { Card, IdeasCardData, PostsCardData, QuizCardData, StepsCardData, TableCardData } from "../../../lib/cards";

function Frame({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-xl border bg-card p-3">
      {title && <h4 className="text-sm font-semibold">{title}</h4>}
      {children}
    </section>
  );
}

function Text({ children }: { children: string }) {
  return <MarkdownContent content={children} layout="prose" enableMath listen={false} className="text-sm" />;
}

/** The answer and its reason appear only after the learner chooses. */
function Quiz({ data, onSend }: { data: QuizCardData; onSend?: (message: string) => void }) {
  const [chosen, setChosen] = useState<Record<number, number>>({});
  const answered = Object.keys(chosen).length;
  const correct = data.questions.filter((question, index) => chosen[index] === question.answerIndex).length;

  function report() {
    const lines = data.questions.map((q, i) => `${i + 1}. ${q.question}\n   I chose: ${q.options[chosen[i]]}`);
    onSend?.(`I scored ${correct} of ${data.questions.length}.\n${lines.join("\n")}\nGo over what I got wrong.`);
  }

  return (
    <Frame title={data.title ?? "Quiz"}>
      {data.questions.map((question, index) => {
        const picked = chosen[index];
        const done = picked !== undefined;
        return (
          <fieldset key={index} className="space-y-2">
            <legend className="mb-2 text-sm font-medium">
              {index + 1}. {question.question}
            </legend>
            {question.options.map((option, position) => {
              const right = done && position === question.answerIndex;
              const wrong = done && position === picked && !right;
              return (
                <Button
                  key={position}
                  type="button"
                  variant="outline"
                  aria-pressed={picked === position}
                  aria-disabled={done}
                  onClick={() => !done && setChosen((current) => ({ ...current, [index]: position }))}
                  className={cn(
                    "h-auto min-h-11 w-full justify-start gap-2 whitespace-normal py-2 text-left font-normal md:min-h-9",
                    right && "border-emerald-600 bg-emerald-500/10",
                    wrong && "border-destructive bg-destructive/10",
                  )}
                >
                  {right && <Check aria-label="Correct" />}
                  {wrong && <X aria-label="Wrong" />}
                  {option}
                </Button>
              );
            })}
            <div role="status">{done && question.explanation && <Text>{question.explanation}</Text>}</div>
          </fieldset>
        );
      })}
      {answered === data.questions.length && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm font-medium">
            {correct} of {data.questions.length} correct
          </p>
          {onSend && (
            <Button type="button" variant="outline" className="h-11 md:h-8" onClick={report}>
              Discuss my answers
            </Button>
          )}
        </div>
      )}
    </Frame>
  );
}

function Comparison({ data }: { data: TableCardData }) {
  return (
    <Frame title={data.title}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-max border-collapse text-sm">
          <thead>
            <tr>
              {data.columns.map((column, index) => (
                <th key={index} scope="col" className="border-b px-2 py-1.5 text-left font-medium">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="border-b last:border-0">
                {data.columns.map((_, index) => (
                  <td key={index} className="max-w-64 px-2 py-1.5 align-top">
                    {row[index]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Frame>
  );
}

function Steps({ data }: { data: StepsCardData }) {
  return (
    <Frame title={data.title}>
      <ol className="list-decimal space-y-2 pl-5">
        {data.steps.map((step, index) => (
          <li key={index} className="text-sm">
            <span className="font-medium">{step.title}</span>
            {step.detail && <p className="text-muted-foreground">{step.detail}</p>}
          </li>
        ))}
      </ol>
    </Frame>
  );
}

const copyText = (content: string) =>
  navigator.clipboard
    .writeText(content)
    .then(() => toast.success("Copied"))
    .catch(() => toast.error("Could not copy to the clipboard"));

function CopyButton({ text, label }: { text: string; label: string }) {
  return (
    <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 md:size-8" aria-label={label} onClick={() => copyText(text)}>
      <Copy aria-hidden="true" />
    </Button>
  );
}

function Ideas({ data }: { data: IdeasCardData }) {
  return (
    <Frame title={data.title}>
      <ul className="divide-y">
        {data.ideas.map((idea, index) => (
          <li key={index} className="flex items-start gap-2 py-2">
            <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
              <p className="text-sm font-medium">{idea.text}</p>
              <p className="text-xs text-muted-foreground">{idea.why}</p>
            </div>
            <CopyButton text={idea.text} label={`Copy ${idea.text}`} />
          </li>
        ))}
      </ul>
      <Button type="button" variant="outline" size="sm" className="h-11 md:h-8" onClick={() => copyText(data.ideas.map((idea) => idea.text).join("\n"))}>
        Copy all
      </Button>
    </Frame>
  );
}

/** One box per draft, with its length against the platform's limit. */
function Posts({ data }: { data: PostsCardData }) {
  const limit = platformLimit(data.platform);

  return (
    <div className="space-y-3">
      {data.posts.map((post, index) => {
        const length = characterCount(post.content);
        const over = limit !== null && length > limit;
        return (
          <Frame key={index}>
            <div className="flex items-center gap-2">
              <h4 className="min-w-0 flex-1 text-sm font-semibold">{data.platform} post {index + 1}</h4>
              <span className={cn("text-xs tabular-nums", over ? "font-medium text-destructive" : "text-muted-foreground")}>
                {length}{limit !== null && ` / ${limit}`} characters{over && ", too long"}
              </span>
              <CopyButton text={post.content} label={`Copy post ${index + 1}`} />
            </div>
            <p className="text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">{post.content}</p>
            <p className="border-t pt-2 text-xs text-muted-foreground">{post.notes}</p>
          </Frame>
        );
      })}
    </div>
  );
}

export function ChatCard({ card, onSend }: { card: Card; onSend?: (message: string) => void }) {
  if (card.name === "show_quiz") return <Quiz data={card.data} onSend={onSend} />;
  if (card.name === "show_table") return <Comparison data={card.data} />;
  if (card.name === "show_posts") return <Posts data={card.data} />;
  if (card.name === "show_ideas") return <Ideas data={card.data} />;
  return <Steps data={card.data} />;
}
