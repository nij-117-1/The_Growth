import { Megaphone } from "lucide-react";
import { MarkdownContent } from "@/components/ui/markdown-content";

/**
 * Admin-written Markdown. MarkdownContent does not render raw HTML and drops unsafe links.
 * Long notices scroll inside the box, so they never push the dashboard off screen.
 */
export function AnnouncementBanner({ markdown }: { markdown: string }) {
  return (
    <section aria-label="Announcement" className="flex gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3 sm:p-4">
      <Megaphone className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
      <div tabIndex={0} className="max-h-32 min-w-0 flex-1 overflow-y-auto rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring sm:max-h-48">
        <MarkdownContent content={markdown} layout="prose" size="compact" listen={false} enableMath={false} />
      </div>
    </section>
  );
}
