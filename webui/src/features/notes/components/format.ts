// src/features/notes/components/format.ts
/** Formatting commands used by the toolbar and by Ctrl/⌘+B and Ctrl/⌘+I. */
import { EditorSelection } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";

export type FormatKind = "heading" | "bold" | "italic" | "list" | "todo" | "link";

const BLOCK_PREFIX = /^(\s*)(#{1,6}\s+|[-*+]\s+\[[ xX]\]\s+|[-*+]\s+|\d+[.)]\s+|>\s+)?/;

/** Adds the prefix to every selected line, or removes it when all of them have it. */
function toggleLines(view: EditorView, prefix: string) {
  const { doc, selection } = view.state;
  const first = doc.lineAt(selection.main.from).number;
  const last = doc.lineAt(selection.main.to).number;
  const lines = Array.from({ length: last - first + 1 }, (_, i) => doc.line(first + i));
  const remove = lines.every((l) => BLOCK_PREFIX.exec(l.text)?.[2] === prefix);
  const changes = lines.map((l) => {
    const match = BLOCK_PREFIX.exec(l.text);
    const from = l.from + (match?.[1]?.length ?? 0);
    return { from, to: from + (match?.[2]?.length ?? 0), insert: remove ? "" : prefix };
  });
  const changeSet = view.state.changes(changes);
  view.dispatch({ changes: changeSet, selection: view.state.selection.map(changeSet, 1), userEvent: "input.format" });
}

function wrap(view: EditorView, before: string, after: string, placeholder: string) {
  const transaction = view.state.changeByRange((range) => {
    const { doc } = view.state;
    const around =
      doc.sliceString(range.from - before.length, range.from) === before &&
      doc.sliceString(range.to, range.to + after.length) === after;
    if (around) {
      return {
        changes: [
          { from: range.from - before.length, to: range.from },
          { from: range.to, to: range.to + after.length },
        ],
        range: EditorSelection.range(range.from - before.length, range.to - before.length),
      };
    }
    const text = doc.sliceString(range.from, range.to) || placeholder;
    return {
      changes: { from: range.from, to: range.to, insert: before + text + after },
      range: EditorSelection.range(range.from + before.length, range.from + before.length + text.length),
    };
  });
  view.dispatch(transaction, { userEvent: "input.format" });
}

export function applyFormat(view: EditorView, kind: FormatKind): void {
  if (kind === "heading") toggleLines(view, "## ");
  else if (kind === "list") toggleLines(view, "- ");
  else if (kind === "todo") toggleLines(view, "- [ ] ");
  else if (kind === "bold") wrap(view, "**", "**", "bold text");
  else if (kind === "italic") wrap(view, "*", "*", "italic text");
  else wrap(view, "[", "](https://)", "link text");
  view.focus();
}

/** Inserts text at the cursor (dictation), adding a space when it would touch a word. */
export function insertAtCursor(view: EditorView, text: string): void {
  const { from, to } = view.state.selection.main;
  const before = view.state.doc.sliceString(Math.max(0, from - 1), from);
  const insert = before && !/\s/.test(before) ? ` ${text}` : text;
  view.dispatch({ changes: { from, to, insert }, selection: { anchor: from + insert.length }, userEvent: "input" });
}
