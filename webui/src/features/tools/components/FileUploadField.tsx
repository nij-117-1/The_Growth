// src/features/tools/components/FileUploadField.tsx
/**
 * Reusable image/file picker for the upload-based tools (Vision Converter,
 * Ingredients). Three visible states: empty (tap or drop an image), selected
 * (thumbnail, name, size, Replace / Remove) and error. The native input stays
 * visually hidden but accessible; the whole drop area is a >= 44px target and
 * works with the phone camera or photo library.
 */
"use client";

import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { ImageUp, Replace, X } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface FileUploadFieldProps {
  label: string;
  htmlFor: string;
  value: File | null;
  onChange: (file: File | null) => void;
  accept?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function FileUploadField({
  label,
  htmlFor,
  value,
  onChange,
  accept = "image/*",
  error,
  hint,
  disabled,
}: FileUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const errorId = `${htmlFor}-message`;

  const previewUrl = useMemo(
    () => (value && value.type.startsWith("image/") ? URL.createObjectURL(value) : null),
    [value]
  );
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    const file = event.dataTransfer.files?.[0];
    if (file) onChange(file);
  };

  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </Label>

      <input
        ref={inputRef}
        id={htmlFor}
        type="file"
        accept={accept}
        className="sr-only"
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? errorId : undefined}
        onChange={(event) => {
          const file = event.target.files?.[0] ?? null;
          onChange(file);
          event.target.value = "";
        }}
      />

      {value ? (
        <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 p-2.5">
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewUrl} alt="Selected file preview" className="h-14 w-14 shrink-0 rounded-md border object-cover" />
          ) : (
            <ImageUp className="h-5 w-5 shrink-0 text-primary" aria-hidden />
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{value.name}</p>
            <p className="text-xs text-muted-foreground">{formatSize(value.size)}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            className="size-11 shrink-0 p-0 lg:size-8"
            aria-label="Choose a different file"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            <Replace className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="size-11 shrink-0 p-0 lg:size-8"
            aria-label="Remove selected file"
            disabled={disabled}
            onClick={() => {
              onChange(null);
              if (inputRef.current) inputRef.current.value = "";
            }}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          disabled={disabled}
          aria-describedby={error || hint ? errorId : undefined}
          className={cn(
            "flex min-h-28 w-full flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed px-3 py-6 text-sm text-muted-foreground outline-none transition-colors",
            "hover:border-primary/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
            dragging && "border-primary bg-primary/5 text-foreground",
            error && "border-destructive/60",
            disabled && "cursor-not-allowed opacity-60"
          )}
        >
          <ImageUp className="h-6 w-6" aria-hidden />
          <span className="font-medium text-foreground">Choose an image</span>
          <span className="text-xs">Take a photo, pick from your library, or drop a file here</span>
        </button>
      )}

      {error ? (
        <p id={errorId} role="alert" className="text-sm text-destructive sm:text-xs">
          {error}
        </p>
      ) : hint ? (
        <p id={errorId} className="text-sm text-muted-foreground sm:text-xs">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
