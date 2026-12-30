// src/features/learning/memory-quiz/components/QuizEmpty.tsx
/**
 * Shown when there is no question to ask. With an empty bank it teaches the quiz loop with a
 * worked example (not saved anywhere). With a topic that has no questions it names the topic and
 * offers a way back to all topics.
 */
import Link from "next/link";
import { Brain } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const QUIZ_PATH = "/remember/memory-quiz";
const BANK_PATH = "/remember/memory-questions";

export function QuizEmpty({ bankEmpty, topic }: { bankEmpty: boolean; topic?: string }) {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
        <Brain className="h-8 w-8 text-muted-foreground/50" aria-hidden />
        <div className="space-y-1">
          <p className="text-sm font-medium">No questions to quiz yet</p>
          <p className="mx-auto max-w-sm text-sm text-muted-foreground">
            {bankEmpty
              ? "The quiz asks questions from your Question Bank. Write one or generate some from your notes."
              : topic
                ? `There are no questions on "${topic}" yet.`
                : "There are no questions to quiz right now."}
          </p>
        </div>

        {bankEmpty && (
          <figure className="w-full max-w-sm rounded-lg border border-border bg-muted/40 p-4 text-left">
            <figcaption className="mb-2 text-xs font-medium text-muted-foreground">Example, not saved to your bank</figcaption>
            <p className="break-words text-sm font-semibold">What is the capital of France?</p>
            <p className="mt-2 text-xs text-muted-foreground">
              Say the answer in your head, then show it. Mark it knew or missed. Misses come back straight away.
            </p>
            <p className="mt-2 text-sm">Answer: Paris</p>
          </figure>
        )}

        <div className="flex w-full flex-col gap-2 pt-1 sm:w-auto sm:flex-row">
          <Button asChild>
            <Link href={BANK_PATH}>Go to Question Bank</Link>
          </Button>
          {!bankEmpty && topic && (
            <Button asChild variant="ghost">
              <Link href={QUIZ_PATH}>Quiz all topics</Link>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
