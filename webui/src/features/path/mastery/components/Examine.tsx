"use client";

/** The daily screen: one question at a time, then the verdict. */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { VoiceTextarea } from "@/features/voice";
import { Chip } from "@/features/gym/feel/components/Chip";
import { answerAction, cancelExamAction, disputeAction, draftTopicsAction, startExamAction } from "../actions";
import { CONFIDENCE, CONFIDENCE_LABELS, LIMITS, PROOF_LEVELS, VERDICT_LABELS, type Confidence, type Field } from "../types";
import { ConfirmButton } from "./ConfirmButton";
import type { Run } from "./MasteryApp";

export function Examine({ field, run, busy }: { field: Field; run: Run; busy: boolean }) {
  const [draft, setDraft] = useState("");
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const { exam, last } = field;
  const titleOf = (topicId: string) => field.topics.find((topic) => topic.id === topicId)?.title ?? "";

  if (exam) {
    const proof = PROOF_LEVELS[exam.level - 1];
    const turn = exam.turns.length;
    const final = turn >= proof.turns;
    const ready = draft.trim() !== "" && (!final || confidence !== null);
    const send = () => {
      if (busy || !ready) return;
      run(final ? "Weighing your answers…" : "Thinking of a follow-up…", () => answerAction(field.id, exam.id, turn, draft, confidence), () => {
        setDraft("");
        setConfidence(null);
      });
    };
    return (
      <section aria-labelledby="exam-heading" className="mx-auto w-full max-w-3xl space-y-4">
        <header>
          <h2 id="exam-heading" className="text-lg font-semibold break-words">{titleOf(exam.topicId)}</h2>
          <p className="text-sm text-muted-foreground">
            {exam.recheck ? "Recheck" : "Proving"}: {proof.name}, {proof.means}. Question {turn} of {proof.turns}.
          </p>
        </header>
        <ol className="space-y-2">
          {exam.turns.map((item, index) => (
            <li key={index} className="space-y-2">
              <p className="rounded-xl border bg-card p-3 text-sm break-words whitespace-pre-wrap">
                <span className="block text-xs font-semibold">Examiner (AI)</span>
                {item.question}
              </p>
              {item.answer && <p className="ml-6 rounded-xl border bg-accent p-3 text-sm break-words whitespace-pre-wrap text-accent-foreground">{item.answer}</p>}
            </li>
          ))}
        </ol>
        <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); send(); }}>
          <label className="block space-y-1 font-medium">
            Your answer
            <VoiceTextarea
              value={draft}
              maxLength={LIMITS.answer}
              readOnly={busy}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                  event.preventDefault();
                  send();
                }
              }}
              placeholder="Answer from memory. “I don’t know” is an honest answer."
              className="min-h-32 text-base"
            />
          </label>
          {final && (
            <fieldset>
              <legend className="mb-1 text-sm font-medium">Before you see the result: how sure are you?</legend>
              <div className="flex flex-wrap gap-2">
                {CONFIDENCE.map((value) => (
                  <Chip key={value} name="confidence" label={CONFIDENCE_LABELS[value]} checked={confidence === value} onChange={() => setConfidence(value)} />
                ))}
              </div>
            </fieldset>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" className="h-11" disabled={busy || !ready}>{final ? "Get the verdict" : "Answer"}</Button>
            <ConfirmButton label="Leave exam" confirm="Tap again to discard this exam" disabled={busy} onConfirm={() => run("Closing…", () => cancelExamAction(field.id))} />
          </div>
        </form>
      </section>
    );
  }

  const next = (
    <Button type="button" className="h-11" disabled={busy || field.topics.length === 0} onClick={() => run("Writing your question…", () => startExamAction(field.id, null))}>
      {last ? "Next question" : "Examine me on my weakest spot"}
    </Button>
  );

  if (!last) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-3 rounded-xl border bg-card p-6 text-center">
        {field.topics.length ? (
          <>
            <p className="text-sm">One question, then follow-ups that push on your answer. Confident mistakes and topics due for a check come first.</p>
            {next}
          </>
        ) : (
          <>
            <p className="text-sm">There are no topics yet. Let the AI draft a list, then remove what does not belong. Or add your own in Territory, for example “Offer and acceptance”.</p>
            <Button type="button" className="h-11" disabled={busy} onClick={() => run("Drafting topics…", () => draftTopicsAction(field.id))}>Draft my topics</Button>
          </>
        )}
      </div>
    );
  }

  return (
    <section aria-labelledby="verdict-heading" className="mx-auto w-full max-w-3xl space-y-3 rounded-xl border bg-card p-4">
      <h2 id="verdict-heading" className="font-semibold break-words">
        {VERDICT_LABELS[last.verdict]}: {titleOf(last.topicId)} ({PROOF_LEVELS[last.level - 1].name})
      </h2>
      <p className="text-xs text-muted-foreground">Judged by AI, which can be wrong. You said: {CONFIDENCE_LABELS[last.confidence]}.</p>
      <p role="status" className="text-sm font-medium">
        {last.disputed ? "You disputed this verdict. Your level and mistake book are as they were before." : last.note}
      </p>
      {last.verdict !== "pass" && last.confidence === "sure" && !last.disputed && (
        <p className="text-sm">You were certain here, so this comes back first.</p>
      )}
      <dl className="space-y-2 text-sm break-words">
        <div><dt className="font-semibold">What was right</dt><dd>{last.wentWell}</dd></div>
        <div><dt className="font-semibold">What was missing or wrong</dt><dd>{last.gaps}</dd></div>
        <div><dt className="font-semibold">A strong answer</dt><dd className="whitespace-pre-wrap">{last.modelAnswer}</dd></div>
      </dl>
      {last.source ? (
        <blockquote className="border-l-4 pl-3 text-sm break-words">
          “{last.source.quote}”
          <footer className="text-xs text-muted-foreground">Found in your source: {last.source.title}. Check that it really supports the answer.</footer>
        </blockquote>
      ) : (
        <p className="rounded-lg border bg-muted p-3 text-sm">Not verified: no matching quote in your sources. Check it before you repeat it.</p>
      )}
      <div className="flex flex-wrap gap-2">
        {next}
        {!last.disputed && (
          <ConfirmButton label="I disagree" confirm="Tap again to undo this verdict" disabled={busy} onConfirm={() => run("Undoing…", () => disputeAction(field.id, last.examId))} />
        )}
      </div>
    </section>
  );
}
