/** Personal: the category's own dashboard, opened from the Overview card. */
import { Metadata } from "next";
import { CategoryDashboard } from "@/features/dashboard/components/CategoryDashboard";
import { loadCatalogue, sectionOf } from "@/features/dashboard/lib/catalogue";
import { validateIdentity } from "@/features/identity/lib/auth-guard";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Personal",
  description: "Personal apps for yourself: feelings, body, food, notes, money and more.",
};

export default async function PersonalPage() {
  const identity = await validateIdentity();
  const { categories } = await loadCatalogue(identity.username);
  return <CategoryDashboard category={sectionOf(categories, "Personal")} />;
}
