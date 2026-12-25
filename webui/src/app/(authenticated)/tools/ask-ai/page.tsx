import type { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { AskAi } from "@/features/practical/ask-ai/AskAi";

export const metadata: Metadata = { title: "Ask AI well | Tools", description: "Practise asking an AI and checking its answer." };

export default function Page() {
  return (
    <>
      <SetPageTitle title="" />
      <AskAi />
    </>
  );
}
