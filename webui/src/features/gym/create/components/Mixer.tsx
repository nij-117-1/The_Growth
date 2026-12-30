"use client";
/** Idea Mixer: spin two unrelated words (or ask the AI for two, or type your own) and combine them. */
import { Fragment, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw, Shuffle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FeaturePage } from "@/features/common/components/feature-page";
import { LIMITS } from "../../types";
import { useStoredText } from "../../components/useStoredText";
import { addTryAction, newPairAction } from "../actions";
import { DEFAULT_PAIR, mixerTask, pickPair, pickWord, type Pair } from "../lib/mixer";
import { type MixRecord, MIXER_EXERCISE_ID } from "../lib/mixer-history";
import { MAX_TRY } from "../lib/tries";
import { SavePanel } from "./SavePanel";
import { ScreenHeader } from "./ScreenHeader";
import { useSaveAttempt } from "./useSaveAttempt";

const ID = MIXER_EXERCISE_ID;

// Adopted design (design-lab, 2026-12-30). Differs on purpose: one filled "Mix two new things" action (Ask AI is the
// secondary choice, with its data note beside it); the two words sit side by side with a "+" on wide screens; the empty
// idea box shows a worked example; the save and try actions come before the list of saved mixes, which is collapsed.
export function Mixer({ recent, historyFailed }: { recent: MixRecord[]; historyFailed: boolean }) {
  const router = useRouter();
  const [first, setFirst] = useStoredText("gym.create.mixer.first");
  const [second, setSecond] = useStoredText("gym.create.mixer.second");
  const [response, setResponse] = useStoredText("gym.create.mixer.idea");
  const saver = useSaveAttempt(ID);
  // " " marks a box the user emptied, so the default word does not come back while typing.
  const pair: Pair = [first ? first.trimStart() : DEFAULT_PAIR[0], second ? second.trimStart() : DEFAULT_PAIR[1]];
  const setters = [setFirst, setSecond];
  // Only changes when a new pair is made, so screen readers do not announce every keystroke.
  const [announce, setAnnounce] = useState("");
  // The pair and idea from before the last new pair, so "Put my last pair back" can restore them. Not saved.
  const [undo, setUndo] = useState<{ pair: Pair; response: string } | null>(null);
  const [aiError, setAiError] = useState("");
  // True while the pair on screen came from the AI and has not been edited since.
  const [fromAi, setFromAi] = useState(false);
  const [askingAi, startAi] = useTransition();
  const [tried, setTried] = useState("");
  const [tryError, setTryError] = useState("");
  const [addingTry, startTry] = useTransition();

  // A save changes the saved-mixes list on the server, so reload it after each save.
  useEffect(() => {
    if (saver.attempt) router.refresh();
  }, [saver.attempt, router]);

  // A new word means a new piece of work, so the next save does not overwrite the last one.
  const setWord = (index: number, word: string) => {
    setters[index](word || " ");
    setFromAi(false);
    saver.reset();
  };

  const changePair = ([a, b]: Pair) => {
    setWord(0, a);
    setWord(1, b);
    setAnnounce(`New pair: ${a} and ${b}.`);
  };

  const spin = () => {
    setUndo({ pair, response });
    changePair(pickPair(pair));
    setResponse("");
  };

  const askAi = () => {
    setAiError("");
    const before = { pair, response };
    startAi(async () => {
      try {
        const result = await newPairAction(pair);
        if (!result.ok) return setAiError(result.error);
        setUndo(before);
        changePair(result.data);
        setFromAi(true);
        setResponse("");
      } catch {
        setAiError("Could not get new things. Your pair is kept.");
      }
    });
  };

  const putBack = () => {
    if (!undo) return;
    changePair(undo.pair);
    setResponse(undo.response);
    setUndo(null);
  };

  const ideaText = response.trim().slice(0, MAX_TRY);
  const addTry = () => {
    setTryError("");
    startTry(async () => {
      const result = await addTryAction(ideaText).catch(() => ({ ok: false }));
      if (result.ok) setTried(ideaText);
      else setTryError("Could not add it. Try again.");
    });
  };

  const ready = pair.every((word) => word.trim()) && response.trim().length > 0;
  const busy = saver.pending || askingAi;
  const spinLabel = response.trim() && !saver.attempt ? "Mix new (clears your idea)" : "Mix two new things";

  return (
    <FeaturePage
      header={<ScreenHeader title="Idea Mixer" blurb="Put two unrelated things together and see what comes out." />}
      asideLabel="Save, next steps and saved mixes"
      aside={
        <>
          {!ready && <p className="text-sm text-muted-foreground">Write your idea to save it or get feedback.</p>}
          <SavePanel saver={saver} exerciseId={ID} disabled={!ready} onSave={(useAi) => saver.save(mixerTask(pair), response, useAi)} />
          <div className="space-y-2">
            <Button variant="outline" className="h-11 w-full" disabled={!ideaText || addingTry || tried === ideaText} onClick={addTry}>
              {tried && tried === ideaText ? "Added to Try it this week" : "Add to Try it this week"}
            </Button>
            <p className="text-xs text-muted-foreground">
              Puts this idea on your Create page, so you can test a small version this week.{" "}
              {response.trim().length > MAX_TRY && `Only the first ${MAX_TRY} characters are added.`}
            </p>
            {tryError && <p role="alert" className="text-sm text-destructive">{tryError}</p>}
          </div>
          <details className="group rounded-xl border bg-card p-4">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
              Your saved mixes
              <span className="text-sm font-normal text-muted-foreground">{historyFailed ? "" : recent.length ? `${recent.length} shown` : "None yet"}</span>
            </summary>
            <div className="mt-2 space-y-2">
              {historyFailed && <p role="alert" className="text-sm text-destructive">Could not load your saved mixes. Your current mix is kept.</p>}
              {!historyFailed && recent.length === 0 && (
                <p className="text-sm text-muted-foreground">Save an idea and it appears here, newest first.</p>
              )}
              {recent.length > 0 && (
                <ol className="space-y-2">
                  {recent.map((mix) => (
                    <li key={mix.id} className="rounded-lg border p-3">
                      <p className="text-xs text-muted-foreground">{mix.task}</p>
                      <p className="whitespace-pre-wrap break-words text-sm">{mix.idea}</p>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </details>
        </>
      }
    >
      <section aria-label="Your two things" className="space-y-4 rounded-xl border bg-card p-4">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-end">
          {pair.map((word, index) => (
            <Fragment key={index}>
              {index === 1 && (
                <span aria-hidden="true" className="hidden pb-2 text-2xl font-light text-muted-foreground sm:block">
                  +
                </span>
              )}
              <div className="flex items-end gap-1">
                <label className="min-w-0 flex-1 space-y-1 text-sm font-medium">
                  {index ? "Second thing" : "First thing"}
                  <Input value={word} maxLength={40} disabled={busy} onChange={(e) => setWord(index, e.target.value)} className="h-11 text-lg font-semibold md:h-11 md:text-lg" />
                </label>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-11"
                  aria-label={`Change the ${index ? "second" : "first"} thing`}
                  disabled={busy}
                  onClick={() => {
                    setUndo({ pair, response });
                    setWord(index, pickWord(pair));
                  }}
                >
                  <RefreshCw aria-hidden="true" />
                </Button>
              </div>
            </Fragment>
          ))}
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <Button className="h-11" onClick={spin} disabled={busy}>
            <Shuffle aria-hidden="true" /> {spinLabel}
          </Button>
          <Button variant="outline" className="h-11" onClick={askAi} disabled={busy}>
            <Sparkles aria-hidden="true" /> {askingAi ? "Asking AI…" : "Ask AI for two things"}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">“Ask AI for two things” sends your current two words to your AI model.</p>
        {askingAi && (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            Asking AI for two new things. Your words stay here until it answers.
          </p>
        )}
        {fromAi && <p className="text-sm text-muted-foreground">Written by AI. Change the words if you like.</p>}
        {undo && !busy && (
          <Button variant="link" className="h-11 px-0" onClick={putBack}>
            Put my last pair back
          </Button>
        )}
        {aiError && <p role="alert" className="text-sm text-destructive">{aiError}</p>}
        <p role="status" className="sr-only">
          {announce}
        </p>
      </section>
      <div className="space-y-2">
        {!response.trim() && (
          <p className="text-sm text-muted-foreground">
            For example, a bus stop and an aquarium: a waiting room with fish tanks, so the wait for the bus feels shorter.
          </p>
        )}
        <label className="block space-y-1 text-sm font-medium">
          What could these two make together?
          <Textarea
            value={response}
            maxLength={LIMITS.response}
            onChange={(e) => setResponse(e.target.value)}
            placeholder="What is it? Who is it for? How does it work?"
            className="min-h-40 text-base"
          />
        </label>
      </div>
    </FeaturePage>
  );
}
