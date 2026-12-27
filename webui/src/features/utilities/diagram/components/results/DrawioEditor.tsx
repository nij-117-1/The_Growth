// src/features/utilities/diagram/components/results/DrawioEditor.tsx
/**
 * Inline Draw.io (diagrams.net) editor embed.
 *
 * Runs the real diagrams.net editor inside an iframe and communicates via the
 * official embed JSON protocol (https://embed.diagrams.net/?embed=1&proto=json):
 *   - editor -> host: {event: 'init'}        -> host replies {action:'load', xml}
 *   - editor -> host: {event: 'save', xml}   -> edited diagram returned
 *   - editor -> host: {event: 'autosave', xml}
 *   - editor -> host: {event: 'exit'}
 *
 * The diagram is passed to the frame in the browser; it is not uploaded.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { Info, Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";

const EMBED_ORIGIN = "https://embed.diagrams.net";
const EMBED_URL = `${EMBED_ORIGIN}/?embed=1&ui=atlas&spin=1&proto=json&modified=unsavedChanges&title=Diagram+Editor`;
// Inline there is nothing to exit to (it would leave a blank frame), so only the dialog offers it.
const INLINE_URL = `${EMBED_URL}&saveAndExit=0&noSaveBtn=0&noExitBtn=1`;
const DIALOG_URL = `${EMBED_URL}&saveAndExit=1`;

interface DrawioEditorProps {
  /** Initial diagram XML (mxGraphModel / draw.io format) to load. */
  xml: string;
  /** Called whenever the user saves (or autosaves) an edited diagram. */
  onSave: (xml: string, kind: "save" | "autosave") => void;
}

export function DrawioEditor({ xml, onSave }: DrawioEditorProps) {
  // Two refs: one shared ref is cleared by whichever frame unmounts last.
  const inlineRef = useRef<HTMLIFrameElement>(null);
  const dialogRef = useRef<HTMLIFrameElement>(null);
  const onSaveRef = useRef(onSave);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    onSaveRef.current = onSave;
  });

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const source = [dialogRef.current, inlineRef.current].find(
        (frame) => frame && frame.contentWindow === event.source
      )?.contentWindow;
      if (!source || event.origin !== EMBED_ORIGIN || typeof event.data !== "string") return;
      const post = (message: object) => source.postMessage(JSON.stringify(message), EMBED_ORIGIN);

      let msg: { event?: string; xml?: string; exit?: boolean };
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }
      if (!msg || typeof msg.event !== "string") return;

      switch (msg.event) {
        case "init":
          post({ action: "load", xml, autosave: 1 });
          break;
        case "save":
          if (typeof msg.xml === "string") onSaveRef.current(msg.xml, "save");
          // Save and Exit: close the expanded dialog so the user is not left inside it.
          if (msg.exit) setExpanded(false);
          break;
        case "autosave":
          if (typeof msg.xml === "string") onSaveRef.current(msg.xml, "autosave");
          break;
        case "exit":
          setExpanded(false);
          break;
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [xml]);

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 rounded-lg max-lg:flex-wrap bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <p className="flex-1 max-lg:basis-3/4">
          Your edits are kept as you work. <span className="font-medium text-foreground">Save</span> adds a
          version. Needs internet (diagrams.net).
        </p>
        <Button
          variant="ghost"
          size="sm"
          className="h-11 shrink-0 gap-1.5 max-lg:w-full max-lg:border max-lg:border-border max-lg:bg-background max-lg:text-foreground lg:h-8"
          onClick={() => setExpanded(true)}
        >
          <Maximize2 className="h-3.5 w-3.5" />
          Expand
        </Button>
      </div>
      {!expanded && (
        <iframe
          ref={inlineRef}
          src={INLINE_URL}
          title="Draw.io editor"
          className="h-[560px] max-lg:h-[min(560px,60svh)] w-full rounded-lg border border-border bg-white"
          allowFullScreen
        />
      )}
      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogContent className="flex h-[90dvh] max-h-dvh w-[calc(100%-2rem)] flex-col gap-3 pt-10 sm:max-w-none max-lg:h-dvh max-lg:w-full max-lg:max-w-none max-lg:gap-0 max-lg:rounded-none max-lg:p-1 max-lg:pt-[calc(3.5rem+env(safe-area-inset-top))] max-lg:pb-[max(0.25rem,env(safe-area-inset-bottom))] max-lg:[&>button]:top-[calc(0.5rem+env(safe-area-inset-top))] max-lg:[&>button]:size-11">
          <DialogTitle className="sr-only">Draw.io editor</DialogTitle>
          <iframe
            ref={dialogRef}
            src={DIALOG_URL}
            title="Draw.io editor (expanded)"
            className="h-full w-full flex-1 rounded-lg border border-border bg-white"
            allowFullScreen
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
