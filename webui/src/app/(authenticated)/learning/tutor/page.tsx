import { redirect } from "next/navigation";

interface TutorRedirectPageProps {
  searchParams: Promise<{ tool?: string; session?: string }>;
}

/** The old combined Tutor page. Its tabs now have their own pages. */
export default async function TutorRedirectPage({ searchParams }: TutorRedirectPageProps) {
  const params = await searchParams;
  if (params?.tool === "chat") {
    redirect(
      params.session
        ? `/chat/tutor?session=${encodeURIComponent(params.session)}`
        : "/chat/tutor"
    );
  }
  if (params?.tool === "prompts") redirect("/learning/adaptive-tutor?tool=prompts");
  redirect("/learning/adaptive-tutor");
}
