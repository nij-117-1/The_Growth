// src/features/utilities/vision-converter/components/results/VisionConverterResult.tsx
/**
 * Renders the Vision Converter output with a preview/edit button. Copy, download and share use the
 * current Markdown (edited or not). Listen comes from MarkdownContent.
 */
"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Check, ChevronDown, Copy, Download, Eye, Pencil, Share2 } from "lucide-react";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { VoiceTextarea } from "@/features/voice";
import { MarkdownContent } from "@/components/ui/markdown-content";

export function VisionConverterResult({
  markdown: savedMarkdown,
  sourceFile = null,
}: {
  markdown: string;
  /** The image that produced this result, when it is still in this page session. Not saved. */
  sourceFile?: File | null;
}) {
  const [markdown, setMarkdown] = useState(savedMarkdown);
  const [lastOutput, setLastOutput] = useState(savedMarkdown);
  const [isEditing, setIsEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  // Read the file with FileReader (async), so no object URL needs revoking under React Strict Mode.
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(null);

  if (lastOutput !== savedMarkdown) {
    setLastOutput(savedMarkdown);
    setMarkdown(savedMarkdown);
  }
  // Edits live in this component only. They are not saved, so say so once the text differs.
  const isEdited = markdown !== savedMarkdown;
  const sourceUrl = preview?.file === sourceFile ? preview.url : null;

  useEffect(() => {
    // Feature check runs after mount, so the server and first client render match.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCanShare(typeof navigator.share === "function");
  }, []);

  useEffect(() => {
    if (!sourceFile) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setPreview({ file: sourceFile, url: reader.result });
    };
    reader.readAsDataURL(sourceFile);
    return () => reader.abort();
  }, [sourceFile]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy. Use Download instead.");
    }
  };

  const handleShare = async () => {
    try {
      await navigator.share({ text: markdown, title: "Converted Markdown" });
    } catch {
      // The user closed the share sheet, or sharing is blocked. Nothing to report.
    }
  };

  const handleDownload = () => {
    const url = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "converted-markdown.md";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Converted Markdown</CardTitle>
        {/* Phones: the actions take their own row, so the title is not squeezed. */}
        <CardAction className="flex flex-wrap items-center gap-3 max-sm:col-start-1 max-sm:row-span-1 max-sm:row-start-2 max-sm:mt-1 max-sm:justify-self-start">
          {markdown !== "" || isEditing ? (
            <Button variant="outline" size="sm" className="h-11 lg:h-7" onClick={() => setIsEditing((value) => !value)}>
              {isEditing ? <Eye className="h-4 w-4" aria-hidden /> : <Pencil className="h-4 w-4" aria-hidden />}
              {isEditing ? "Preview" : "Edit"}
            </Button>
          ) : null}
          <Button variant="outline" size="sm" className="h-11 max-sm:w-11 max-sm:px-0 lg:h-7" onClick={handleCopy} disabled={markdown === ""}>
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span className="max-sm:sr-only">{copied ? "Copied" : "Copy"}</span>
          </Button>
          <Button variant="outline" size="sm" className="h-11 max-sm:w-11 max-sm:px-0 lg:h-7" onClick={handleDownload} disabled={markdown === ""} aria-label="Download Markdown file">
            <Download className="h-4 w-4" />
            <span className="max-sm:sr-only">Download</span>
          </Button>
          {markdown !== "" && canShare && (
            <Button variant="outline" size="sm" className="h-11 max-sm:w-11 max-sm:px-0 lg:h-7" onClick={handleShare} aria-label="Share Markdown">
              <Share2 className="h-4 w-4" />
              <span className="max-sm:sr-only">Share</span>
            </Button>
          )}
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-3">
        {markdown !== "" && (
          <p className="text-xs text-muted-foreground">AI-generated from your image. Check it against the original before you use it.</p>
        )}
        {sourceUrl && (
          <details className="group rounded-lg border border-border bg-muted/30 p-2">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-md px-1 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring lg:min-h-8 [&::-webkit-details-marker]:hidden">
              <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
              Compare with your image
            </summary>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={sourceUrl}
              alt="The image you converted"
              className="mt-2 max-h-96 w-full rounded-md border border-border bg-background object-contain"
            />
          </details>
        )}
        {isEdited && (
          <p role="status" className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs">
            Your edits are on this page only and are not saved. Copy or download them before you leave.
          </p>
        )}
        {markdown === "" && !isEditing ? (
          <p className="text-sm text-muted-foreground">
            The model returned no Markdown. Try a clearer image or a more specific instruction.
          </p>
        ) : isEditing ? (
          <VoiceTextarea
            value={markdown}
            onChange={(event) => setMarkdown(event.target.value)}
            className="min-h-[24rem] font-mono text-base md:text-base lg:text-sm"
            aria-label="Markdown source"
          />
        ) : (
          // A transcription reads as one document: cards would fold "###" sections away.
          <MarkdownContent content={markdown} layout="prose" size="base" dir="auto" />
        )}
      </CardContent>
    </Card>
  );
}
