"use client";
/** Plays two notes or a chord with Web Audio; you name it. Nothing leaves the browser. */
import { useState } from "react";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EAR_MODES, HOOKS, makeQuestion, midiToFrequency, noteName, type EarQuestion } from "../lib/music";
import { tone, useAudio } from "./audio";
import { weakest } from "../lib/results";
import { Choices } from "./Choices";
import { ProgressNote, useResults, type History } from "./results";

export function EarTrainer({ history, initialMode }: { history: History; initialMode?: string }) {
  const audio = useAudio();
  const results = useResults(history);
  const [modeId, setModeId] = useState((EAR_MODES.find((item) => item.id === initialMode) ?? EAR_MODES[0]).id);
  const [question, setQuestion] = useState<EarQuestion | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const [error, setError] = useState("");
  const mode = EAR_MODES.find((item) => item.id === modeId)!;

  const weak = weakest(results.rows, `ear.${mode.id}`);

  const play = (root: number, choice: number) => {
    const context = audio();
    if (!context) return setError("This browser cannot play sound.");
    const start = context.currentTime + 0.05;
    mode.choices[choice].steps.forEach((step, i) => {
      tone(context, midiToFrequency(root + step), start + (mode.together ? 0 : i * 0.7), mode.together ? 1.6 : 0.65, mode.together ? 0.15 : 0.25);
    });
  };

  const next = () => {
    const fresh = makeQuestion(mode, Math.random, question ?? undefined, weak);
    setQuestion(fresh);
    setPicked(null);
    play(fresh.root, fresh.answer);
  };

  const answer = (choice: number) => {
    if (!question || picked !== null) return;
    setPicked(choice);
    setScore((old) => ({ right: old.right + (choice === question.answer ? 1 : 0), total: old.total + 1 }));
    results.save({ activity: `ear.${mode.id}.${mode.choices[question.answer].label}`, correct: choice === question.answer ? 1 : 0, total: 1 });
  };

  const answered = picked !== null && question;
  const right = answered && picked === question.answer;

  return (
    <div className="space-y-4">
      <Choices
        label="Practise"
        value={modeId}
        options={EAR_MODES.map((item) => ({ value: item.id, label: item.name }))}
        onChange={(id) => {
          setModeId(id);
          setQuestion(null);
          setPicked(null);
          setScore({ right: 0, total: 0 });
        }}
      />
      <details key={mode.id} className="rounded-xl border bg-card p-4">
        <summary className="min-h-11 cursor-pointer content-center font-medium">Meet the sounds first</summary>
        <ul className="space-y-2 pt-2">
          {mode.choices.map((choice, i) => (
            <li key={choice.label} className="flex flex-wrap items-center gap-2">
              <Button variant="outline" className="h-11 sm:h-11" onClick={() => play(60, i)}>
                <Play aria-hidden="true" />
                {choice.label}
              </Button>
              {!mode.together && mode.id !== "direction" && HOOKS[choice.label] && (
                <span className="text-sm text-muted-foreground">Think of {HOOKS[choice.label]}</span>
              )}
            </li>
          ))}
        </ul>
      </details>
      <section aria-label="Question" className="space-y-4 rounded-xl border bg-card p-4">
        <p className="font-medium">{mode.question}</p>
        <div className="flex flex-wrap items-center gap-2">
          <Button className="h-11 sm:h-11" variant={!question || answered ? "default" : "outline"} onClick={!question || answered ? next : () => play(question.root, question.answer)}>
            <Play aria-hidden="true" />
            {!question ? "Play first sound" : answered ? "Next sound" : "Play again"}
          </Button>
          <span className="text-sm text-muted-foreground">
            {score.total ? `${score.right} of ${score.total} right` : "Turn your sound on."}
          </span>
        </div>
        <div role="group" aria-label="Your answer" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {mode.choices.map((choice, i) => (
            <Button
              key={choice.label}
              variant="outline"
              className={`h-12 sm:h-12 ${answered && i === question.answer ? "border-2 border-primary font-bold" : ""}`}
              disabled={!question || (picked !== null && i !== question.answer && i !== picked)}
              onClick={() => (picked === null ? answer(i) : play(question!.root, i))}
            >
              {answered && i === question.answer ? "✓ " : answered && i === picked ? "✗ " : ""}
              {choice.label}
            </Button>
          ))}
        </div>
        <p role="status" className="text-sm">
          {answered
            ? `${right ? "Yes" : "Not quite"}: it was ${mode.choices[question.answer].label}, starting on ${noteName(question.root)}.${right ? "" : " Press the two marked answers to hear the difference."}`
            : ""}
        </p>
      </section>
      <ProgressNote results={results} prefix={`ear.${mode.id}`} empty="Answer a few to set your starting point." />
      {weak.length > 0 && <p className="text-sm">You miss {weak.join(" and ")} most, so they come up more often.</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
