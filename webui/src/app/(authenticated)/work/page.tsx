/** Work and money: the category's own menu hub, opened from the dashboard card. */
import { Metadata } from "next";
import { CategoryHub } from "@/features/menu-hubs/components/CategoryHub";
import { loadCatalogue, sectionOf } from "@/features/dashboard/lib/catalogue";
import { validateIdentity } from "@/features/identity/lib/auth-guard";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Work and money",
  description: "Work and money apps: career, projects and interview practice.",
};

export default async function WorkPage() {
  const identity = await validateIdentity();
  const { categories } = await loadCatalogue(identity.username);
  return <CategoryHub hubId="work" category={sectionOf(categories, "Work and money")} />;
}
