// src/features/practice/observation-trainer/components/ImageLightbox.tsx
/**
 * The image being observed. Tapping it opens it large in a dialog so fine detail can be seen on a phone or a
 * desktop. The image is scaled to fit and never cropped.
 */
"use client";

import { useState } from "react";
import { Maximize2, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface ImageLightboxProps {
  src: string;
  alt: string;
}

export function ImageLightbox({ src, alt }: ImageLightboxProps) {
  /** Phones and tablets: a tap alternative to pinch, to pan around the picture at 2.5x. */
  const [magnified, setMagnified] = useState(false);

  return (
    <Dialog onOpenChange={() => setMagnified(false)}>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label="View image full size"
          className="relative block w-full cursor-zoom-in overflow-hidden rounded-lg border border-border bg-muted/40 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} className="mx-auto max-h-[45dvh] w-full object-contain lg:max-h-[65dvh]" />
          <span className="absolute right-2 bottom-2 flex items-center gap-1.5 rounded-md border border-border bg-background/90 px-2 py-1 text-xs font-medium">
            <Maximize2 className="h-3.5 w-3.5" aria-hidden />
            Zoom
          </span>
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[92vh] w-[min(96vw,1200px)] max-w-none overflow-hidden p-2 sm:p-4 max-lg:flex max-lg:h-dvh max-lg:max-h-dvh max-lg:w-screen max-lg:max-w-none max-lg:flex-col max-lg:gap-2 max-lg:rounded-none max-lg:pt-14 max-lg:pb-[max(0.5rem,env(safe-area-inset-bottom))] max-lg:sm:max-w-none max-lg:[&>button.absolute]:size-11">
        <DialogTitle className="sr-only">Image to observe</DialogTitle>
        <DialogDescription className="sr-only">Full-size view of the image you are observing.</DialogDescription>
        <div
          className={cn(
            "flex max-h-[84vh] items-center justify-center overflow-auto max-lg:max-h-none max-lg:min-h-0 max-lg:flex-1",
            magnified && "max-lg:block"
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            className={cn(
              "h-auto max-h-[84vh] w-auto max-w-full object-contain max-lg:max-h-full",
              magnified && "max-lg:max-h-none max-lg:w-[250%] max-lg:max-w-none"
            )}
          />
        </div>
        <Button type="button" variant="outline" className="min-h-11 shrink-0 gap-2 lg:hidden" onClick={() => setMagnified((on) => !on)}>
          {magnified ? <ZoomOut className="h-4 w-4" aria-hidden /> : <ZoomIn className="h-4 w-4" aria-hidden />}
          {magnified ? "Fit to screen" : "Magnify"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
