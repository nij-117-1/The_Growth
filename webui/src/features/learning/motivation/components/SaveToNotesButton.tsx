// src/features/learning/motivation/components/SaveToNotesButton.tsx
/**
 * "Save to notes" for a reflection result set. Creates one note in the Notes root
 * with a dated title and the prompts as Markdown. A ref guards against double taps,
 * so one tap creates one note even before React re-renders the disabled state.
 */
"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Check, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createNoteWithContentAction } from "@/features/notes/actions/notes";

/** Notes root. The Notes app uses an empty folder path for its root. */
const NOTES_ROOT_FOLDER = "";

type SaveStatus =
  | { kind: "idle" }
  | { kind: "saved"; name: string; markdown: string }
  | { kind: "error"; message: string };

export function SaveToNotesButton({ baseTitle, markdown }: { baseTitle: string; markdown: string }) {
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<SaveStatus>({ kind: "idle" });
  const savingRef = useRef(false);
  // The same result is saved once: after a save the button stays disabled for that text, so a
  // second tap cannot make a duplicate note. A new result (new text) can be saved again.
  const savedThis = status.kind === "saved" && status.markdown === markdown;

  async function save() {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setStatus({ kind: "idle" });

    // Event handler, not render, so reading the clock here is fine.
    const date = new Date().toLocaleDateString("en-CA");
    const name = `${baseTitle} ${date}`;
    const body = `# ${name}\n\n${markdown}\n`;

    try {
      const res = await createNoteWithContentAction(NOTES_ROOT_FOLDER, name, body);
      if (res.ok) {
        setStatus({ kind: "saved", name: res.data, markdown });
      } else {
        setStatus({ kind: "error", message: res.error });
      }
    } catch {
      setStatus({ kind: "error", message: "Could not save to Notes. Please try again." });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="min-h-11 md:min-h-8"
        onClick={save}
        disabled={saving || savedThis}
        aria-busy={saving}
      >
        {saving || !savedThis ? (
          <Save className={saving ? "h-4 w-4 animate-pulse" : "h-4 w-4"} aria-hidden />
        ) : (
          <Check className="h-4 w-4 text-success" aria-hidden />
        )}
        {saving ? "Saving to Notes…" : savedThis ? "Saved to Notes" : "Save to notes"}
      </Button>

      {/* Always mounted, so the status is announced when its text appears. */}
      <p role="status" className="flex items-center gap-1.5 text-sm text-muted-foreground">
        {savedThis && (
          <>
            Saved as “{status.kind === "saved" ? status.name : ""}”.{" "}
            <Link href="/organise/notes" className="font-medium text-foreground underline underline-offset-4">
              Open Notes
            </Link>
          </>
        )}
      </p>
      {status.kind === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {status.message}
        </p>
      )}
    </div>
  );
}
