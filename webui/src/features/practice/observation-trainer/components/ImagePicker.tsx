/** First step: get a picture to observe, by upload, a random scene, or a web search. */
"use client";

import { useState } from "react";
import { Loader2, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileUploadField } from "@/features/tools/components/FileUploadField";
import { loadRandomScene, type PickedImage } from "../lib/load-image";
import { ImageSearchPanel } from "./ImageSearchPanel";

interface ImagePickerProps {
  disabled?: boolean;
  error?: string;
  onUpload: (file: File | null) => void;
  onPick: (picked: PickedImage) => void;
}

export function ImagePicker({ disabled, error, onUpload, onPick }: ImagePickerProps) {
  const [loading, setLoading] = useState(false);
  const [randomError, setRandomError] = useState<string | null>(null);

  const surprise = async () => {
    setLoading(true);
    setRandomError(null);
    try {
      onPick(await loadRandomScene());
    } catch (err) {
      setRandomError(err instanceof Error ? err.message : "Could not load a random scene.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      <FileUploadField
        label="Image to observe"
        htmlFor="obs_image"
        value={null}
        onChange={onUpload}
        error={error}
        disabled={disabled || loading}
      />
      <Button
        type="button"
        variant="outline"
        className="min-h-11 w-full gap-2 sm:min-h-9"
        disabled={disabled || loading}
        onClick={() => void surprise()}
      >
        {loading ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden /> : <Shuffle className="h-4 w-4" aria-hidden />}
        {loading ? "Finding a scene…" : "Give me a random scene"}
      </Button>
      {randomError ? (
        <p role="alert" className="text-sm text-destructive sm:text-xs">
          {randomError}
        </p>
      ) : null}
      <details className="rounded-lg border border-border px-3">
        <summary className="flex min-h-11 cursor-pointer items-center rounded text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
          Search the web for an image
        </summary>
        <div className="pb-3">
          <ImageSearchPanel disabled={disabled || loading} onPick={onPick} />
        </div>
      </details>
    </div>
  );
}
