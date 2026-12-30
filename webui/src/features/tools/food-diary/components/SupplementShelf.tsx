// src/features/tools/food-diary/components/SupplementShelf.tsx
/** Supplements that count toward every day, for example a multivitamin entered once. */
"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useConfirmTap } from "./useConfirmTap";
import type { SupplementEntry } from "../types";

interface SupplementShelfProps {
  supplements: SupplementEntry[];
  busy: boolean;
  onAdd: () => void;
  onEdit: (s: SupplementEntry) => void;
  onDelete: (id: string) => void;
}

export function SupplementShelf({ supplements, busy, onAdd, onEdit, onDelete }: SupplementShelfProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Supplement shelf</CardTitle>
        <CardDescription>Added to every day automatically. Enter each one once.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        {supplements.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No supplements yet. For example, a multivitamin label counts its vitamins toward each day.
          </p>
        ) : (
          <ul className="grid gap-2">
            {supplements.map((s) => (
              <ShelfRow key={s.id} supplement={s} busy={busy} onEdit={onEdit} onDelete={onDelete} />
            ))}
          </ul>
        )}
        <Button variant="outline" className="min-h-11 justify-self-start lg:min-h-8" onClick={onAdd} disabled={busy}>
          <Plus aria-hidden /> Add a supplement
        </Button>
      </CardContent>
    </Card>
  );
}

function ShelfRow({ supplement, busy, onEdit, onDelete }: { supplement: SupplementEntry; busy: boolean; onEdit: (s: SupplementEntry) => void; onDelete: (id: string) => void }) {
  const confirm = useConfirmTap(() => onDelete(supplement.id));
  return (
    <li className="grid gap-2 rounded-lg border border-border p-3">
      <div className="min-w-0">
        <p className="font-medium break-words">{supplement.name}</p>
        <p className="text-xs text-muted-foreground">
          {supplement.portion_assumed || "Dose not set"} · {supplement.micronutrients.length} nutrients
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline">{supplement.basis === "label" ? "From label" : "AI estimate"}</Badge>
        <div className="ml-auto flex gap-1">
          <Button variant="ghost" size="sm" className="min-h-11 lg:min-h-8" onClick={() => onEdit(supplement)} disabled={busy} aria-label={`Edit ${supplement.name}`}>
            <Pencil aria-hidden /> Edit
          </Button>
          <Button
            variant={confirm.armed ? "destructive" : "ghost"}
            size="sm"
            className="min-h-11 lg:min-h-8"
            onClick={confirm.tap}
            disabled={busy}
            aria-label={confirm.armed ? `Tap again to remove ${supplement.name}` : `Remove ${supplement.name}`}
          >
            <Trash2 aria-hidden /> {confirm.armed ? "Tap again" : "Remove"}
          </Button>
        </div>
      </div>
    </li>
  );
}
