/**
 * The panel beside the chat: everything the conversation has made. "All" lists the canvas, cards
 * and diagrams newest first, and each also has its own tab. Only open rows are drawn.
 */
"use client";

import { useEffect, type ReactNode } from "react";
import { ChevronDown, ChevronRight, Copy, FileText, LayoutGrid, Workflow, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MermaidPreview } from "@/features/utilities/diagram/components/results/MermaidPreview";
import { cn } from "@/lib/utils";
import { cardToMarkdown } from "../../lib/cards";
import { diagramToMarkdown } from "../../lib/diagram";
import { itemName, quizKey, type QuizAnswers, type WorkspaceItem } from "../../lib/workspace";
import { CARD_ICONS } from "./cards/card-icons";
import { CardValue } from "./cards/card-value";
import { ChatCard } from "./cards/chat-card";

export type WorkspaceTab = "all" | "canvas" | "cards" | "diagrams";

interface WorkspacePanelProps {
  /** Oldest first. */
  items: WorkspaceItem[];
  /** The canvas, when it is on for this chat. */
  canvas: ReactNode;
  /** The agent has written in the canvas. */
  canvasUsed: boolean;
  tab: WorkspaceTab;
  onTab: (tab: WorkspaceTab) => void;
  isOpen: (id: string) => boolean;
  onToggle: (id: string) => void;
  /** The row to bring into view. `at` changes for each request. */
  focus: { id: string; at: number } | null;
  quizAnswers: QuizAnswers;
  onQuizAnswer: (key: string, question: number, choice: number) => void;
  onSend?: (message: string) => void;
  onClose: () => void;
}

const rowId = (id: string) => `workspace-${id}`;

const copy = (text: string) =>
  navigator.clipboard
    .writeText(text)
    .then(() => toast.success("Copied"))
    .catch(() => toast.error("Could not copy to the clipboard"));

/** What the copy button gives. A quiz has none, as it would show the answers. */
function copyText(item: WorkspaceItem): string | null {
  if (item.kind === "diagram") return diagramToMarkdown(item.diagram);
  if (item.kind === "custom") return JSON.stringify({ title: item.card.title, ...item.card.data }, null, 2);
  return item.card.name === "show_quiz" ? null : cardToMarkdown(item.card);
}

export function WorkspacePanel({ items, canvas, canvasUsed, tab, onTab, isOpen, onToggle, focus, quizAnswers, onQuizAnswer, onSend, onClose }: WorkspacePanelProps) {
  const diagrams = items.filter((item) => item.kind === "diagram");
  const cards = items.filter((item) => item.kind !== "diagram");
  const tabs: { id: WorkspaceTab; label: string }[] = [
    { id: "all", label: "All" },
    ...(canvas ? [{ id: "canvas" as const, label: "Canvas" }] : []),
    ...(cards.length ? [{ id: "cards" as const, label: `Cards ${cards.length}` }] : []),
    ...(diagrams.length ? [{ id: "diagrams" as const, label: `Diagrams ${diagrams.length}` }] : []),
  ];
  const active = tabs.some((item) => item.id === tab) ? tab : "all";
  const rows = [...(active === "cards" ? cards : active === "diagrams" ? diagrams : items)].reverse();

  useEffect(() => {
    if (focus) document.getElementById(rowId(focus.id))?.scrollIntoView({ block: "nearest" });
  }, [focus]);

  function body(item: WorkspaceItem) {
    if (item.kind === "custom") return <CardValue value={item.card.data} />;
    if (item.kind === "card") {
      const key = item.card.name === "show_quiz" ? quizKey(item.id, item.card.data.questions) : "";
      return <ChatCard card={item.card} answers={quizAnswers[key]} onAnswer={(question, choice) => onQuizAnswer(key, question, choice)} onSend={onSend} />;
    }
    const { diagram } = item;
    return (
      <div className="space-y-2">
        <MermaidPreview
          code={diagram.code}
          compact
          title={diagram.title}
          busy={false}
          onFix={onSend && ((error) => onSend(`The diagram "${diagram.title}" could not be drawn: ${error.slice(0, 500)}\nDraw it again with valid Mermaid.`))}
        />
        {diagram.note && <p className="text-sm text-muted-foreground">{diagram.note}</p>}
      </div>
    );
  }

  /** How far a quiz has got, shown on its row. */
  function progress(item: WorkspaceItem) {
    if (item.kind !== "card" || item.card.name !== "show_quiz") return null;
    const { questions } = item.card.data;
    const done = Object.keys(quizAnswers[quizKey(item.id, questions)] ?? {}).length;
    return done ? `${done} of ${questions.length} done` : null;
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="flex shrink-0 items-center gap-2 border-b px-2 py-1">
        <div role="group" aria-label="Show" className="flex min-w-0 flex-1 gap-1 overflow-x-auto">
          {tabs.map((item) => (
            <Button key={item.id} type="button" variant={active === item.id ? "secondary" : "ghost"} aria-pressed={active === item.id} className="h-11 shrink-0 md:h-8" onClick={() => onTab(item.id)}>
              {item.label}
            </Button>
          ))}
        </div>
        <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 md:size-8" aria-label="Close workspace" onClick={onClose}>
          <X aria-hidden="true" />
        </Button>
      </div>
      <p className="shrink-0 px-3 pt-1.5 text-xs text-muted-foreground">AI-generated content may be wrong. Check it before you use it.</p>

      {active === "canvas" ? (
        <div className="min-h-0 flex-1">{canvas}</div>
      ) : (
        <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
          {active === "all" && canvas && (
            <li>
              <button type="button" onClick={() => onTab("canvas")} className="flex min-h-11 w-full items-center gap-2 rounded-xl border bg-card px-3 py-2 text-left hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <FileText className="size-4 shrink-0 text-primary" aria-hidden="true" />
                <span className="min-w-0 flex-1 text-sm font-semibold">Canvas</span>
                <span className="text-xs text-muted-foreground">{canvasUsed ? "Written by the agent" : "Write here or ask the agent"}</span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </button>
            </li>
          )}
          {!rows.length && !(active === "all" && canvas) && <li className="text-sm text-muted-foreground">Nothing here yet. Ask the agent for a quiz, a table or a diagram.</li>}
          {rows.map((item) => {
            const { label, title } = itemName(item);
            const Icon = item.kind === "diagram" ? Workflow : item.kind === "card" ? CARD_ICONS[item.card.name] : LayoutGrid;
            const open = isOpen(item.id);
            const text = copyText(item);
            return (
              <li key={item.id} id={rowId(item.id)} className="scroll-mt-3 overflow-hidden rounded-xl border bg-card text-sm">
                <div className={cn("flex items-center pr-1.5", open && "border-b bg-muted/40")}>
                  <button type="button" aria-expanded={open} onClick={() => onToggle(item.id)} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
                    <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none", !open && "-rotate-90")} aria-hidden="true" />
                    <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    <span className="min-w-0 flex-1 font-semibold [overflow-wrap:anywhere]">{title}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">{progress(item) ?? label}</span>
                  </button>
                  {text && (
                    <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 md:size-8" aria-label={`Copy ${title}`} onClick={() => copy(text)}>
                      <Copy aria-hidden="true" />
                    </Button>
                  )}
                </div>
                {open && <div className="p-3">{body(item)}</div>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
