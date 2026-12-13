import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { MessageRefinerPage } from "@/features/tools/message-refiner/components/MessageRefinerPage";

export const metadata: Metadata = {
  title: "Message Refiner | Tools",
  description: "Rewrite a draft message for the right tone, audience, and goal, with a subject line for emails.",
};

export default function MessageRefinerRoutePage() {
  return (
    <>
      <SetPageTitle title="Message Refiner" />
      <MessageRefinerPage />
    </>
  );
}
