// src/features/learning/components/ToolsCardGrid.tsx
/**
 * Responsive card grid for any Learning tool registry. Used by overview pages
 * and the Learning Hub for multi-tool apps.
 */
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LearningTool } from "@/features/learning/lib/learning-tools";

export function ToolsCardGrid({ tools, compactOnPhone = false }: { tools: LearningTool[]; compactOnPhone?: boolean }) {
  return (
    <div className={cn("grid gap-4 sm:grid-cols-2 xl:grid-cols-3", compactOnPhone && "max-sm:gap-2")}>
      {tools.map((tool) => (
        <ToolsCard key={tool.id} tool={tool} compact={compactOnPhone} />
      ))}
    </div>
  );
}

function ToolsCard({ tool, compact }: { tool: LearningTool; compact: boolean }) {
  const Icon = tool.icon;
  return (
    <Link href={tool.href} className="group block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <Card className={cn("h-full transition-all motion-safe:group-hover:-translate-y-0.5 group-hover:ring-primary/40", compact && "max-sm:py-3")}>
        <CardContent className={cn("flex h-full flex-col gap-3", compact && "max-sm:flex-row max-sm:items-center max-sm:px-3")}>
          <div
            aria-hidden="true"
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br",
              tool.accent
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
          <div className={cn("space-y-1", compact && "max-sm:min-w-0 max-sm:flex-1 max-sm:space-y-0.5")}>
            <h3 className="font-semibold">{tool.title}</h3>
            <p className={cn("text-sm text-muted-foreground", compact && "max-sm:line-clamp-2")}>{tool.description}</p>
          </div>
          <span className={cn("mt-auto inline-flex items-center gap-1 text-sm font-medium text-foreground", compact && "max-sm:mt-0 max-sm:shrink-0")}>
            <span className={cn(compact && "max-sm:sr-only")}>Open tool</span>
            <ArrowRight className="h-4 w-4 text-primary motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
          </span>
        </CardContent>
      </Card>
    </Link>
  );
}
