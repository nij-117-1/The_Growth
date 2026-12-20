// src/features/notes/components/task-keys.ts
/**
 * Gives to-do lines that the user types a stable key ("^t-ab12cd") once the cursor
 * has left the line, so the Tasks app can follow the line when its text changes.
 *
 * Only lines changed by the user are keyed. Loading a note, or a reload from disk,
 * never touches existing checkboxes, so an old note does not flood Tasks.
 * A key copied onto a second line is replaced on the copy.
 */
import { Transaction, type ChangeSet } from "@codemirror/state";
import { EditorView, ViewPlugin, type ViewUpdate } from "@codemirror/view";
import { matchTaskLine, newTaskKey, withTaskKey } from "../lib/note-tasks";

const IDLE_MS = 500;

function isUserEdit(tr: Transaction): boolean {
  return tr.docChanged && (tr.isUserEvent("input") || tr.isUserEvent("delete"));
}

export const taskKeyAssigner = ViewPlugin.fromClass(
  class {
    /** Document positions inside lines the user changed and that may need a key. */
    pending: number[] = [];
    timer: ReturnType<typeof setTimeout> | null = null;

    constructor(readonly view: EditorView) {}

    update(update: ViewUpdate) {
      for (const tr of update.transactions) {
        const changes: ChangeSet = tr.changes;
        this.pending = this.pending.map((pos) => changes.mapPos(pos));
        if (isUserEdit(tr)) {
          changes.iterChangedRanges((_fromA, _toA, _fromB, toB) => {
            this.pending.push(toB);
          });
        }
      }
      if (this.pending.length > 0 && (update.docChanged || update.selectionSet)) this.schedule();
    }

    schedule() {
      if (this.timer) clearTimeout(this.timer);
      this.timer = setTimeout(() => {
        this.timer = null;
        this.run();
      }, IDLE_MS);
    }

    run() {
      const { state } = this.view;
      const doc = state.doc;
      const cursorLine = doc.lineAt(state.selection.main.head).number;

      const touched = new Set<number>();
      for (const pos of this.pending) touched.add(doc.lineAt(Math.min(Math.max(pos, 0), doc.length)).number);

      // Keys already used, and the lines holding a repeat of a key.
      const taken = new Set<string>();
      const repeats = new Set<number>();
      for (let n = 1; n <= doc.lines; n += 1) {
        const match = doc.line(n).text.includes("[") ? matchTaskLine(doc.line(n).text) : null;
        if (!match?.key) continue;
        if (taken.has(match.key)) repeats.add(n);
        else taken.add(match.key);
      }

      const changes: { from: number; to: number; insert: string }[] = [];
      const keep: number[] = [];
      for (const n of touched) {
        const line = doc.line(n);
        const match = matchTaskLine(line.text);
        if (!match) continue;
        const needsKey = !match.key || repeats.has(n);
        if (!needsKey) continue;
        if (n === cursorLine) {
          keep.push(line.from);
          continue;
        }
        const key = newTaskKey(taken);
        taken.add(key);
        changes.push({ from: line.from, to: line.to, insert: withTaskKey(line.text, key) });
      }

      this.pending = keep;
      if (changes.length > 0) {
        this.view.dispatch({ changes, annotations: Transaction.addToHistory.of(false) });
      }
    }

    destroy() {
      if (this.timer) clearTimeout(this.timer);
    }
  },
);
