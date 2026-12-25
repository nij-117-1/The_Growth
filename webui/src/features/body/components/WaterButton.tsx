"use client";

import { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { addWaterAction } from "../actions";

export function WaterButton({ initial }: { initial: number }) {
  const [glasses, setGlasses] = useState(initial);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <div className="space-y-1">
      <Button
        variant="outline"
        className="min-h-11 gap-2"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await addWaterAction(1).catch(() => null);
            setFailed(!result?.ok);
            if (result?.ok) setGlasses((value) => value + 1);
          })
        }
      >
        <Plus aria-hidden="true" />
        Water: {glasses}
      </Button>
      {failed && <p role="alert" className="text-sm text-destructive">Not saved. Try again.</p>}
    </div>
  );
}
