import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ReplyPage } from "@/features/linguistic/reply/components/ReplyPage";

export const metadata: Metadata = {
  title: "Reply Helper | Linguistic",
  description: "Understand a message or form and answer it.",
};

export default function ReplyRoutePage() {
  return (
    <>
      <SetPageTitle title="Reply Helper" />
      <ReplyPage />
    </>
  );
}
