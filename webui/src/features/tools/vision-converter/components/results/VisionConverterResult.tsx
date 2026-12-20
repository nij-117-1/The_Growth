// src/features/tools/vision-converter/components/results/VisionConverterResult.tsx
/**
 * Renders the Vision Converter output with an editor/preview toggle, as in the webui. Copy copies
 * the current raw Markdown (edited or not). Listen reads the text aloud with the Web Speech API,
 * and Share opens the system share sheet where the browser supports it (both from the RN app).
 */
"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Download, Eye, Pencil, Share2, Volume2, VolumeX } from "lucide-react";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { VoiceTextarea } from "@/features/voice";
import { MarkdownContent } from "@/components/ui/markdown-content";

export function VisionConverterResult({ markdown: savedMarkdown }: { markdown: string }) {
  const [markdown, setMarkdown] = useState(savedMarkdown);
  const [lastOutput, setLastOutput] = useState(savedMarkdown);
  const [isEditing, setIsEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const [canShare, setCanShare] = useState(false);

  if (lastOutput !== savedMarkdown) {
    setLastOutput(savedMarkdown);
    setMarkdown(savedMarkdown);
  }
  // Edits live in this component only. They are not saved, so say so once the text differs.
  const isEdited = markdown !== savedMarkdown;

  useEffect(() => {
    // Feature checks run after mount, so the server and first client render match.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCanSpeak(typeof window !== "undefined" && "speechSynthesis" in window);
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy markdown:", err);
    }
  };

  const handleListen = () => {
    if (!canSpeak) return;
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(markdown);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    synth.speak(utterance);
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
        <CardAction className="flex flex-wrap items-center gap-3">
          {/* The whole label is the tap target (44px on phones), not just the small switch. */}
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-xs text-muted-foreground sm:min-h-0">
            <Eye className="h-4 w-4" />
            <span>Preview</span>
            <Switch
              size="default"
              checked={isEditing}
              onCheckedChange={setIsEditing}
              aria-label="Toggle between editor and preview"
            />
            <span>Edit</span>
            <Pencil className="h-4 w-4" />
          </label>
          {markdown !== "" && canSpeak && !isEditing && (
            <Button variant="outline" size="sm" className="h-11 max-sm:w-11 max-sm:px-0 sm:h-7" onClick={handleListen}>
              {speaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              <span className="max-sm:sr-only">{speaking ? "Stop" : "Listen"}</span>
            </Button>
          )}
          <Button variant="outline" size="sm" className="h-11 max-sm:w-11 max-sm:px-0 sm:h-7" onClick={handleCopy} disabled={markdown === ""}>
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span className="max-sm:sr-only">{copied ? "Copied" : "Copy"}</span>
          </Button>
          <Button variant="outline" size="sm" className="h-11 max-sm:w-11 max-sm:px-0 sm:h-7" onClick={handleDownload} disabled={markdown === ""} aria-label="Download Markdown file">
            <Download className="h-4 w-4" />
            <span className="max-sm:sr-only">Download</span>
          </Button>
          {markdown !== "" && canShare && (
            <Button variant="outline" size="sm" className="h-11 max-sm:w-11 max-sm:px-0 sm:h-7" onClick={handleShare} aria-label="Share Markdown">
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
        {isEdited && (
          <p role="status" className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs">
            Your edits are on this page only and are not saved. Copy or download them before you leave.
          </p>
        )}
        {markdown === "" ? (
          <p className="text-sm text-muted-foreground">
            The model returned no Markdown. Try a clearer image or a more specific instruction.
          </p>
        ) : isEditing ? (
          <VoiceTextarea
            value={markdown}
            onChange={(event) => setMarkdown(event.target.value)}
            className="min-h-[24rem] font-mono text-base md:text-sm"
            aria-label="Markdown source"
          />
        ) : (
          <MarkdownContent content={markdown} />
        )}
      </CardContent>
    </Card>
  );
}
