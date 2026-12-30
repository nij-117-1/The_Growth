import { Metadata } from "next";
import { PanelsTopLeft } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { MenuHub } from "@/features/menu-hubs/components/MenuHub";
import { groupsFromToolSections } from "@/features/menu-hubs/lib/hub-groups";
import { utilitiesSections } from "@/features/utilities/lib/utilities-sections";

export const metadata: Metadata = {
  title: "Utilities",
  description: "Helpers for search, diagrams, charts, files, speech, feeds, and AI-text checks.",
};

export default function UtilitiesPage() {
  const utilityCount = utilitiesSections.reduce((total, section) => total + section.tools.length, 0);
  const groupCount = utilitiesSections.filter((section) => section.label).length;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <SetPageTitle title="Utilities" />
      <PageHeader
        icon={PanelsTopLeft}
        title="Utilities"
        description={`${utilityCount} utilities in ${groupCount} groups: visuals, content, speech, search, and reading. Search by name or pick a group.`}
      />
      <MenuHub
        hubId="utilities"
        groups={groupsFromToolSections(utilitiesSections)}
        noun="utility"
        plural="utilities"
        searchLabel="Search utilities"
        placeholder="Search by name or need"
        searchExample="chart"
      />
    </div>
  );
}
