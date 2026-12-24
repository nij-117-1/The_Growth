/**
 * Shows the chosen image. With a timed look, the image stays covered until the learner starts, is shown for
 * the chosen seconds, then is hidden so the report is written from memory.
 */
"use client";

import { useEffect, useState } from "react";
import { Eye, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ImageLightbox } from "./ImageLightbox";

interface ImageStageProps {
  src: string;
  /** 0 keeps the image visible. */
  lookSeconds: number;
}

/** Key this component by image and look time, so a new image or setting starts a new look. */
export function ImageStage({ src, lookSeconds }: ImageStageProps) {
  const [left, setLeft] = useState<number | null>(null);
  const [peek, setPeek] = useState(false);
  const counting = left !== null && left > 0;

  useEffect(() => {
    if (!counting) return;
    const timer = setInterval(() => setLeft((value) => (value === null ? value : value - 1)), 1000);
    return () => clearInterval(timer);
  }, [counting]);

  if (lookSeconds === 0 || peek) return <ImageLightbox src={src} alt="Image to observe" />;

  if (counting) {
    return (
      <div className="space-y-2">
        <ImageLightbox src={src} alt="Image to observe" />
        <p className="flex items-center justify-center gap-2 text-sm font-medium tabular-nums" role="timer">
          <Timer className="h-4 w-4 text-primary" aria-hidden />
          {left}s left. Look carefully.
        </p>
      </div>
    );
  }

  const done = left === 0;
  return (
    <div className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border p-4 text-center">
      <Eye className="h-8 w-8 text-muted-foreground" aria-hidden />
      <p role="status" className="max-w-xs text-sm">
        {done
          ? "Time is up. Write down everything you remember."
          : `The image is covered. You will see it for ${lookSeconds} seconds, then write from memory.`}
      </p>
      {done ? (
        <Button type="button" variant="ghost" className="min-h-11 sm:min-h-9" onClick={() => setPeek(true)}>
          Show the image again
        </Button>
      ) : (
        <Button type="button" variant="outline" className="min-h-11 sm:min-h-9" onClick={() => setLeft(lookSeconds)}>
          Start looking
        </Button>
      )}
    </div>
  );
}
