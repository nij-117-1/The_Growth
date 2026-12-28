/** General: the category's own dashboard, opened from the Overview card. */
import { Metadata } from "next";
import { CategoryDashboard } from "@/features/dashboard/components/CategoryDashboard";
import { loadCatalogue, sectionOf } from "@/features/dashboard/lib/catalogue";
import { validateIdentity } from "@/features/identity/lib/auth-guard";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "General",
  description: "General tools: search, charts, diagrams, transcription, RSS and more.",
};

export default async function GeneralPage() {
  const identity = await validateIdentity();
  const { categories } = await loadCatalogue(identity.username);
  return <CategoryDashboard category={sectionOf(categories, "General")} />;
}
