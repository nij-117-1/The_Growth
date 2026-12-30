"use client";
/** One Signal Desk set in progress: the slips, the message, the verdict buttons and the test bench. */
import { useState, type KeyboardEvent, type Ref } from "react";
import { Check, Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { probe, PROBES, type Probe } from "../lib/probes";

export interface Judging {
  texts: string[];
  /** true = coded, false = clean, null = not judged yet. */
  flags: (boolean | null)[];
  index: number;
}

interface Props extends Judging {
  pending: boolean;
  slipRef: Ref<HTMLParagraphElement>;
  onOpen: (index: number) => void;
  onJudge: (coded: boolean) => void;
  onMark: () => void;
}

const verdict = (flag: boolean | null) => (flag === null ? "open" : flag ? "coded" : "clean");

export function SignalPlay({ texts, flags, index, pending, slipRef, onOpen, onJudge, onMark }: Props) {
  const [tool, setTool] = useState<Probe | null>(null);
  const [shift, setShift] = useState(3);
  const judged = flags.filter((flag) => flag !== null).length;
  const text = texts[index];

  // Keys work only while focus is on the desk, so they never fire from elsewhere on the page.
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    if (event.key === "1") onJudge(false);
    else if (event.key === "2") onJudge(true);
    else return;
    event.preventDefault();
  };

  return (
    <div data-desk className="scroll-mt-24 space-y-4" onKeyDown={onKeyDown}>
      <nav aria-label="Messages in this set" className="grid grid-cols-4 gap-2 sm:grid-cols-8">
        {texts.map((slip, i) => (
          <button
            key={slip}
            type="button"
            aria-current={i === index ? "true" : undefined}
            onClick={() => onOpen(i)}
            className={cn(
              "flex min-h-14 flex-col items-center justify-center rounded-lg border text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/60",
              flags[i] === null ? "border-dashed bg-background" : flags[i] ? "border-foreground bg-foreground text-background" : "bg-muted",
              i === index && "ring-2 ring-ring ring-offset-2 ring-offset-background",
            )}
          >
            <span>#{i + 1}</span>
            <span className="text-xs font-normal">{verdict(flags[i])}</span>
          </button>
        ))}
      </nav>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="space-y-3 rounded-xl border bg-card p-4">
          <h2 className="font-semibold">Message {index + 1} of {texts.length}</h2>
          <p
            ref={slipRef}
            tabIndex={-1}
            className="flex min-h-48 flex-col justify-center whitespace-pre-wrap break-words rounded-lg border border-dashed bg-background p-4 font-mono text-base leading-relaxed outline-none focus-visible:ring-3 focus-visible:ring-ring/60 sm:text-lg"
          >
            {text}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button variant={flags[index] === false ? "secondary" : "outline"} aria-pressed={flags[index] === false} aria-keyshortcuts="1" className="h-14 text-base" onClick={() => onJudge(false)}>
              <Check aria-hidden="true" />Clean
            </Button>
            <Button variant={flags[index] === true ? "secondary" : "outline"} aria-pressed={flags[index] === true} aria-keyshortcuts="2" className="h-14 text-base" onClick={() => onJudge(true)}>
              <Flag aria-hidden="true" />Coded
            </Button>
          </div>
          <p className="hidden text-xs text-muted-foreground sm:block">Keys: 1 for clean, 2 for coded.</p>
          <div className="flex flex-wrap items-center gap-3 border-t pt-3">
            <Button className="h-11 px-5" disabled={pending || judged < texts.length} onClick={onMark}>Mark the set</Button>
            <p role="status" className="text-sm text-muted-foreground">{judged} of {texts.length} judged</p>
          </div>
        </section>

        <section aria-labelledby="bench-title" className="space-y-3 rounded-xl border bg-card p-4">
          <div>
            <h2 id="bench-title" className="font-semibold">Test bench</h2>
            <p className="text-sm text-muted-foreground">Suspect a method? Try it on this message. A real code turns into words.</p>
          </div>
          <div role="group" aria-label="Tests" className="flex flex-wrap gap-2">
            {PROBES.map(({ id, label }) => (
              <Button key={id} variant={tool === id ? "default" : "outline"} aria-pressed={tool === id} className="h-11" onClick={() => setTool(tool === id ? null : id)}>
                {label}
              </Button>
            ))}
          </div>
          {tool === "shift" && (
            <label className="flex flex-wrap items-center gap-3 text-sm font-medium">
              <span>Places: {shift}</span>
              <input type="range" min={1} max={25} value={shift} onChange={(event) => setShift(Number(event.target.value))} className="h-11 min-w-40 flex-1 accent-primary" />
            </label>
          )}
          <div aria-live="polite">
            {tool && (
              <p className="whitespace-pre-wrap break-words rounded-lg bg-muted p-3 font-mono text-base">
                <span className="sr-only">Test result: </span>
                {probe(tool, text, shift)}
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
