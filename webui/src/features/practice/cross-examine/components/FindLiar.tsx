/** Find the liar: question three witnesses, then name the liar and the evidence that breaks the lie. */
"use client";

import { useState, useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { trackSessionWork } from "@/features/sessions/components/tool-sessions";
import { cn } from "@/lib/utils";
import type { ActionResult } from "@/lib/action-result";
import { accuseAction, askWitnessAction, newInterviewAction } from "../actions";
import { mark, type Outcome } from "../lib/case";
import { canAccuse, traySteps, trayHint, type TrayPick } from "../lib/tray";
import { countCracked, findResultText } from "../lib/score";
import { CaseSetup, Choice, CONFIRM_MS } from "./shared";
import {
  MAX_QUESTION_CHARS, MAX_QUESTIONS, SURENESS,
  type CaseRequest, type Exchange, type PublicCase, type Reveal,
} from "../types";

interface Game {
  sealed: string;
  data: PublicCase;
  chats: Exchange[];
  liar: number | null;
  sentence: number | null;
  evidence: number | null;
  sure: (typeof SURENESS)[number] | null;
  reveal: Reveal | null;
  /** Finished cases of this session, oldest first. */
  past: { title: string; result: string }[];
}

const HEADLINES: Record<Outcome, string> = {
  cracked: "Cracked. Right liar, right sentence, right proof.",
  "liar-only": "Right person, but your proof does not hold.",
  "accused-mistaken": "You accused someone who only made a mistake.",
  "accused-honest": "You accused a witness who told it as it was.",
};

const rowClass = (picked: boolean) =>
  cn(
    "min-h-11 w-full rounded-lg border p-2 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring",
    picked && "border-primary bg-primary/10",
  );

export function FindLiar() {
  const { value: game, setValue: setGame, hydrated } = usePersistedState<Game | null>({
    key: "practice.cross-examine.game.v1",
    initialValue: null,
  });
  const [request, setRequest] = useState<CaseRequest>({ setting: "Office", level: "Medium" });
  const [drafts, setDrafts] = useState<string[]>(["", "", ""]);
  const [error, setError] = useState("");
  const [waiting, setWaiting] = useState("");
  const [armed, setArmed] = useState(false);
  const [busy, startTransition] = useTransition();

  const left = MAX_QUESTIONS - (game?.chats.length ?? 0);
  const done = !!game?.reveal;
  const pick: TrayPick = {
    liar: game?.liar ?? null,
    sentence: game?.sentence ?? null,
    evidence: game?.evidence ?? null,
    sure: game?.sure ?? null,
  };
  const ready = canAccuse(pick);
  const history = countCracked(game?.past ?? []);

  /** One server call at a time. The session cannot be switched while it runs. */
  function run<T>(message: string, call: () => Promise<ActionResult<T>>, apply: (data: T) => void) {
    setError("");
    setWaiting(message);
    startTransition(async () => {
      const finish = trackSessionWork("practice.cross-examine");
      try {
        const result = await call();
        if (!result.ok) setError(result.error);
        else apply(result.data);
      } catch {
        setError("Could not reach the server. Try again.");
      } finally {
        finish();
      }
    });
  }

  function newCase() {
    if (game && !done && !armed) {
      setArmed(true);
      window.setTimeout(() => setArmed(false), CONFIRM_MS);
      return;
    }
    setArmed(false);
    run("Writing a case and checking that it can be solved. This can take a minute.", () => newInterviewAction(request), (made) => {
      setDrafts(["", "", ""]);
      setGame((current) => ({
        ...made, chats: [], liar: null, sentence: null, evidence: null, sure: null, reveal: null, past: current?.past ?? [],
      }));
    });
  }

  function ask(witness: number) {
    const question = drafts[witness]!.trim();
    if (!game || !question || busy || left <= 0) return;
    const { sealed, chats } = game;
    run(`${game.data.witnesses[witness]!.name} is answering.`, () => askWitnessAction({ sealed, witness, question, history: chats }), (answer) => {
      setDrafts((all) => all.map((text, i) => (i === witness ? "" : text)));
      setGame((current) => current && { ...current, chats: [...current.chats, { witness, question, answer }] });
    });
  }

  function accuse() {
    if (!game || !ready || !game.sure) return;
    const accusation = { liar: game.liar!, sentence: game.sentence!, evidence: game.evidence! };
    const { sealed, sure, data } = game;
    run("Opening the file.", () => accuseAction(sealed, accusation), (reveal) => {
      const outcome = mark(reveal.key, reveal.mistaken, accusation);
      const result = findResultText(outcome, sure);
      setGame((current) => current && { ...current, reveal, past: [...current.past, { title: data.title, result }] });
    });
  }

  const outcome =
    game?.reveal && game.liar !== null && game.sentence !== null && game.evidence !== null
      ? mark(game.reveal.key, game.reveal.mistaken, { liar: game.liar, sentence: game.sentence, evidence: game.evidence })
      : null;

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Three witnesses. One is lying, and another has made an honest mistake. You have {MAX_QUESTIONS} questions. All
        evidence is true. Cases and answers are written by AI and can contain errors. Your questions are sent to the model.
      </p>

      <CaseSetup
        request={request}
        onChange={setRequest}
        busy={busy}
        hydrated={hydrated}
        armed={armed}
        unfinished={!!game && !done}
        onNew={newCase}
      />

      <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground empty:hidden">
        {busy && (
          <>
            <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden="true" />
            {waiting}
          </>
        )}
      </p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {!game && (
        <section aria-labelledby="how-heading" className="space-y-3 rounded-xl border bg-card p-4">
          <h2 id="how-heading" className="font-semibold">How a round goes</h2>
          <ol className="list-decimal space-y-2 pl-5 text-sm">
            <li>Press New case. The AI writes a crime with three witnesses. One of them lies, and one makes an honest mistake.</li>
            <li>Ask up to {MAX_QUESTIONS} questions in total. Look for answers that clash with the evidence or with each other.</li>
            <li>Tap the one sentence you think is a lie, the evidence that breaks it, and how sure you are.</li>
            <li>Accuse. The file opens and shows what really happened.</li>
          </ol>
          <p className="rounded-lg bg-muted/50 p-3 text-sm">
            <strong>Example, made up for this page:</strong> Ren says “My card does not open the safe room.” The key card log
            shows that card opened the safe at 21:14. That sentence is the lie, and the log is the proof.
          </p>
        </section>
      )}

      {game && (
        <>
          <section className="space-y-1">
            <h2 className="text-lg font-semibold">{game.data.title}</h2>
            <p className="text-sm">{game.data.incident}</p>
            {!done && (
              <p className="text-sm font-medium">
                {left > 0 ? `Questions left: ${left} of ${MAX_QUESTIONS}` : "No questions left. Make your accusation above."}
              </p>
            )}
          </section>

          {game && !done && (
            <section
              aria-labelledby="tray-heading"
              className="sticky top-[calc(var(--navbar-height,4rem)+0.5rem)] z-20 space-y-2 rounded-xl border bg-card p-3 shadow-sm sm:space-y-3 sm:p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="tray-heading" className="font-semibold">Your accusation</h2>
                <ol className="flex flex-wrap gap-2 text-xs" aria-label="Progress">
                  {traySteps(pick).map((step) => (
                    <li
                      key={step.label}
                      className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5", step.done ? "border-primary text-primary" : "text-muted-foreground")}
                    >
                      {step.done && <Check className="size-3" aria-hidden="true" />}
                      {step.label}
                      <span className="sr-only">{step.done ? ", done" : ", to do"}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="grid gap-2 text-sm sm:grid-cols-2">
                <p className="line-clamp-2">
                  {game.liar === null || game.sentence === null
                    ? <span className="text-muted-foreground">No lie chosen yet.</span>
                    : <>{game.data.witnesses[game.liar]!.name}: “{game.data.witnesses[game.liar]!.statement[game.sentence]}”</>}
                </p>
                <p className="line-clamp-2">
                  {game.evidence === null
                    ? <span className="text-muted-foreground">No proof chosen yet.</span>
                    : <>Proof: {game.data.evidence[game.evidence]!.source}</>}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Choice label="How sure are you?" options={SURENESS} value={game.sure} disabled={busy} onChange={(sure) => setGame({ ...game, sure })} />
                <Button type="button" className="min-h-11 sm:ml-auto" disabled={!ready || busy} onClick={accuse} aria-describedby="tray-hint">
                  Accuse
                </Button>
              </div>
              <p id="tray-hint" className="text-sm text-muted-foreground">{trayHint(pick)}</p>
            </section>
          )}

          {game && done && outcome && (
            <section role="status" className="space-y-2 rounded-xl border bg-muted/50 p-4 text-sm">
              <h2 className="text-base font-semibold">{HEADLINES[outcome]}</h2>
              {game.sure === "Sure" && (outcome === "accused-mistaken" || outcome === "accused-honest") && (
                <p className="font-medium">You were sure. That is the costliest kind of error.</p>
              )}
              <p><strong>What happened:</strong> {game.reveal!.truth}</p>
              <p><strong>The lie:</strong> {game.reveal!.lieWhy}</p>
              <p><strong>The honest mistake:</strong> {game.reveal!.mistakeWhy}</p>
              <p><strong>A question that would crack it:</strong> {game.reveal!.crackingQuestion}</p>
              <Button type="button" className="min-h-11" disabled={busy} onClick={newCase}>Next case</Button>
            </section>
          )}

          <section aria-labelledby="evidence-heading" className="space-y-2">
            <h3 id="evidence-heading" className="font-semibold">Evidence</h3>
            <ul className="grid gap-2 sm:grid-cols-2">
              {game.data.evidence.map((item, i) => (
                <li key={i}>
                  <button
                    type="button"
                    aria-pressed={game.evidence === i}
                    disabled={done}
                    className={cn(rowClass(game.evidence === i), "h-full bg-card", game.reveal?.key.evidence === i && "border-2 border-primary")}
                    onClick={() => setGame({ ...game, evidence: i })}
                  >
                    <span className="block text-xs text-muted-foreground">
                      {item.source}
                      {game.reveal?.key.evidence === i && <strong className="text-primary"> · Breaks the lie</strong>}
                    </span>
                    {item.text}
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <div className="grid items-start gap-4 lg:grid-cols-3">
            {game.data.witnesses.map((witness, w) => (
              <section key={w} aria-label={witness.name} className="space-y-2 rounded-xl border bg-card p-3">
                <h3 className="font-semibold">
                  {witness.name} <span className="text-sm font-normal text-muted-foreground">{witness.role}</span>
                </h3>
                {done && (
                  <p className="text-sm font-medium text-primary">
                    {w === game.reveal!.key.liar ? "Lied" : w === game.reveal!.mistaken ? "Honest, but mistaken" : "Told it as it was"}
                  </p>
                )}
                <ul className="space-y-1">
                  {witness.statement.map((line, s) => {
                    const picked = game.liar === w && game.sentence === s;
                    const lie = game.reveal?.key.liar === w && game.reveal.key.sentence === s;
                    return (
                      <li key={s}>
                        <button
                          type="button"
                          aria-pressed={picked}
                          disabled={done}
                          className={cn(rowClass(picked), lie && "border-2 border-primary")}
                          onClick={() => setGame({ ...game, liar: w, sentence: s })}
                        >
                          {line}
                          {lie && <strong className="text-primary"> (the lie)</strong>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {game.chats.filter((x) => x.witness === w).map((x, i) => (
                  <div key={i} className="space-y-1 border-t pt-2 text-sm">
                    <p className="font-medium">You: {x.question}</p>
                    <p>{witness.name}: {x.answer}</p>
                  </div>
                ))}
                {!done && left > 0 && (
                  <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); ask(w); }}>
                    <Input
                      aria-label={`Question for ${witness.name}`}
                      placeholder="Ask a question"
                      className="min-h-11"
                      maxLength={MAX_QUESTION_CHARS}
                      value={drafts[w]}
                      onChange={(event) => setDrafts(drafts.map((text, i) => (i === w ? event.target.value : text)))}
                    />
                    <Button type="submit" variant="outline" className="min-h-11" disabled={busy || !drafts[w]!.trim()}>Ask</Button>
                  </form>
                )}
              </section>
            ))}
          </div>
        </>
      )}

      {!!game?.past.length && (
        <details className="rounded-xl border bg-card p-4">
          <summary className="min-h-11 cursor-pointer content-center font-semibold">
            Finished cases in this session ({history.total}). Cracked {history.cracked}.
          </summary>
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            {game.past.map((item, i) => (
              <li key={i}>{item.title}: {item.result}</li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
