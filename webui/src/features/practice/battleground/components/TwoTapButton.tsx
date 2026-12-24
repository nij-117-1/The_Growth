// src/features/practice/battleground/components/TwoTapButton.tsx
/** A button that asks for a second tap before it runs onConfirm. */
"use client";

import type { ComponentProps, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useTwoTap } from "../hooks/useTwoTap";

interface TwoTapButtonProps {
  label: string;
  /** Shown after the first tap, naming what the second tap will do. */
  armedLabel: string;
  onConfirm: () => void;
  icon?: ReactNode;
  disabled?: boolean;
  variant?: ComponentProps<typeof Button>["variant"];
  className?: string;
}

export function TwoTapButton({
  label,
  armedLabel,
  onConfirm,
  icon,
  disabled,
  variant = "outline",
  className = "h-11 sm:h-11 max-sm:h-auto max-sm:min-h-11 max-sm:whitespace-normal lg:h-8",
}: TwoTapButtonProps) {
  const tap = useTwoTap();

  return (
    <Button
      type="button"
      size="sm"
      variant={tap.armed ? "destructive" : variant}
      className={className}
      disabled={disabled}
      onClick={() => {
        if (tap.armed) {
          tap.disarm();
          onConfirm();
          return;
        }
        tap.arm();
      }}
    >
      {icon}
      {tap.armed ? armedLabel : label}
    </Button>
  );
}
