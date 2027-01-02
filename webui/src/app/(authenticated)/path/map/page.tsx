import type { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { activePath, currentStage } from "@/features/path/lib/paths";
import { readPaths } from "@/features/path/lib/store";
import { MapView } from "@/features/path/map/components/MapView";
import { SetupForm } from "@/features/path/map/components/SetupForm";
import { MyPathFrame } from "@/features/path/my-path/components/MyPathFrame";

export const dynamic = "force-dynamic";
/** An AI draft searches the web and then calls the model. */
export const maxDuration = 300;

const DESCRIPTION =
  "Map shows the stages of your path from today to the top, and the ones you have not reached yet. Tick what you have done, one step at a time. Coach circle lets someone you trust follow one of your paths.";

export const metadata: Metadata = {
  title: "Map | My Path",
  description: "Your path stages, from today to the top. Tick what you have done, one step at a time.",
};

export default async function PathMapPage() {
  const { username } = await validateIdentity();
  const doc = await readPaths(username);
  const path = activePath(doc);

  return (
    <>
      <SetPageTitle title="My Path" />
      <MyPathFrame mode="map" description={DESCRIPTION}>
        <div className={`mx-auto w-full space-y-5 ${path ? "max-w-6xl" : "max-w-2xl"}`}>
          <p className="text-sm text-muted-foreground">
            {path
              ? "Your stages from today to the top. Tick what you have done, one step at a time."
              : "Tell us where you want to go. You get the stages to get there, and you can change every one."}
          </p>
          {path ? (
            <MapView
              key={path.id}
              path={path}
              others={doc.paths.map((item) => {
                const stage = currentStage(item);
                return { id: item.id, goal: item.goal, stage: stage?.title ?? "", next: stage?.checkpoints.find((point) => !point.done) ?? null };
              })}
            />
          ) : (
            <SetupForm canCancel={false} />
          )}
        </div>
      </MyPathFrame>
    </>
  );
}
