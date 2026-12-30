// src/features/common/components/page-header.tsx
/**
 * Standard title block for subapp pages. Shows an icon badge, title,
 * description, and an optional actions slot on the right. On phones the
 * description runs the full width under the icon and title.
 */
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

interface PageHeaderProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actions?: ReactNode;
}

export function PageHeader({ icon: Icon, title, description, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6 sm:pb-5">
      <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 sm:items-start">
        <span className="flex size-10 items-center justify-center rounded-xl border border-border bg-primary/10 sm:row-span-2 sm:size-11">
          <Icon className="size-5 text-primary" aria-hidden="true" />
        </span>
        <h1 className="min-w-0 text-2xl font-semibold tracking-tight break-words">{title}</h1>
        <p className="col-span-2 mt-2 max-w-2xl text-sm text-muted-foreground sm:col-span-1 sm:col-start-2 sm:mt-1">
          {description}
        </p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:justify-end">{actions}</div>}
    </header>
  );
}
