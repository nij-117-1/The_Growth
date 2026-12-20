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
        ? `/learning/tutor-chat?session=${encodeURIComponent(params.session)}`
        : "/learning/tutor-chat"
    );
  }
  if (params?.tool === "prompts") redirect("/learning/adaptive-tutor?tool=prompts");
  redirect("/learning/adaptive-tutor");
}
