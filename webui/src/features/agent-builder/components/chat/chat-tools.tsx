/**
 * The conversation's two controls in the top bar: a Tools menu (memory, and switching the canvas
 * and diagrams, which also takes those tools away from the agent) and the Workspace button.
 */
"use client";

import { Brain, ChevronDown, FileText, PanelRight, SlidersHorizontal, Workflow } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

interface ChatToolsProps {
  /** Omitted for agents without memory. */
  onOpenMemory?: () => void;
  /** Null when this agent has no canvas. */
  canvas: boolean | null;
  onToggleCanvas: (on: boolean) => void;
  /** Null when this agent has no diagrams. */
  diagrams: boolean | null;
  onToggleDiagrams: (on: boolean) => void;
  /** While a reply runs, its tools cannot change. */
  disabled: boolean;
  count: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ChatTools({ onOpenMemory, canvas, onToggleCanvas, diagrams, onToggleDiagrams, disabled, count, open, onOpenChange }: ChatToolsProps) {
  const switches = canvas !== null || diagrams !== null;
  return (
    <>
      {(switches || onOpenMemory) && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" className={`h-9 gap-1.5 max-md:size-11 max-md:px-0 ${switches ? "" : "max-md:hidden"}`} aria-label="Tools">
              <SlidersHorizontal aria-hidden="true" />
              <span className="max-md:sr-only">Tools</span>
              <ChevronDown className="text-muted-foreground max-md:hidden" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            {onOpenMemory && (
              // On phones Memory is in the "More actions" sheet.
              <DropdownMenuItem onSelect={onOpenMemory} className="min-h-9 max-md:hidden">
                <Brain /> Memory
              </DropdownMenuItem>
            )}
            {switches && (
              <>
                {onOpenMemory && <DropdownMenuSeparator className="max-md:hidden" />}
                <DropdownMenuLabel>The agent can use, in this chat</DropdownMenuLabel>
              </>
            )}
            {canvas !== null && (
              <DropdownMenuCheckboxItem checked={canvas} disabled={disabled} onCheckedChange={onToggleCanvas} onSelect={(event) => event.preventDefault()} className="min-h-9 max-md:min-h-11">
                <FileText /> Canvas
              </DropdownMenuCheckboxItem>
            )}
            {diagrams !== null && (
              <DropdownMenuCheckboxItem checked={diagrams} disabled={disabled} onCheckedChange={onToggleDiagrams} onSelect={(event) => event.preventDefault()} className="min-h-9 max-md:min-h-11">
                <Workflow /> Diagrams
              </DropdownMenuCheckboxItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {(switches || count > 0) && (
        <Button type="button" variant={open ? "secondary" : "ghost"} className="h-9 gap-1.5 max-md:size-11 max-md:px-0" aria-expanded={open} aria-label={count ? `Workspace (${count})` : "Workspace"} onClick={() => onOpenChange(!open)}>
          <PanelRight aria-hidden="true" />
          <span className="max-md:sr-only">Workspace{count > 0 && ` (${count})`}</span>
        </Button>
      )}
    </>
  );
}
