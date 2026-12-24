// src/features/navigation/components/NavbarSlot.tsx
/**
 * A place in the navbar where a page can put its own controls (session
 * switcher, draft reset) so they stop taking room inside the page.
 *
 * - `<NavbarSlot />` is rendered once, by the navbar.
 * - `<InNavbar>` renders its children into that slot. If there is no slot (for
 *   example in a dialog or a test), it renders them in place instead, so a
 *   control is never lost.
 *
 * The slot is found after mount, so controls appear a moment after the page
 * paints. Several `InNavbar` blocks can share the slot; they show in render order.
 */
"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

export const NAVBAR_SLOT_ID = "navbar-tools";

export function NavbarSlot({ className }: { className?: string }) {
  return (
    <div
      id={NAVBAR_SLOT_ID}
      className={cn("flex shrink-0 items-center gap-0.5 empty:hidden sm:gap-2 max-lg:[&>button]:min-h-11 max-lg:[&>button]:min-w-11", className)}
    />
  );
}

export function InNavbar({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    // Looking up a DOM node that only exists after mount is a legitimate effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTarget(document.getElementById(NAVBAR_SLOT_ID));
    setChecked(true);
  }, []);

  if (!checked) return null; // first paint: avoid a flash in the wrong place
  return target ? createPortal(children, target) : <>{children}</>;
}
