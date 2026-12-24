"use client";

/** The three download choices, shared by the library and the reader. */
import { toast } from "sonner";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";

function save(url: string, name: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
}

async function exportCopy(id: string, title: string, mode: "annotated" | "flat", before?: () => Promise<boolean>) {
  const waiting = toast.loading("Preparing your PDF...");
  try {
    if (before && !(await before())) throw new Error("Your latest marks are not saved yet. Try again when they are.");
    const response = await fetch(`/api/reader/documents/${id}/export?mode=${mode}`);
    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error ?? `Download failed (${response.status}).`);
    }
    const url = URL.createObjectURL(await response.blob());
    save(url, `${title} (${mode === "flat" ? "flattened" : "annotated"}).pdf`);
    // Revoking at once can cancel the download on some phones.
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    toast.dismiss(waiting);
  } catch (error) {
    toast.error(error instanceof Error ? error.message : "Download failed.", { id: waiting });
  }
}

/** `before` saves unsent marks first and reports whether that worked. */
export function DownloadItems({ id, title, before }: { id: string; title: string; before?: () => Promise<boolean> }) {
  return (
    <>
      <DropdownMenuItem className="min-h-11" onSelect={() => void exportCopy(id, title, "annotated", before)}>
        Download with annotations
      </DropdownMenuItem>
      <DropdownMenuItem className="min-h-11" onSelect={() => void exportCopy(id, title, "flat", before)}>
        Download flattened
      </DropdownMenuItem>
      <DropdownMenuItem className="min-h-11" onSelect={() => save(`/api/reader/documents/${id}/file`, `${title}.pdf`)}>
        Download original
      </DropdownMenuItem>
    </>
  );
}
