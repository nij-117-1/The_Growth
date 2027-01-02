import { Metadata } from "next";
import { ListeningFrame } from "@/features/linguistic/listening/components/ListeningFrame";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { SoundsPage } from "@/features/linguistic/sounds/components/SoundsPage";

export const metadata: Metadata = {
  title: "Sounds and Script | Listening",
  description: "Learn the letters and sounds, and tell similar ones apart.",
};

export default function RoutePage() {
  return (
    <>
      <SetPageTitle title="Listening" />
      <ListeningFrame mode="sounds" description={metadata.description ?? ""}>
        <SoundsPage />
      </ListeningFrame>
    </>
  );
}
