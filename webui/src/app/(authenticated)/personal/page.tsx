/** Personal: the category's own menu hub, opened from the Overview card. */
import { Metadata } from "next";
import { CategoryHub } from "@/features/menu-hubs/components/CategoryHub";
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
  return <CategoryHub hubId="personal" category={sectionOf(categories, "Personal")} />;
}
