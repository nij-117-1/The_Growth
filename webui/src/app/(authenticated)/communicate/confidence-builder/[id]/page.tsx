import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ConfidenceSetPage } from "@/features/practice/confidence-builder/components/ConfidenceSetPage";

export const metadata: Metadata = {
  title: "Task set | Confidence Builder | Practice",
  description: "Small confidence tasks for one area. Start a task and rate your confidence before and after.",
};

interface ConfidenceSetRoutePageProps {
  params: Promise<{ id: string }>;
}

export default async function ConfidenceSetRoutePage({ params }: ConfidenceSetRoutePageProps) {
  const { id } = await params;
  return (
    <>
      <SetPageTitle title="Task set" />
      <ConfidenceSetPage id={id} />
    </>
  );
}
