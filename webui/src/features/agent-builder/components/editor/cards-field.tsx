/**
 * The agent form's card definitions: one tool definition (JSON) per card, checked as
 * you type. Cards can be typed, pasted as a list, attached as files, or written by AI.
 * The instructions get a matching "Card guide" section.
 */
"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Loader2, Paperclip, Plus, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { writeCardsAction } from "../../actions/card-writer-actions";
import { CARD_GUIDE_HEADING, EXAMPLE_CARD, MAX_CARD_TOOLS, parseCardDefinition, splitCardSource, withCardGuide, type CardDefinition } from "../../lib/custom-cards";

const MAX_FILE_BYTES = 100_000;

const validCards = (texts: readonly string[]) => texts.map(parseCardDefinition).filter((card): card is CardDefinition => typeof card !== "string");

interface CardsFieldProps {
  value: string[];
  onChange: (value: string[]) => void;
  /** Left out where the card guide is added for the agent, not written into its instructions. */
  instructions?: string;
  onInstructionsChange?: (value: string) => void;
  /** Writing schemas with AI is for administrators. */
  canGenerate?: boolean;
}

export function CardsField({ value, onChange, instructions, onInstructionsChange, canGenerate = true }: CardsFieldProps) {
  const [request, setRequest] = useState("");
  const [error, setError] = useState("");
  const [writing, startWriting] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);
  // Files and the AI answer later, so they add to what the form holds by then.
  const latest = useRef({ value, instructions });
  useEffect(() => {
    latest.current = { value, instructions };
  });
  const guideStale = instructions !== undefined && validCards(value).length > 0 && withCardGuide(instructions, validCards(value)) !== instructions.trim();

  function updateGuide(texts: readonly string[]) {
    if (latest.current.instructions !== undefined) onInstructionsChange?.(withCardGuide(latest.current.instructions, validCards(texts)));
  }

  /** Adds cards and brings the instructions in line. The untouched example makes way. */
  function add(texts: string[]) {
    const kept = latest.current.value.filter((text) => text.trim() && text !== EXAMPLE_CARD);
    const next = [...kept, ...texts].slice(0, MAX_CARD_TOOLS);
    if (kept.length + texts.length > MAX_CARD_TOOLS) setError(`Only ${MAX_CARD_TOOLS} cards fit. The rest were left out.`);
    latest.current = { ...latest.current, value: next };
    onChange(next);
    updateGuide(next);
    toast.success("Cards added. Check them, then save.");
  }

  async function attach(files: File[]) {
    setError("");
    const texts: string[] = [];
    const problems: string[] = [];
    for (const file of files) {
      const result = file.size > MAX_FILE_BYTES ? "The file is too large." : splitCardSource(await file.text(), file.name.replace(/\.[^.]*$/, ""));
      if (typeof result === "string") problems.push(`${file.name}: ${result}`);
      else texts.push(...result);
    }
    if (texts.length) add(texts);
    if (problems.length) setError(problems.join(" "));
  }

  function generate() {
    setError("");
    startWriting(async () => {
      try {
        const result = await writeCardsAction({ request, existing: validCards(latest.current.value).map((card) => card.name) });
        if (!result.ok) return setError(result.error);
        add(result.definitions);
        setRequest("");
      } catch {
        setError("Could not write the cards. Try again.");
      }
    });
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Each card is a tool: <code>name</code>, a <code>description</code> saying when to show it, and <code>parameters</code> (JSON Schema).
        The values the agent fills in are shown as a card beside the chat.
      </p>
      {canGenerate && (
      <div className="space-y-2 rounded-md border bg-muted/30 p-3">
        <label htmlFor="agent-card-request" className="block text-sm font-medium">
          Not sure how to write a schema? Describe it
        </label>
        <Textarea
          id="agent-card-request"
          value={request}
          onChange={(event) => setRequest(event.target.value)}
          maxLength={4000}
          placeholder="For example: a card for each job candidate with a score and strengths, and one card listing interview questions. You can also paste example data."
          className="min-h-20 bg-background text-base md:text-sm"
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" className="h-11 md:h-8" disabled={writing || !request.trim() || value.length >= MAX_CARD_TOOLS && !value.includes(EXAMPLE_CARD)} onClick={generate}>
            {writing ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
            {writing ? "Writing schemas..." : "Generate with AI"}
          </Button>
          <Button type="button" variant="outline" className="h-11 md:h-8" onClick={() => fileInput.current?.click()}>
            <Paperclip aria-hidden="true" />
            Attach schema files
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept=".json,application/json"
            multiple
            hidden
            onChange={(event) => {
              const files = [...(event.target.files ?? [])];
              event.target.value = "";
              void attach(files);
            }}
          />
        </div>
        <p className="text-xs text-muted-foreground">Your description is sent to your AI model. Check what it writes before saving.</p>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </div>
      )}
      {value.map((text, index) => {
        const parsed = parseCardDefinition(text);
        const id = `agent-card-${index}`;
        // A pasted list of definitions, to be split into one box each.
        const list = typeof parsed === "string" ? splitCardSource(text) : [];
        const splittable = Array.isArray(list) && list.length > 1;
        return (
          <div key={index} className="space-y-1.5 rounded-md border p-3">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={id} className="min-w-0 break-all text-sm font-medium">
                {typeof parsed === "string" ? `Card ${index + 1}` : parsed.name}
              </label>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-11 md:size-8"
                aria-label={`Remove card ${index + 1}`}
                onClick={() => {
                  if (text.trim() && !window.confirm(`Remove ${typeof parsed === "string" ? `card ${index + 1}` : `the card "${parsed.name}"`}?`)) return;
                  const next = value.filter((_, i) => i !== index);
                  onChange(next);
                  if (instructions?.includes(CARD_GUIDE_HEADING)) updateGuide(next);
                }}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </div>
            <Textarea
              id={id}
              value={text}
              onChange={(event) => onChange(value.map((item, i) => (i === index ? event.target.value : item)))}
              spellCheck={false}
              aria-invalid={typeof parsed === "string"}
              aria-describedby={`${id}-status`}
              className="max-h-80 min-h-40 font-mono text-base md:text-xs"
            />
            <p id={`${id}-status`} className={typeof parsed === "string" ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
              {splittable ? `This is a list of ${list.length} schemas.` : typeof parsed === "string" ? parsed : "Definition is valid."}
            </p>
            {splittable && (
              <Button
                type="button"
                variant="outline"
                className="h-11 md:h-8"
                onClick={() => {
                  const next = value.flatMap((item, i) => (i === index ? list : [item])).slice(0, MAX_CARD_TOOLS);
                  onChange(next);
                  updateGuide(next);
                }}
              >
                Split into separate cards
              </Button>
            )}
          </div>
        );
      })}
      {value.length < MAX_CARD_TOOLS && (
        <Button type="button" variant="outline" className="h-11 md:h-8" onClick={() => onChange([...value, value.length ? "" : EXAMPLE_CARD])}>
          <Plus aria-hidden="true" />
          {value.length ? "Add another card" : "Add a card (starts with an example)"}
        </Button>
      )}
      {guideStale && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>The instructions don&apos;t match these cards yet.</span>
          <Button type="button" variant="outline" className="h-11 md:h-8" onClick={() => updateGuide(value)}>
            Update instructions
          </Button>
        </div>
      )}
    </div>
  );
}
