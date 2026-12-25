"use client";
/** Idea Mixer: spin two unrelated words (or type your own) and combine them. */
import { RefreshCw, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { LIMITS } from "../../types";
import { useStoredText } from "../../components/useStoredText";
import { DEFAULT_PAIR, mixerTask, pickPair, pickWord, type Pair } from "../lib/mixer";
import { SavePanel } from "./SavePanel";
import { ScreenHeader } from "./ScreenHeader";
import { useSaveAttempt } from "./useSaveAttempt";

const ID = "create-mixer";

export function Mixer() {
  const [first, setFirst] = useStoredText("gym.create.mixer.first");
  const [second, setSecond] = useStoredText("gym.create.mixer.second");
  const [response, setResponse] = useStoredText("gym.create.mixer.idea");
  const saver = useSaveAttempt(ID);
  // " " marks a box the user emptied, so the default word does not come back while typing.
  const pair: Pair = [first ? first.trimStart() : DEFAULT_PAIR[0], second ? second.trimStart() : DEFAULT_PAIR[1]];
  const setters = [setFirst, setSecond];

  // A new word means a new piece of work, so the next save does not overwrite the last one.
  const setWord = (index: number, word: string) => {
    setters[index](word || " ");
    saver.reset();
  };

  const spin = () => {
    const [a, b] = pickPair(pair);
    setWord(0, a);
    setWord(1, b);
    setResponse("");
  };

  const ready = pair.every((word) => word.trim()) && response.trim().length > 0;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <ScreenHeader title="Idea Mixer" blurb="Put two unrelated things together and see what comes out." />
      <section aria-label="Your two things" className="space-y-3 rounded-xl border bg-card p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          {pair.map((word, index) => (
            <div key={index} className="flex items-end gap-1">
              <label className="min-w-0 flex-1 space-y-1 text-sm font-medium">
                {index ? "Second thing" : "First thing"}
                <Input value={word} maxLength={40} disabled={saver.pending} onChange={(e) => setWord(index, e.target.value)} className="h-11 text-lg font-semibold md:h-11 md:text-lg" />
              </label>
              <Button
                variant="ghost"
                size="icon"
                className="size-11"
                aria-label={`Change the ${index ? "second" : "first"} thing`}
                disabled={saver.pending}
                onClick={() => setWord(index, pickWord(pair))}
              >
                <RefreshCw aria-hidden="true" />
              </Button>
            </div>
          ))}
        </div>
        <Button variant="outline" className="h-11 w-full" onClick={spin} disabled={saver.pending}>
          <Shuffle aria-hidden="true" /> {response.trim() && !saver.attempt ? "New pair (clears your idea)" : "New pair"}
        </Button>
        <p role="status" className="sr-only">
          {pair[0]} and {pair[1]}
        </p>
      </section>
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
      <SavePanel saver={saver} exerciseId={ID} disabled={!ready} onSave={(useAi) => saver.save(mixerTask(pair), response, useAi)} />
    </div>
  );
}
