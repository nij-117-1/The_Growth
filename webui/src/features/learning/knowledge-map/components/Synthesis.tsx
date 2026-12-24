/** The saved AI synthesis of a branch, with its loading and error states. */
"use client";

import { Copy, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { KnowledgeNode } from "../types";
import { copyText, downloadText } from "./export";
import type { Notice as NoticeValue } from "./node/controller";
import { Notice, Working } from "./node/Notice";
import { NodeMarkdown } from "./NodeMarkdown";

export function Synthesis({ node, busy, notice }: { node: KnowledgeNode; busy: boolean; notice?: NoticeValue }) {
  return (
    <>
      {busy && <Working>Reading the branch and summarising it…</Working>}
      <Notice value={notice} />
      {node.synthesis && !busy && (
        <details open className="rounded-lg border border-border p-3">
          <summary className="min-h-6 max-md:min-h-11 max-md:content-center cursor-pointer text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Summary (AI-generated)
          </summary>
          <NodeMarkdown content={node.synthesis} listen />
          <div className="mt-2 flex gap-2">
            <Button type="button" variant="outline" size="sm" className="h-11 sm:h-11 gap-1.5 md:h-7" onClick={() => void copyText(node.synthesis, "Summary copied.")}>
              <Copy className="size-3.5" aria-hidden /> Copy
            </Button>
            <Button type="button" variant="outline" size="sm" className="h-11 sm:h-11 gap-1.5 md:h-7" onClick={() => downloadText(`${node.title}-summary`, node.synthesis)}>
              <Download className="size-3.5" aria-hidden /> Download
            </Button>
          </div>
        </details>
      )}
    </>
  );
}
