"use client";

// src/features/notes/components/NoteEditor.tsx
/**
 * Markdown editor (CodeMirror 6). Ctrl/⌘+S saves now, Ctrl/⌘+B and I format. "/" opens the
 * block menu. In Live mode, Markdown markers are hidden on every line except the one being
 * edited, and to-do boxes are clickable. "[[" links to another note.
 * Mount with a new key for each opened note, so undo never crosses notes.
 */
import { useMemo } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { Prec } from "@codemirror/state";
import { EditorView, keymap, placeholder } from "@codemirror/view";
import { useTheme } from "next-themes";
import { notesEditorExtensions, type ImageHandler } from "./editor-extensions";
import { applyFormat, insertAtCursor, type FormatKind } from "./format";

export interface NoteEditorHandle {
  /** Moves the cursor to this 0-based line and scrolls it into view. */
  scrollToLine: (line: number) => void;
  format: (kind: FormatKind) => void;
  insert: (text: string) => void;
  focus: () => void;
}

interface NoteEditorProps {
  handleRef?: React.RefObject<NoteEditorHandle | null>;
  value: string;
  onChange: (value: string) => void;
  onSave: () => void;
  live: boolean;
  onImage: ImageHandler;
  onOpenLink: (target: string) => void;
  getNotePaths: () => string[];
}

/** App colours instead of the editor's own, and 16px text on phones so iOS does not zoom. */
const appTheme = EditorView.theme({
  // !important: the dark theme ships its own background.
  "&": { backgroundColor: "transparent !important", height: "100%" },
  "&.cm-focused": { outline: "none" },
  ".cm-content": { padding: "12px 0 40vh", caretColor: "var(--foreground)", color: "var(--foreground)" },
  ".cm-line": { padding: "0 16px" },
  ".cm-gutters": { backgroundColor: "transparent !important", border: "none" },
  ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "color-mix(in srgb, currentColor 5%, transparent)" },
  "@media (max-width: 767px)": { ".cm-content": { fontSize: "16px" } },
});

/** Live mode reads like a document, not like code. */
const proseFont = EditorView.theme({
  ".cm-scroller": { fontFamily: "var(--font-sans, ui-sans-serif, system-ui, sans-serif)", lineHeight: "1.7", fontSize: "15px" },
  // Drop the code-style colours and underlines; only the live-preview classes style the text.
  ".cm-line span:not([class*='cm-live'])": { color: "inherit !important", textDecoration: "none !important" },
});

export function NoteEditor({ value, onChange, onSave, live, onImage, onOpenLink, getNotePaths, handleRef }: NoteEditorProps) {
  const { resolvedTheme } = useTheme();

  const extensions = useMemo(
    () => [
      markdown({ base: markdownLanguage }),
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({ "aria-label": "Note text", "aria-multiline": "true", spellcheck: "true" }),
      placeholder("Start writing. Type / for headings, lists and more, or [[ to link a note."),
      appTheme,
      ...(live ? [proseFont] : []),
      Prec.high(
        keymap.of([
          { key: "Mod-s", preventDefault: true, run: () => (onSave(), true) },
          { key: "Mod-b", preventDefault: true, run: (view) => (applyFormat(view, "bold"), true) },
          { key: "Mod-i", preventDefault: true, run: (view) => (applyFormat(view, "italic"), true) },
        ]),
      ),
      ...notesEditorExtensions({ live, onImage, onOpenLink, getNotePaths }),
    ],
    [onSave, live, onImage, onOpenLink, getNotePaths],
  );

  return (
    <div className="h-full min-h-0 overflow-hidden">
      <CodeMirror
        value={value}
        height="100%"
        theme={resolvedTheme === "dark" ? "dark" : "light"}
        extensions={extensions}
        onChange={onChange}
        onCreateEditor={(view) => {
          if (!handleRef) return;
          handleRef.current = {
            scrollToLine(index) {
              const line = view.state.doc.line(Math.min(index + 1, view.state.doc.lines));
              view.dispatch({
                selection: { anchor: line.from },
                effects: EditorView.scrollIntoView(line.from, { y: "start", yMargin: 8 }),
              });
              view.focus();
            },
            format: (kind) => applyFormat(view, kind),
            insert: (text) => insertAtCursor(view, text),
            focus: () => view.focus(),
          };
        }}
        basicSetup={{ foldGutter: false, lineNumbers: !live, highlightActiveLineGutter: !live, highlightActiveLine: true }}
        className="h-full text-sm"
      />
    </div>
  );
}
