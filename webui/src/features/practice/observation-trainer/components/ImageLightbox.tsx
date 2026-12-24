// src/features/practice/observation-trainer/components/ImageLightbox.tsx
/**
 * The image being observed. Tapping it opens it large in a dialog so fine detail can be seen on a phone or a
 * desktop. The image is scaled to fit and never cropped.
 */
"use client";

import { Maximize2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface ImageLightboxProps {
  src: string;
  alt: string;
}

export function ImageLightbox({ src, alt }: ImageLightboxProps) {
  return (
    <Dialog>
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
      <DialogContent className="max-h-[92vh] w-[min(96vw,1200px)] max-w-none overflow-hidden p-2 sm:p-4">
        <DialogTitle className="sr-only">Image to observe</DialogTitle>
        <DialogDescription className="sr-only">Full-size view of the image you are observing.</DialogDescription>
        <div className="flex max-h-[84vh] items-center justify-center overflow-auto">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} className="h-auto max-h-[84vh] w-auto max-w-full object-contain" />
        </div>
      </DialogContent>
    </Dialog>
  );
}
