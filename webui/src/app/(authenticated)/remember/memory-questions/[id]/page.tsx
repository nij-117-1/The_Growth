import Link from "next/link";
import { Metadata } from "next";
import { HelpCircle } from "lucide-react";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { buttonVariants } from "@/components/ui/button";
import { getMemoryQuestionAction } from "@/features/learning/memory-questions/actions/crud";
import { QuestionDetail } from "@/features/learning/memory-questions/components/QuestionDetail";
import { EmptyState } from "@/features/common/components/states";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Question | Learning",
  description: "Recall a saved question, then check the answer.",
};

interface QuestionPageProps {
  params: Promise<{ id: string }>;
}

export default async function MemoryQuestionDetailPage({ params }: QuestionPageProps) {
  const { id } = await params;
  const { question, asOf } = await getMemoryQuestionAction(id);

  if (!question) {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-6">
        <SetPageTitle title="Memory" />
        <EmptyState
          icon={HelpCircle}
          title="Question not found"
          action={
            <Link href="/remember/memory-questions" className={buttonVariants({ variant: "outline" })}>
              All questions
            </Link>
          }
        >
          It may have been deleted, or it belongs to another master subject.
        </EmptyState>
      </div>
    );
  }

  return (
    <>
      <SetPageTitle title="Memory" />
      <QuestionDetail question={question} asOf={asOf} />
    </>
  );
}
