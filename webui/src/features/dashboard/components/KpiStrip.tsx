/** Headline numbers. Each tile links to the place where you can act on it. */
import Link from "next/link";
import { cn } from "@/lib/utils";

interface KpiStripProps {
  openTasks: number;
  overdueTasks: number;
  openGoals: number;
  overdueGoals: number;
  aiModel: string | null;
  /** Null for non-admins. */
  pendingUsers: number | null;
}

interface Tile {
  label: string;
  value: string;
  note: string;
  href: string;
  attention?: boolean;
}

export function KpiStrip({ openTasks, overdueTasks, openGoals, overdueGoals, aiModel, pendingUsers }: KpiStripProps) {
  const overdue = (n: number) => (n ? `${n} overdue` : "Nothing overdue");
  const tiles: Tile[] = [
    { label: "Open tasks", value: String(openTasks), note: overdue(overdueTasks), href: "/tasks", attention: overdueTasks > 0 },
    { label: "Open goals", value: String(openGoals), note: overdue(overdueGoals), href: "/promise-land", attention: overdueGoals > 0 },
    { label: "AI model", value: aiModel ? "Ready" : "Not set up", note: aiModel ?? "AI features need one", href: "/settings/ai", attention: !aiModel },
  ];
  if (pendingUsers !== null) {
    tiles.push({
      label: "Waiting for approval",
      value: String(pendingUsers),
      note: pendingUsers ? "Review new accounts" : "No new accounts",
      href: pendingUsers ? "/admin/users?status=pending" : "/admin/users",
      attention: pendingUsers > 0,
    });
  }

  return (
    <ul aria-label="Overview" className={cn("grid grid-cols-2 gap-2 sm:gap-3", tiles.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
      {tiles.map((tile) => (
        <li key={tile.label} className="min-w-0 max-lg:[&:last-child:nth-child(odd)]:col-span-2">
          <Link
            href={tile.href}
            className="block h-full rounded-xl border border-border bg-card p-3 outline-none transition-colors hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring sm:p-4"
          >
            <span className="block text-sm text-muted-foreground">{tile.label}</span>
            <span className="block truncate text-2xl font-bold tracking-tight">{tile.value}</span>
            <span className={cn("block truncate text-xs", tile.attention ? "font-medium text-warning" : "text-muted-foreground")}>{tile.note}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
