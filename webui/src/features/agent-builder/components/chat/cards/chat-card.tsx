/** Draws a display tool's input. The workspace row around it shows the kind, title and copy button. */
"use client";

import { Check, Copy, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { characterCount, platformLimit } from "../../../lib/platform-limits";
import { cn } from "@/lib/utils";
import type { Card, IdeasCardData, PostsCardData, QuizCardData, StepsCardData, TableCardData } from "../../../lib/cards";

const copyText = (content: string) =>
  navigator.clipboard
    .writeText(content)
    .then(() => toast.success("Copied"))
    .catch(() => toast.error("Could not copy to the clipboard"));

function CopyButton({ text, label }: { text: string; label: string }) {
  return (
    <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 md:size-8" aria-label={label} title={label} onClick={() => copyText(text)}>
      <Copy aria-hidden="true" />
    </Button>
  );
}

function Text({ children }: { children: string }) {
  return <MarkdownContent content={children} layout="prose" enableMath listen={false} className="text-sm [&_p]:text-sm" />;
}

/** The answer and its reason appear only after the learner chooses. The choices are saved with the chat. */
function Quiz({ data, chosen, onAnswer, onSend }: { data: QuizCardData; chosen: Record<number, number>; onAnswer: (question: number, choice: number) => void; onSend?: (message: string) => void }) {
  const answered = Object.keys(chosen).length;
  const correct = data.questions.filter((question, index) => chosen[index] === question.answerIndex).length;

  function report() {
    const lines = data.questions.map((q, i) => `${i + 1}. ${q.question}\n   I chose: ${q.options[chosen[i]]}`);
    onSend?.(`I scored ${correct} of ${data.questions.length}.\n${lines.join("\n")}\nGo over what I got wrong.`);
  }

  return (
    <div className="space-y-4">
      <p className="text-xs tabular-nums text-muted-foreground">
        {answered === data.questions.length ? `${correct} of ${data.questions.length} correct` : `${answered} of ${data.questions.length} answered`}
      </p>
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
                  onClick={() => !done && onAnswer(index, position)}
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
      {answered === data.questions.length && onSend && (
        <Button type="button" variant="outline" className="h-11 md:h-8" onClick={report}>
          Discuss my answers
        </Button>
      )}
    </div>
  );
}

function Table({ data }: { data: TableCardData }) {
  return (
      <div className="max-h-96 overflow-auto rounded-lg border" tabIndex={0}>
        <table className="w-full min-w-max border-collapse text-sm">
          <thead className="sticky top-0 bg-muted">
            <tr>
              {data.columns.map((column, index) => (
                <th key={index} scope="col" className="px-2.5 py-2 text-left font-semibold">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="border-t even:bg-muted/30">
                {data.columns.map((_, index) => (
                  <td key={index} className={cn("max-w-64 px-2.5 py-2 align-top", index === 0 && "font-medium")}>
                    {row[index]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
  );
}

function Steps({ data }: { data: StepsCardData }) {
  return (
      <ol>
        {data.steps.map((step, index) => (
          <li key={index} className="relative flex gap-3 pb-3 text-sm last:pb-0">
            {index < data.steps.length - 1 && <span className="absolute bottom-0 left-3 top-6 w-px bg-border" aria-hidden="true" />}
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary" aria-hidden="true">
              {index + 1}
            </span>
            <div className="min-w-0 pt-0.5 [overflow-wrap:anywhere]">
              <p className="font-medium">{step.title}</p>
              {step.detail && <p className="text-muted-foreground">{step.detail}</p>}
            </div>
          </li>
        ))}
      </ol>
  );
}

function Ideas({ data }: { data: IdeasCardData }) {
  return (
    <div className="space-y-3">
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
        Copy all lines
      </Button>
    </div>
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
          <div key={index} className="space-y-2 border-b pb-3 last:border-0 last:pb-0">
            <div className="flex items-center gap-2">
              <h5 className="min-w-0 flex-1 text-sm font-semibold">Post {index + 1}</h5>
              <span className={cn("text-xs tabular-nums", over ? "font-medium text-destructive" : "text-muted-foreground")}>
                {length}{limit !== null && ` / ${limit}`} characters{over && ", too long"}
              </span>
              <CopyButton text={post.content} label={`Copy post ${index + 1}`} />
            </div>
            <p className="text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">{post.content}</p>
            <p className="text-xs text-muted-foreground">{post.notes}</p>
          </div>
        );
      })}
    </div>
  );
}

interface ChatCardProps {
  card: Card;
  /** A quiz's choices so far, and where a new one goes. */
  answers?: Record<number, number>;
  onAnswer: (question: number, choice: number) => void;
  onSend?: (message: string) => void;
}

export function ChatCard({ card, answers = {}, onAnswer, onSend }: ChatCardProps) {
  if (card.name === "show_quiz") return <Quiz data={card.data} chosen={answers} onAnswer={onAnswer} onSend={onSend} />;
  if (card.name === "show_table") return <Table data={card.data} />;
  if (card.name === "show_posts") return <Posts data={card.data} />;
  if (card.name === "show_ideas") return <Ideas data={card.data} />;
  return <Steps data={card.data} />;
}
