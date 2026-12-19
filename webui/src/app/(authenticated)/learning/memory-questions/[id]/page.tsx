import Link from "next/link";
import { Metadata } from "next";
import { HelpCircle } from "lucide-react";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { buttonVariants } from "@/components/ui/button";
import { getMemoryQuestionAction } from "@/features/learning/memory-questions/actions/crud";
import { QuestionDetail } from "@/features/learning/memory-questions/components/QuestionDetail";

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
        <SetPageTitle title="Question Bank" />
        <div className="flex flex-col items-center gap-2 rounded-lg border bg-card p-8 text-center">
          <HelpCircle className="size-8 text-muted-foreground" aria-hidden />
          <p className="font-semibold">Question not found</p>
          <p className="text-sm text-muted-foreground">It may have been deleted.</p>
          <Link href="/learning/memory-questions" className={buttonVariants({ variant: "outline" })}>
            All questions
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <SetPageTitle title="Question" />
      <QuestionDetail question={question} asOf={asOf} />
    </>
  );
}
