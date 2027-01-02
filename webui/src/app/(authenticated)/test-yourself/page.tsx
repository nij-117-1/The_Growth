/** Test yourself: the category's own menu hub, opened from the dashboard card. */
import { Metadata } from "next";
import { CategoryHub } from "@/features/menu-hubs/components/CategoryHub";
import { loadCatalogue, sectionOf } from "@/features/dashboard/lib/catalogue";
import { validateIdentity } from "@/features/identity/lib/auth-guard";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Test yourself",
  description: "Test yourself apps: multiple choice, grading, challenges and scores.",
};

export default async function TestYourselfPage() {
  const identity = await validateIdentity();
  const { categories } = await loadCatalogue(identity.username);
  return <CategoryHub hubId="test-yourself" category={sectionOf(categories, "Test yourself")} />;
}
