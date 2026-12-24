// src/features/practice/confidence-builder/components/TwoTapButton.tsx
/**
 * A button that asks for a second tap before it acts. The first tap changes the label to confirmLabel;
 * a second tap within four seconds runs onConfirm. Used for deleting and for anything that replaces data.
 */
"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const ARM_MS = 4000;

interface TwoTapButtonProps {
  idleLabel: string;
  confirmLabel: string;
  onConfirm: () => void;
  disabled?: boolean;
  icon?: ReactNode;
  className?: string;
}

export function TwoTapButton({ idleLabel, confirmLabel, onConfirm, disabled = false, icon, className }: TwoTapButtonProps) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const timer = window.setTimeout(() => setArmed(false), ARM_MS);
    return () => window.clearTimeout(timer);
  }, [armed]);

  return (
    <Button
      type="button"
      variant={armed ? "destructive" : "outline"}
      disabled={disabled}
      className={cn(
        "max-w-full whitespace-normal text-left",
        className,
        // Phones: the confirm label can be long, so let the button grow instead of clipping it.
        "max-sm:h-auto max-sm:min-h-11 max-sm:py-2"
      )}
      onClick={() => {
        if (!armed) {
          setArmed(true);
          return;
        }
        setArmed(false);
        onConfirm();
      }}
    >
      {icon}
      {armed ? confirmLabel : idleLabel}
    </Button>
  );
}
