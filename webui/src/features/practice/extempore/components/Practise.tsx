"use client";
/** The Practise tab: topic, speak, review. Takes are kept in this browser; the server only logs the id. */
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { deleteTake, listTakes, MAX_TAKES, saveTake, type Take } from "@/features/gym/studio/lib/takes";
import type { Story } from "../../story-bank/lib/schema";
import { logExtemporeAction } from "../actions";
import { averageOf, aiScores } from "../lib/rating";
import { fromLegacy, legacyTakesKey, measurePauses, takesKey, type ExtemporeTake, type LegacyRehearsal, type Topic } from "../lib/take";
import { SpeakStep } from "./SpeakStep";
import { TakeReview } from "./TakeReview";
import { TopicStep } from "./TopicStep";

type Step = "topic" | "speak" | "review";
type Row = ExtemporeTake & { url: string };

const STEPS: { id: Step; label: string }[] = [
  { id: "topic", label: "Topic" },
  { id: "speak", label: "Speak" },
  { id: "review", label: "Listen and rate" },
];
const when = (at: string) => new Date(at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

interface Props {
  owner: string;
  stories: Story[];
  topic: Topic | null;
  onTopic: (topic: Topic | null) => void;
  /** Changes each time a story is sent here, so the topic step opens with that story. */
  jump: number;
}

export function Practise({ owner, stories, topic, onTopic, jump }: Props) {
  const [takes, setTakes] = useState<Row[] | null>(null);
  const [step, setStep] = useState<Step>("topic");
  const [current, setCurrent] = useState<Row | null>(null);
  const [minutes, setMinutes] = useState(2);
  const [prep, setPrep] = useState(30);
  const [message, setMessage] = useState("");
  const [seenJump, setSeenJump] = useState(jump);
  const urls = useRef<string[]>([]);

  // A story sent from another tab opens the topic step. Adjusted during render, not in an effect.
  if (jump !== seenJump) {
    setSeenJump(jump);
    setStep("topic");
    setCurrent(null);
  }

  useEffect(() => {
    let alive = true;
    const made = urls.current;
    Promise.all([listTakes(takesKey(owner)), listTakes(legacyTakesKey(owner))])
      .then(([fresh, old]) => {
        if (!alive) return;
        const all: ExtemporeTake[] = [
          ...(fresh as ExtemporeTake[]),
          ...(old as unknown as LegacyRehearsal[]).map(fromLegacy),
        ].sort((a, b) => b.at.localeCompare(a.at));
        const rows = all.map((take) => ({ ...take, url: URL.createObjectURL(take.blob) }));
        made.push(...rows.map((row) => row.url));
        setTakes(rows);
      })
      .catch(() => {
        setTakes([]);
        setMessage("Saved takes could not be opened. New ones last until you leave the page.");
      });
    return () => {
      alive = false;
      made.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [owner]);

  const keep = async (row: Row) => {
    const stored: Row = { ...row };
    delete (stored as Partial<Row>).url;
    try {
      await saveTake(stored as Take);
    } catch {
      setMessage("This take could not be kept. It will be gone when you leave the page.");
    }
  };

  const finish = async (blob: Blob, seconds: number) => {
    if (!topic) return;
    const id = crypto.randomUUID();
    const pauses = await measurePauses(blob);
    const take: ExtemporeTake = {
      id,
      owner: takesKey(owner),
      at: new Date().toISOString(),
      blob,
      topic: topic.text,
      source: topic.source,
      seconds,
      targetSeconds: minutes * 60,
      prepSeconds: prep,
      pauses,
    };
    const row: Row = { ...take, url: URL.createObjectURL(blob) };
    urls.current.push(row.url);
    setTakes((old) => [row, ...(old ?? [])]);
    setCurrent(row);
    setStep("review");
    void logExtemporeAction(id).catch(() => setMessage("The activity log was not updated."));
    await keep(row);
  };

  const update = (next: ExtemporeTake) => {
    const row = { ...next, url: (next as Row).url } as Row;
    setTakes((old) => old?.map((item) => (item.id === row.id ? row : item)) ?? null);
    setCurrent(row);
    void keep(row);
  };

  const remove = async (id: string) => {
    try {
      await deleteTake(id);
      setTakes((old) => old?.filter((item) => item.id !== id) ?? null);
      setCurrent(null);
      setStep("topic");
    } catch {
      setMessage("That take could not be deleted.");
    }
  };

  const open = (row: Row) => {
    setCurrent(row);
    setStep("review");
  };

  const full = (takes?.length ?? 0) >= MAX_TAKES;
  const avoid = (takes ?? []).slice(0, 8).map((item) => item.topic);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <section aria-label="Practice" className="min-w-0 space-y-5 rounded-xl border bg-card p-4 sm:p-6">
        <ol aria-label="Steps" className="flex flex-wrap gap-2 text-sm">
          {STEPS.map((item, index) => (
            <li key={item.id} aria-current={step === item.id ? "step" : undefined} className={`flex items-center gap-2 rounded-full border px-3 py-1 ${step === item.id ? "border-primary bg-primary/10 font-medium" : "text-muted-foreground"}`}>
              <span aria-hidden="true">{index + 1}</span>
              {item.label}
            </li>
          ))}
        </ol>

        {step === "topic" && (
          <TopicStep
            topic={topic}
            onTopic={onTopic}
            stories={stories}
            avoid={avoid}
            minutes={minutes}
            onMinutes={setMinutes}
            prep={prep}
            onPrep={setPrep}
            onStart={() => setStep("speak")}
            blocked={full ? `You have ${MAX_TAKES} takes. Delete one to record again.` : undefined}
          />
        )}

        {step === "speak" && topic && (
          <SpeakStep topic={topic} minutes={minutes} prep={prep} onDone={(blob, seconds) => void finish(blob, seconds)} onBack={() => setStep("topic")} />
        )}

        {step === "review" && current && (
          <TakeReview take={current} onChange={update} onDelete={() => void remove(current.id)} onAgain={() => setStep("speak")} onNewTopic={() => setStep("topic")} />
        )}

        {step === "review" && !current && (
          <p className="text-sm text-muted-foreground">Choose a take on the right, or record one.</p>
        )}

        {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
      </section>

      <aside aria-labelledby="takes-heading" className="space-y-3 lg:self-start">
        <div className="flex items-center justify-between gap-2">
          <h2 id="takes-heading" className="text-base font-semibold">Your takes</h2>
          <Button variant="outline" className="h-11" onClick={() => setStep("topic")}>New topic</Button>
        </div>
        {takes === null ? (
          <p role="status" className="text-sm text-muted-foreground">Opening your saved takes…</p>
        ) : takes.length === 0 ? (
          <p className="text-sm text-muted-foreground">No takes yet. For example, pick “A time I changed my mind about something small”, speak for one minute, and you will hear it back straight away.</p>
        ) : (
          <ul className="max-h-[70vh] space-y-2 overflow-y-auto pr-1">
            {takes.map((take) => {
              const selfAvg = averageOf(take.self?.scores);
              const aiAvg = take.ai ? averageOf(aiScores(take.ai.rating)) : null;
              return (
                <li key={take.id}>
                  <button
                    type="button"
                    aria-current={current?.id === take.id ? "true" : undefined}
                    onClick={() => open(take)}
                    className="flex min-h-11 w-full flex-col items-start gap-0.5 rounded-lg border bg-background p-3 text-left text-sm hover:border-primary focus-visible:ring-2 focus-visible:ring-ring aria-[current=true]:border-primary aria-[current=true]:bg-primary/5"
                  >
                    <span className="line-clamp-2 font-medium">{take.topic}</span>
                    <span className="text-xs text-muted-foreground">
                      {when(take.at)} · {take.legacy ? "earlier rehearsal" : `${Math.floor(take.seconds / 60)}:${String(Math.round(take.seconds) % 60).padStart(2, "0")}`}
                      {selfAvg !== null && ` · you ${selfAvg}`}
                      {aiAvg !== null && ` · AI ${aiAvg}`}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </aside>
    </div>
  );
}
