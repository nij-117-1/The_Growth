/** "Map this": starts a knowledge map from the item on screen. Used by other Learning modules. */
"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Loader2, Network } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createMapFromSourceAction } from "../actions/import";
import type { ImportRef } from "../types";

export function MapThisButton({ source, disabled }: { source: ImportRef; disabled?: boolean }) {
  const router = useRouter();
  const [creating, start] = useTransition();

  const create = () =>
    start(async () => {
      try {
        const result = await createMapFromSourceAction(source);
        if (result.ok) router.push(`/learning/knowledge-map/${result.data.id}`);
        else toast.error(result.error);
      } catch {
        toast.error("Could not reach the server. No map was created.");
      }
    });

  return (
    <Button type="button" variant="outline" className="h-11 gap-1.5 sm:h-11 md:h-8" disabled={disabled || creating} onClick={create}>
      {creating ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <Network className="size-4" aria-hidden />}
      {creating ? "Creating map…" : "Map this"}
    </Button>
  );
}
