import { redirect } from "next/navigation";
import { explainerTools } from "@/features/learning/lib/explainer-tools";

interface ExplainerIndexPageProps {
  searchParams: Promise<{ tool?: string }>;
}

/**
 * /learning/explainer used to hold every tool in one tabbed page. Each tool now has its own
 * page, so this route forwards to the right one. Old `?tool=` links still work.
 */
export default async function ExplainerIndexPage({ searchParams }: ExplainerIndexPageProps) {
  const { tool } = await searchParams;
  const match = explainerTools.find((item) => item.id === tool);
  redirect(match ? match.href : explainerTools[0].href);
}
