// src/features/learning/topic-of-the-day/components/EmptyState.tsx
import type { ReactNode } from "react";
import { Layers } from "lucide-react";
import { Card } from "@/components/ui/card";

export function EmptyState({ title, hint, action }: { title: string; hint: string; action?: ReactNode }) {
  return (
    <Card className="items-center gap-2 p-8 text-center">
      <Layers className="size-8 text-muted-foreground" />
      <p className="font-semibold">{title}</p>
      <p className="text-sm text-muted-foreground">{hint}</p>
      {action ? <div className="pt-2">{action}</div> : null}
    </Card>
  );
}
