import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { SetupForm } from "@/features/path/map/components/SetupForm";
import { MyPathFrame } from "@/features/path/my-path/components/MyPathFrame";

export const dynamic = "force-dynamic";
/** An AI draft searches the web and then calls the model. */
export const maxDuration = 300;

const DESCRIPTION =
  "Making a new path adds it beside your others. Your other paths stay as they are. You can change every stage of the new one.";

export const metadata: Metadata = {
  title: "New path | My Path",
  description: "Make a new path with its stages to get there. Your other paths stay as they are.",
};

export default async function NewPathPage() {
  await validateIdentity();
  return (
    <>
      <SetPageTitle title="My Path" />
      <MyPathFrame mode="map" description={DESCRIPTION}>
        <div className="mx-auto w-full max-w-2xl space-y-5">
          <header className="space-y-1">
            <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
              <Plus className="size-5" aria-hidden />
              New path
            </h2>
            <p className="text-sm text-muted-foreground">Your other paths stay as they are.</p>
          </header>
          <SetupForm canCancel />
        </div>
      </MyPathFrame>
    </>
  );
}
