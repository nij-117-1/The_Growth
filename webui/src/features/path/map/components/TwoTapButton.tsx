/** A destructive action that needs a second tap. The confirm text names what will be removed. */
"use client";

import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const WINDOW_MS = 5000;

export function TwoTapButton({
  onConfirm,
  confirmLabel,
  children,
  className,
  ...props
}: Omit<ComponentProps<typeof Button>, "onClick" | "children"> & {
  onConfirm: () => void;
  confirmLabel: string;
  children: ReactNode;
}) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(() => setArmed(false), WINDOW_MS);
    return () => clearTimeout(timer);
  }, [armed]);

  return (
    <>
      <Button
        type="button"
        variant={armed ? "destructive" : "ghost"}
        {...props}
        aria-label={armed ? undefined : props["aria-label"]}
        size={armed ? "default" : props.size}
        className={cn("min-h-11 md:min-h-8", armed && "h-auto max-w-full whitespace-normal", className)}
        onClick={() => {
          if (!armed) return setArmed(true);
          setArmed(false);
          onConfirm();
        }}
      >
        {armed ? confirmLabel : children}
      </Button>
      <span role="status" className="sr-only">
        {armed ? confirmLabel : ""}
      </span>
    </>
  );
}
