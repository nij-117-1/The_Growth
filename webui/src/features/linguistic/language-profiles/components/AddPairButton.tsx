"use client";

// src/features/linguistic/language-profiles/components/AddPairButton.tsx
import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AddPairDialog } from "./AddPairDialog";

export function AddPairButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" className="h-11 md:h-9" onClick={() => setOpen(true)}>
        <Plus className="size-4" aria-hidden />
        Add language pair
      </Button>
      <AddPairDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
