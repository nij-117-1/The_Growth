"use client";

// src/features/notes/components/NoteEditor.tsx
/**
 * Markdown editor (CodeMirror 6). Ctrl/⌘+S saves now. "/" opens the block menu.
 * In Live mode, Markdown markers are hidden on every line except the one being edited,
 * and to-do boxes are clickable. "[[" links to another note.
 */
import { useMemo } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { EditorView, keymap } from "@codemirror/view";
import { useTheme } from "next-themes";
import { slugify } from "../lib/note-meta";
import { notesEditorExtensions, type ImageHandler } from "./editor-extensions";

export interface NoteEditorHandle {
  /** Moves the cursor to the heading with this slug and scrolls it into view. False if not found. */
  scrollToHeading: (slug: string) => boolean;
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

export function NoteEditor({ value, onChange, onSave, live, onImage, onOpenLink, getNotePaths, handleRef }: NoteEditorProps) {
  const { resolvedTheme } = useTheme();

  const extensions = useMemo(
    () => [
      markdown({ base: markdownLanguage }),
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({ "aria-label": "Note editor", "aria-multiline": "true" }),
      keymap.of([
        {
          key: "Mod-s",
          preventDefault: true,
          run: () => {
            onSave();
            return true;
          },
        },
      ]),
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
            scrollToHeading(slug) {
              for (let n = 1; n <= view.state.doc.lines; n += 1) {
                const line = view.state.doc.line(n);
                const match = /^#{1,6}\s+(.+?)\s*#*\s*$/.exec(line.text);
                if (match && slugify(match[1].trim()) === slug) {
                  view.dispatch({
                    selection: { anchor: line.from },
                    effects: EditorView.scrollIntoView(line.from, { y: "start", yMargin: 8 }),
                  });
                  view.focus();
                  return true;
                }
              }
              return false;
            },
          };
        }}
        basicSetup={{ foldGutter: false, highlightActiveLine: true }}
        className="h-full text-sm"
      />
    </div>
  );
}
