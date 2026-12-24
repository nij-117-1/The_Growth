// src/features/notes/components/live-preview.ts
/**
 * Live Preview for the notes editor (CodeMirror 6), in the style of Obsidian and Notion.
 * While the cursor is not on a line, its Markdown markers are hidden and the line is
 * drawn as it will read: headings, lists with bullets, clickable to-do boxes, quotes,
 * callouts, code blocks, rules, [[wikilinks]], strikethrough and inline code.
 * The cursor line always shows the raw Markdown so it can be edited.
 *
 * Line-level only: tables, images and math stay as text here. Use Reading or Split to see them.
 */
import { syntaxTree } from "@codemirror/language";
import type { Range } from "@codemirror/state";
import {
  Decoration,
  EditorView,
  ViewPlugin,
  WidgetType,
  type DecorationSet,
  type ViewUpdate,
} from "@codemirror/view";
import { matchTaskLine } from "../lib/note-tasks";

/* ---------- Widgets ---------- */

/** A real checkbox that edits the "[ ]" text when clicked. */
class CheckboxWidget extends WidgetType {
  constructor(readonly checked: boolean) {
    super();
  }

  eq(other: CheckboxWidget) {
    return other.checked === this.checked;
  }

  toDOM(view: EditorView) {
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = this.checked;
    input.className = "cm-live-checkbox";
    input.setAttribute("aria-label", this.checked ? "Done. Mark as not done" : "Not done. Mark as done");
    // Keep the editor cursor where it is; the click toggles the text instead.
    input.addEventListener("mousedown", (event) => event.preventDefault());
    input.addEventListener("click", (event) => {
      event.preventDefault();
      const from = view.posAtDOM(input);
      const marker = view.state.sliceDoc(from, from + 3);
      if (!/^\[[ xX]\]$/.test(marker)) return;
      view.dispatch({
        changes: { from: from + 1, to: from + 2, insert: this.checked ? " " : "x" },
        userEvent: "input.toggle",
      });
    });
    return input;
  }

  ignoreEvent() {
    return true;
  }
}

class BulletWidget extends WidgetType {
  eq() {
    return true;
  }

  toDOM() {
    const span = document.createElement("span");
    span.className = "cm-live-bullet";
    span.textContent = "•";
    span.setAttribute("aria-hidden", "true");
    return span;
  }
}

const hide = Decoration.replace({});
const BULLET = Decoration.replace({ widget: new BulletWidget() });
const CHECKED_BOX = Decoration.replace({ widget: new CheckboxWidget(true) });
const OPEN_BOX = Decoration.replace({ widget: new CheckboxWidget(false) });

/* ---------- Decorations ---------- */

const HIDDEN_MARKS = new Set(["HeaderMark", "EmphasisMark", "LinkMark", "URL", "CodeMark", "StrikethroughMark"]);
const WIKILINK = /\[\[([^\]\n]+?)\]\]/g;

export function wikilinkTarget(inner: string): string {
  return inner.split("|")[0].split("#")[0].trim();
}

function buildLiveDecorations(view: EditorView): DecorationSet {
  const { state } = view;
  const doc = state.doc;
  const active = new Set<number>();
  for (const range of state.selection.ranges) {
    const first = doc.lineAt(range.from).number;
    const last = doc.lineAt(range.to).number;
    for (let n = first; n <= last; n += 1) active.add(n);
  }

  const ranges: Range<Decoration>[] = [];
  const codeLines = new Set<number>();

  /** Adds a line class to every line of a node, limited to the visible window. */
  const lineClass = (from: number, to: number, windowFrom: number, windowTo: number, cls: (n: number, first: number, last: number) => string) => {
    const lo = Math.max(from, windowFrom);
    const hi = Math.min(to, windowTo);
    const firstLine = doc.lineAt(from).number;
    const lastLine = doc.lineAt(Math.max(from, to - 1)).number;
    for (let pos = lo; pos <= hi; ) {
      const line = doc.lineAt(pos);
      ranges.push(Decoration.line({ class: cls(line.number, firstLine, lastLine) }).range(line.from));
      pos = line.to + 1;
    }
  };

  for (const { from, to } of view.visibleRanges) {
    syntaxTree(state).iterate({
      from,
      to,
      enter(node) {
        const name = node.name;
        const line = doc.lineAt(node.from);
        const isActive = active.has(line.number);

        const heading = /^ATXHeading([1-6])$/.exec(name);
        if (heading) {
          ranges.push(Decoration.line({ class: `cm-live-h${heading[1]}` }).range(line.from));
          return;
        }

        switch (name) {
          case "StrongEmphasis":
            ranges.push(Decoration.mark({ class: "cm-live-strong" }).range(node.from, node.to));
            return;
          case "Emphasis":
            ranges.push(Decoration.mark({ class: "cm-live-em" }).range(node.from, node.to));
            return;
          case "Strikethrough":
            ranges.push(Decoration.mark({ class: "cm-live-strike" }).range(node.from, node.to));
            return;
          case "InlineCode":
            ranges.push(Decoration.mark({ class: "cm-live-icode" }).range(node.from, node.to));
            return;
          case "Link":
            ranges.push(Decoration.mark({ class: "cm-live-link" }).range(node.from, node.to));
            return;
          case "Blockquote": {
            const callout = /^\s*>\s*\[!\w+\]/.test(doc.lineAt(node.from).text);
            lineClass(node.from, node.to, from, to, () => (callout ? "cm-live-callout" : "cm-live-quote"));
            return;
          }
          case "FencedCode":
          case "CodeBlock":
            lineClass(node.from, node.to, from, to, (n, first, last) => {
              codeLines.add(n);
              const edge = name === "FencedCode" && (n === first || n === last) ? " cm-live-fence" : "";
              return `cm-live-code${edge}`;
            });
            return;
          case "HorizontalRule":
            ranges.push(Decoration.line({ class: "cm-live-hr" }).range(line.from));
            if (!isActive && node.to > node.from) ranges.push(hide.range(node.from, node.to));
            return;
          case "QuoteMark": {
            if (isActive) return;
            let end = node.to;
            if (state.sliceDoc(end, end + 1) === " ") end += 1;
            ranges.push(hide.range(node.from, end));
            return;
          }
          case "ListMark": {
            if (isActive) return;
            const parentList = node.node.parent?.parent?.name;
            if (matchTaskLine(line.text)) {
              // The box replaces the marker, so hide "- " entirely.
              let end = node.to;
              if (state.sliceDoc(end, end + 1) === " ") end += 1;
              ranges.push(hide.range(node.from, end));
            } else if (parentList === "BulletList") {
              ranges.push(BULLET.range(node.from, node.to));
            }
            return;
          }
          case "TaskMarker": {
            const checked = /[xX]/.test(state.sliceDoc(node.from, node.to));
            ranges.push((checked ? CHECKED_BOX : OPEN_BOX).range(node.from, node.to));
            if (checked) ranges.push(Decoration.line({ class: "cm-live-done" }).range(line.from));
            return;
          }
          default:
            break;
        }

        if (!isActive && HIDDEN_MARKS.has(name)) {
          const parent = node.node.parent?.name;
          // Fences stay visible so a block still reads as code; image markup is shown as text.
          if (name === "CodeMark" && parent !== "InlineCode") return;
          if ((name === "LinkMark" || name === "URL") && parent === "Image") return;
          let end = node.to;
          if (name === "HeaderMark" && state.sliceDoc(end, end + 1) === " ") end += 1;
          if (end > node.from) ranges.push(hide.range(node.from, end));
        }
      },
    });

    // Line-text patterns the Markdown parser does not know: [[wikilinks]] and task keys.
    for (let pos = from; pos <= to; ) {
      const line = doc.lineAt(pos);
      pos = line.to + 1;
      if (codeLines.has(line.number)) continue;
      const isActive = active.has(line.number);

      if (line.text.includes("[[")) {
        for (const match of line.text.matchAll(WIKILINK)) {
          const start = line.from + (match.index ?? 0);
          // [[...]] inside inline code is code, not a link.
          if (syntaxTree(state).resolveInner(start, 1).name.includes("Code")) continue;
          const end = start + match[0].length;
          const inner = match[1];
          const pipe = inner.indexOf("|");
          const labelFrom = start + 2 + (pipe >= 0 ? pipe + 1 : 0);
          ranges.push(Decoration.mark({ class: "cm-live-wikilink" }).range(labelFrom, end - 2));
          if (!isActive) {
            ranges.push(hide.range(start, labelFrom));
            ranges.push(hide.range(end - 2, end));
          }
        }
      }

      const task = line.text.includes("^t-") ? matchTaskLine(line.text) : null;
      if (task?.key) {
        const keyAt = line.text.lastIndexOf(`^t-${task.key}`);
        const from0 = line.from + Math.max(keyAt - (/\s/.test(line.text[keyAt - 1] ?? "") ? 1 : 0), 0);
        if (isActive) ranges.push(Decoration.mark({ class: "cm-live-taskkey" }).range(line.from + keyAt, line.to));
        else if (line.to > from0) ranges.push(hide.range(from0, line.to));
      }
    }
  }

  return Decoration.set(ranges, true);
}

export const livePreviewPlugin = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;
    constructor(view: EditorView) {
      this.decorations = buildLiveDecorations(view);
    }
    update(update: ViewUpdate) {
      if (update.docChanged || update.viewportChanged || update.selectionSet) {
        this.decorations = buildLiveDecorations(update.view);
      }
    }
  },
  { decorations: (plugin) => plugin.decorations },
);

/** Colours come from currentColor and theme tokens, so light and dark mode both work. */
export const livePreviewTheme = EditorView.baseTheme({
  ".cm-live-h1": { fontSize: "1.6em", fontWeight: "700", lineHeight: "1.4" },
  ".cm-live-h2": { fontSize: "1.35em", fontWeight: "700", lineHeight: "1.4" },
  ".cm-live-h3": { fontSize: "1.15em", fontWeight: "600" },
  ".cm-live-h4, .cm-live-h5, .cm-live-h6": { fontWeight: "600" },
  ".cm-live-strong": { fontWeight: "700" },
  ".cm-live-em": { fontStyle: "italic" },
  ".cm-live-strike": { textDecoration: "line-through", opacity: "0.7" },
  ".cm-live-link": { textDecoration: "underline", textUnderlineOffset: "2px" },
  ".cm-live-wikilink": {
    color: "var(--primary, currentColor)",
    textDecoration: "underline",
    textUnderlineOffset: "2px",
    cursor: "pointer",
  },
  ".cm-live-icode": {
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
    fontSize: "0.9em",
    backgroundColor: "color-mix(in srgb, currentColor 12%, transparent)",
    borderRadius: "3px",
    padding: "0 2px",
  },
  ".cm-live-quote": {
    borderLeft: "3px solid color-mix(in srgb, currentColor 35%, transparent)",
    paddingLeft: "0.75em !important",
    opacity: "0.85",
  },
  ".cm-live-callout": {
    borderLeft: "3px solid var(--primary, currentColor)",
    paddingLeft: "0.75em !important",
    backgroundColor: "color-mix(in srgb, currentColor 7%, transparent)",
  },
  ".cm-live-code": {
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
    fontSize: "0.9em",
    backgroundColor: "color-mix(in srgb, currentColor 8%, transparent)",
  },
  ".cm-live-fence": { opacity: "0.55" },
  ".cm-live-hr": { borderBottom: "1px solid color-mix(in srgb, currentColor 30%, transparent)" },
  ".cm-live-bullet": { display: "inline-block", width: "1.2em", textAlign: "center", opacity: "0.75" },
  ".cm-live-checkbox": {
    width: "1.05em",
    height: "1.05em",
    margin: "0 0.45em 0 0",
    verticalAlign: "-0.15em",
    cursor: "pointer",
  },
  ".cm-live-done": { textDecoration: "line-through", opacity: "0.6" },
  ".cm-live-taskkey": { opacity: "0.45", fontSize: "0.85em" },
});
