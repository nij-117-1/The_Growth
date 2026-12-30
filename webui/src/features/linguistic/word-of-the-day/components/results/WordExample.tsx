/**
 * A fixed sample word, so a first visit shows what the tool gives before anything is generated.
 * It is not today's word and is labelled as an example.
 */
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function WordExample({ className }: { className?: string }) {
  return (
    <Card className={cn("border-dashed", className)}>
      <CardContent className="space-y-3 p-4 sm:p-5">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Example, not today&apos;s word</p>
        <div className="space-y-1">
          <p lang="ja" className="text-3xl font-bold tracking-tight">
            木漏れ日
          </p>
          <p className="text-base text-muted-foreground">komorebi</p>
          <p className="text-base font-medium">sunlight filtering through leaves</p>
        </div>
        <figure className="space-y-1 rounded-lg border bg-muted/40 p-3">
          <blockquote lang="ja" className="text-base">
            公園で木漏れ日を浴びた。
          </blockquote>
          <figcaption className="text-sm text-muted-foreground">I stood in the sunlight in the park.</figcaption>
        </figure>
        <p className="text-sm text-muted-foreground">
          You then get how to say it, when to use it and related words, and a box to write your own sentence.
        </p>
      </CardContent>
    </Card>
  );
}
