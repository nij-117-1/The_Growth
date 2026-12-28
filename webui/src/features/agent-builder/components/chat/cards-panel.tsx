/**
 * The custom cards of one conversation, newest first. A card is drawn from the shape
 * of its data, so any schema works. All text is shown as plain text.
 */
"use client";

import { Copy, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { Card } from "../../lib/cards";
import { humanize, type CustomCard } from "../../lib/custom-cards";
import { ChatCard } from "./cards/chat-card";

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isScalar = (value: unknown) => value === null || typeof value !== "object";
const scalar = (value: unknown) => (typeof value === "boolean" ? (value ? "Yes" : "No") : value === null || value === "" ? "-" : String(value));

function Value({ value, depth = 0 }: { value: unknown; depth?: number }) {
  if (isScalar(value)) return <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{scalar(value)}</span>;
  if (depth > 4) return <code className="text-xs [overflow-wrap:anywhere]">{JSON.stringify(value)}</code>;
  if (Array.isArray(value)) {
    if (!value.length) return <span className="text-muted-foreground">None</span>;
    // Flat records with the same few fields read best as a table.
    if (value.every((row) => isObject(row) && Object.values(row).every(isScalar))) {
      const rows = value as Record<string, unknown>[];
      const columns = [...new Set(rows.flatMap(Object.keys))];
      if (columns.length <= 6) {
        return (
          <div className="overflow-x-auto rounded-md border" tabIndex={0}>
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/60">
                <tr>{columns.map((column) => <th key={column} scope="col" className="px-2 py-1.5 font-medium">{humanize(column)}</th>)}</tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i} className="border-t align-top">
                    {columns.map((column) => <td key={column} className="px-2 py-1.5">{scalar(row[column] ?? null)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
    }
    return (
      <ul className={value.every(isScalar) ? "list-disc space-y-1 pl-5" : "space-y-2"}>
        {value.map((item, i) => (
          <li key={i} className={isScalar(item) ? undefined : "rounded-md border p-2"}>
            <Value value={item} depth={depth + 1} />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <dl className="space-y-2">
      {Object.entries(value as Record<string, unknown>).map(([key, item]) => (
        <div key={key}>
          <dt className="text-xs font-medium text-muted-foreground">{humanize(key)}</dt>
          <dd className="mt-0.5">
            <Value value={item} depth={depth + 1} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function copy(card: CustomCard) {
  navigator.clipboard
    .writeText(JSON.stringify({ title: card.title, ...card.data }, null, 2))
    .then(() => toast.success("Card data copied"))
    .catch(() => toast.error("Could not copy to the clipboard"));
}

export function CardsPanel({
  cards,
  displayCards = [],
  onSend,
  onClose,
}: {
  cards: CustomCard[];
  /** Built-in cards (quiz, table, steps, posts, ideas), newest first. */
  displayCards?: { id: string; card: Card }[];
  /** Lets a quiz send the learner's score back to the chat. */
  onSend?: (message: string) => void;
  onClose: () => void;
}) {
  const empty = cards.length === 0 && displayCards.length === 0;
  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="flex shrink-0 items-center gap-2 border-b px-3 py-1.5">
        <h2 className="text-sm font-semibold">Cards</h2>
        <span className="text-xs text-muted-foreground">AI-generated, so check them</span>
        <Button type="button" variant="ghost" size="icon" className="ml-auto size-11 md:size-8" aria-label="Close cards" onClick={onClose}>
          <X aria-hidden="true" />
        </Button>
      </div>
      <ul className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        {empty && <li className="text-sm text-muted-foreground">No cards yet. They appear here as the agent creates them.</li>}
        {[...displayCards].reverse().map(({ id, card }) => (
          <li key={id} id={`card-${id}`}>
            <ChatCard card={card} onSend={onSend} />
          </li>
        ))}
        {[...cards].reverse().map((card) => (
          <li key={card.id} id={`card-${card.id}`} className="rounded-xl border bg-card p-3 text-sm">
            <div className="mb-2 flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">{card.kind}</p>
                <h3 className="font-semibold [overflow-wrap:anywhere]">{card.title}</h3>
              </div>
              <Button type="button" variant="ghost" size="icon" className="size-11 md:size-8" aria-label={`Copy data of ${card.title}`} onClick={() => copy(card)}>
                <Copy aria-hidden="true" />
              </Button>
            </div>
            <Value value={card.data} />
          </li>
        ))}
      </ul>
    </div>
  );
}
