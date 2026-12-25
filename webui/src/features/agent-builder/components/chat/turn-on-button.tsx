// src/features/agent-builder/components/chat/turn-on-button.tsx
/** Switches a turned-off prebuilt agent back on from the chat. */
"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setPrebuiltAgentAction } from "../../actions/prebuilt-actions";

export function TurnOnButton({ agentId }: { agentId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      className="h-11 md:h-9"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await setPrebuiltAgentAction(agentId, true);
          if (result.ok) router.refresh();
          else toast.error(result.error);
        })
      }
    >
      Turn on to continue
    </Button>
  );
}
