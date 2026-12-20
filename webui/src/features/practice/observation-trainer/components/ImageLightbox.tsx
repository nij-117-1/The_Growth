// src/features/practice/observation-trainer/components/ImageLightbox.tsx
/**
 * "View full size" for the image being observed. Opens the picture large in a dialog so fine detail can be
 * seen on a phone or a desktop. The image is scaled to fit the window and never cropped.
 */
"use client";

import { Maximize2 } from "lucide-react";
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
  className?: string;
}

export function ImageLightbox({ src, alt, className }: ImageLightboxProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className={cn("min-h-11 w-full gap-2 sm:min-h-9", className)}>
          <Maximize2 className="h-4 w-4" aria-hidden />
          View full size
        </Button>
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
