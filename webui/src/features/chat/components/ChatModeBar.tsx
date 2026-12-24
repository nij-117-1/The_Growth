// src/features/chat/components/ChatModeBar.tsx
/**
 * Switcher between the Chat modes. Its height is `--chat-bar` (set in the /chat layout),
 * which the full-height screens subtract so the page gets no second scrollbar.
 * The negative margins cancel the padding of <main>.
 */
"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { CHAT_MODE_COOKIE, CHAT_MODES } from "../lib/chat-modes";

export function ChatModeBar() {
  const pathname = usePathname();
  const current = CHAT_MODES.find((mode) => pathname === mode.href)?.id;

  useEffect(() => {
    if (current) document.cookie = `${CHAT_MODE_COOKIE}=${current}; path=/; max-age=31536000; samesite=lax`;
  }, [current]);

  return (
    <nav
      aria-label="Chat mode"
      className="-mx-4 -mt-6 mb-6 flex h-14 shrink-0 items-center justify-center border-b bg-background px-2 sm:-mx-6 sm:-mt-8 sm:mb-8 md:-mx-8 md:h-12 lg:-mx-12"
    >
      <ul className="flex w-full max-w-sm gap-1 rounded-lg bg-muted p-0.5">
        {CHAT_MODES.map((mode) => (
          <li key={mode.id} className="flex-1">
            <Link
              href={mode.href}
              aria-current={mode.id === current ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center justify-center rounded-md px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring md:min-h-8",
                mode.id === current ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {mode.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
