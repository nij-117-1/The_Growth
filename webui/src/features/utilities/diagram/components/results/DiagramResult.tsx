/**
 * Diagram Generator output, diagram first: a live Mermaid preview or the
 * Draw.io editor, then the AI explanation, then the code (copy, download, edit).
 */
"use client";

import { useState, type ReactNode } from "react";
import { FileDown } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { MermaidPreview } from "./MermaidPreview";
import { DrawioEditor } from "./DrawioEditor";
import { CodeEditor } from "./CodeEditor";
import { RenderError } from "./RenderError";
import { drawioShapeError } from "../../lib/code";
import type { DiagramResponse } from "../../types";

interface DiagramResultProps {
  result: DiagramResponse;
  onFix: (error: string) => void;
  /** The user changed the code by hand. */
  onEdit: (code: string) => void;
  /** The Draw.io editor changed the diagram. */
  onDrawioSave: (xml: string, kind: "save" | "autosave") => void;
  /** Bumped to make the Draw.io frame load the diagram again. */
  editorVersion: number;
  busy: boolean;
  /** "What should change?" box, shown under the diagram. */
  composer?: ReactNode;
  /** Picker for earlier versions, shown with the code. */
  earlier?: ReactNode;
}

function drawioError(xml: string): string | null {
  const shape = drawioShapeError(xml);
  if (shape || typeof DOMParser === "undefined") return shape;
  const parsed = new DOMParser().parseFromString(xml, "application/xml");
  return parsed.querySelector("parsererror")?.textContent ?? null;
}

function downloadText(text: string, filename: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function DiagramResult({ result, onFix, onEdit, onDrawioSave, editorVersion, busy, composer, earlier }: DiagramResultProps) {
  const isMermaid = result.format === "mermaid";
  const filename = isMermaid ? "diagram.mmd" : "diagram.drawio";

  // Checked when the editor loads, not on every autosave.
  const [checked, setChecked] = useState(() => ({ version: editorVersion, error: drawioError(result.code) }));
  if (checked.version !== editorVersion) {
    setChecked({ version: editorVersion, error: drawioError(result.code) });
  }
  const xmlError = isMermaid ? null : checked.error;

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-3 sm:p-5">
          {isMermaid ? (
            <MermaidPreview code={result.code} onFix={onFix} busy={busy} />
          ) : xmlError ? (
            <RenderError
              summary="The Draw.io code is incomplete or broken."
              detail={xmlError}
              onFix={() => onFix(xmlError)}
              busy={busy}
            />
          ) : (
            <DrawioEditor key={editorVersion} xml={result.code} onSave={onDrawioSave} />
          )}
        </CardContent>
      </Card>

      {composer}

      {result.message.trim() && (
        <Card>
          <CardContent className="space-y-2 p-5">
            <p className="text-xs text-muted-foreground">AI-generated. Check the diagram before you rely on it.</p>
            <MarkdownContent content={result.message} />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="space-y-3 p-3 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">{isMermaid ? "Mermaid" : "Draw.io"} code</h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-11 gap-1.5 lg:h-8"
              onClick={() => downloadText(result.code, filename)}
            >
              <FileDown className="h-3.5 w-3.5" aria-hidden />
              Download {isMermaid ? ".mmd" : ".drawio"}
            </Button>
          </div>
          <CodeBlock code={result.code} language="text" filename={filename} className="max-h-96 overflow-y-auto" />
          {earlier}
          <CodeEditor code={result.code} onApply={onEdit} />
        </CardContent>
      </Card>
    </div>
  );
}
