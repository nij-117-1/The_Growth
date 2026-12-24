/** Inline form feedback. Errors are announced at once; other notes politely. */
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const STYLES = {
  error: { icon: AlertCircle, className: "border-destructive/30 bg-destructive/10 text-destructive" },
  success: { icon: CheckCircle2, className: "border-success/30 bg-success/10 text-foreground" },
  info: { icon: Info, className: "border-primary/30 bg-primary/10 text-foreground" },
};

export function FormMessage({ tone, children }: { tone: keyof typeof STYLES; children: ReactNode }) {
  const { icon: Icon, className } = STYLES[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("flex items-start gap-2 rounded-lg border px-3 py-2 text-sm", className)}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}
