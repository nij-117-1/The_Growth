import type { Metadata } from "next";
import { ListeningFrame } from "@/features/linguistic/listening/components/ListeningFrame";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { OverheardPage } from "@/features/linguistic/overheard/components/OverheardPage";

export const metadata: Metadata = {
  title: "Overheard | Listening",
  description: "Listen to an announcement or shop talk and decide what to do.",
};

export default function OverheardRoutePage() {
  return (
    <>
      <SetPageTitle title="Listening" />
      <ListeningFrame mode="overheard" description={metadata.description ?? ""}>
        <OverheardPage />
      </ListeningFrame>
    </>
  );
}
