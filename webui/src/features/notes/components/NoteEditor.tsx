"use client";

// src/features/notes/components/NoteEditor.tsx
/**
 * Markdown editor (CodeMirror 6). Ctrl/⌘+S saves now. "/" opens the block menu.
 * In Live mode, Markdown markers are hidden on every line except the one being edited.
 */
import { useMemo } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { EditorView, keymap } from "@codemirror/view";
import { useTheme } from "next-themes";
import { notesEditorExtensions, type ImageHandler } from "./editor-extensions";

interface NoteEditorProps {
  value: string;
  onChange: (value: string) => void;
  onSave: () => void;
  live: boolean;
  onImage: ImageHandler;
}

export function NoteEditor({ value, onChange, onSave, live, onImage }: NoteEditorProps) {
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
      ...notesEditorExtensions({ live, onImage }),
    ],
    [onSave, live, onImage],
  );

  return (
    <div className="h-full min-h-0 overflow-hidden">
      <CodeMirror
        value={value}
        height="100%"
        theme={resolvedTheme === "dark" ? "dark" : "light"}
        extensions={extensions}
        onChange={onChange}
        basicSetup={{ foldGutter: false, highlightActiveLine: true }}
        className="h-full text-sm"
      />
    </div>
  );
}
