"use client";
// src/features/learning/pareto-topics/components/KeptExport.tsx
/** Copy or download the kept topics of a list as Markdown. Built in the browser; nothing is sent. */
import { Copy, Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { keptTopicsFileName, keptTopicsMarkdown } from "../lib/export";
import type { ParetoList } from "../types";

export function KeptExport({ list }: { list: ParetoList }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(keptTopicsMarkdown(list));
      toast.success("Kept topics copied as Markdown.");
    } catch {
      toast.error("Could not copy. Use Download instead.");
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([keptTopicsMarkdown(list)], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = keptTopicsFileName(list);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" size="sm" className="h-11 sm:h-11 md:h-8" onClick={copy}>
        <Copy className="size-4" />
        Copy as Markdown
      </Button>
      <Button variant="outline" size="sm" className="h-11 sm:h-11 md:h-8" onClick={download}>
        <Download className="size-4" />
        Download .md
      </Button>
    </div>
  );
}
