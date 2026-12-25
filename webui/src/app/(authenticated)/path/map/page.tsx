import type { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { activePath, currentStage } from "@/features/path/lib/paths";
import { readPaths } from "@/features/path/lib/store";
import { MapView } from "@/features/path/map/components/MapView";
import { SetupForm } from "@/features/path/map/components/SetupForm";

export const dynamic = "force-dynamic";
/** An AI draft searches the web and then calls the model. */
export const maxDuration = 300;

export const metadata: Metadata = { title: "Path map | My Path" };

export default async function PathMapPage() {
  const { username } = await validateIdentity();
  const doc = await readPaths(username);
  const path = activePath(doc);

  return (
    <>
      <SetPageTitle title="" />
      <div className={`mx-auto w-full space-y-4 ${path ? "max-w-6xl" : "max-w-2xl"}`}>
        <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Path map</h1>
          <p className="text-sm text-muted-foreground">
            {path ? "Your stages from today to the top. Tick what you have done." : "Tell us where you want to go. You get the stages to get there, and you can change every one."}
          </p>
        </header>
        {path ? (
          <MapView key={path.id} path={path} others={doc.paths.map((item) => {
              const stage = currentStage(item);
              return { id: item.id, goal: item.goal, stage: stage?.title ?? "", next: stage?.checkpoints.find((point) => !point.done) ?? null };
            })} />
        ) : (
          <SetupForm canCancel={false} />
        )}
      </div>
    </>
  );
}
