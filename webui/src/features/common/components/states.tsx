/**
 * Shared empty, loading and error blocks, so every app says these the same way.
 * No hooks, so server and client components can both use them.
 */
import type { ReactNode } from "react";
import { AlertTriangle, Loader2, RotateCcw, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: LucideIcon;
  /** What is missing, e.g. "No chart yet". */
  title: string;
  /** One or two lines: how to get something here, with a real example. */
  children?: ReactNode;
  /** The next step: one button or link, or a row of example chips. */
  action?: ReactNode;
  className?: string;
  /** Element for the title. Default "p"; use "h2" or "h3" where the title should be a heading. */
  titleAs?: "p" | "h2" | "h3";
}

export function EmptyState({ icon: Icon, title, children, action, className, titleAs = "p" }: EmptyStateProps) {
  const Title = titleAs;
  return (
    <div className={cn("flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-card px-4 py-8 text-center", className)}>
      <span className="flex size-11 items-center justify-center rounded-full bg-muted">
        <Icon className="size-5 text-muted-foreground" aria-hidden />
      </span>
      <Title className="text-sm font-semibold">{title}</Title>
      {children && <div className="max-w-md text-sm text-muted-foreground">{children}</div>}
      {action && <div className="mt-2 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  );
}

/** A named step while something runs. Keep the person's input on screen next to it. */
export function LoadingState({ label, className }: { label: string; className?: string }) {
  return (
    <div role="status" className={cn("flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm font-medium", className)}>
      <Loader2 className="size-5 shrink-0 text-primary motion-safe:animate-spin" aria-hidden />
      <span className="min-w-0">{label}</span>
    </div>
  );
}

interface ErrorStateProps {
  /** Plain words: what failed and what is still safe. */
  message: ReactNode;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function ErrorState({ message, onRetry, retryLabel = "Try again", className }: ErrorStateProps) {
  return (
    <div role="alert" className={cn("flex flex-wrap items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm", className)}>
      <AlertTriangle className="size-5 shrink-0 text-destructive" aria-hidden />
      <div className="min-w-0 flex-1 basis-48 break-words">{message}</div>
      {onRetry && (
        <Button type="button" variant="outline" className="h-11 gap-2 sm:h-9" onClick={onRetry}>
          <RotateCcw className="size-4" aria-hidden />
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
