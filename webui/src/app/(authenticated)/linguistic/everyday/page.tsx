import { Metadata } from "next";
import { unstable_rethrow } from "next/navigation";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { EverydayPage } from "@/features/linguistic/everyday/components/EverydayPage";
import { PhrasesFrame } from "@/features/linguistic/phrases/components/PhrasesFrame";
import { getMemoryForCurrentUser } from "@/features/linguistic/memory/store";
import { ProfileError } from "@/features/linguistic/language-profiles/lib/profiles";

export const metadata: Metadata = {
  title: "Everyday Phrases | Phrases",
  description: "Words, phrases, signs and likely replies for real places.",
};

/** Place ids already practised. Without a chosen language pair there are none. */
async function practisedPlaces(): Promise<string[]> {
  try {
    const { practice } = await getMemoryForCurrentUser();
    return practice.filter((entry) => entry.activity === "situation").map((entry) => entry.topic);
  } catch (error) {
    unstable_rethrow(error);
    // No pair yet is a normal first visit, not a fault.
    if (!(error instanceof ProfileError)) console.error("[linguistic:everyday]", error);
    return [];
  }
}

export default async function EverydayRoutePage({ searchParams }: { searchParams: Promise<{ place?: string | string[] }> }) {
  const { place } = await searchParams;
  return (
    <>
      <SetPageTitle title="Phrases" />
      <PhrasesFrame mode="everyday" description={metadata.description ?? ""}>
        <EverydayPage placeId={typeof place === "string" ? place : undefined} practised={await practisedPlaces()} />
      </PhrasesFrame>
    </>
  );
}
