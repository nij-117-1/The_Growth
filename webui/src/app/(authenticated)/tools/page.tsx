import Link from "next/link";
import { Metadata } from "next";
import { Hammer } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { MenuHub } from "@/features/menu-hubs/components/MenuHub";
import { groupsFromToolSections } from "@/features/menu-hubs/lib/hub-groups";
import { toolsSections } from "@/features/tools/lib/tools-sections";

export const metadata: Metadata = {
  title: "Tools",
  description: "Helpers for notes, food, recipes, budgets, and everyday tasks. Search, diagrams, files, and speech are under Utilities.",
};

export default function ToolsPage() {
  const toolCount = toolsSections.reduce((total, section) => total + section.tools.length, 0);
  const groupCount = toolsSections.filter((section) => section.label).length;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <SetPageTitle title="Tools" />
      <PageHeader
        icon={Hammer}
        title="Tools"
        description={`${toolCount} tools in ${groupCount} groups: food, recipes, and everyday life. Search, diagrams, and speech are in Utilities.`}
        actions={
          <Link
            href="/personal/notes"
            className="inline-flex min-h-11 items-center text-sm font-medium text-foreground underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
          >
            New here? Start with Notes
          </Link>
        }
      />
      <MenuHub
        hubId="tools"
        groups={groupsFromToolSections(toolsSections)}
        noun="tool"
        searchLabel="Search tools"
        placeholder="Search by name or need"
        searchExample="food"
      />
    </div>
  );
}
