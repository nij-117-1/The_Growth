// src/features/learning/topic-of-the-day/components/EmptyState.tsx
import { Layers } from "lucide-react";
import { Card } from "@/components/ui/card";

export function EmptyState({ title, hint }: { title: string; hint: string }) {
  return (
    <Card className="items-center gap-2 p-8 text-center">
      <Layers className="size-8 text-muted-foreground" />
      <p className="font-semibold">{title}</p>
      <p className="text-sm text-muted-foreground">{hint}</p>
    </Card>
  );
}
