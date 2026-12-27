import type { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { activePath } from "@/features/path/lib/paths";
import { readPaths } from "@/features/path/lib/store";
import { Situations } from "@/features/path/situations/components/Situations";
import { visibleFor } from "@/features/path/situations/lib/situations";
import { readSaved } from "@/features/path/situations/lib/store";

export const metadata: Metadata = { title: "Real situations | Communicate" };

export default async function SituationsPage() {
  const { username } = await validateIdentity();
  const [doc, saved] = await Promise.all([readPaths(username), readSaved(username).catch(() => null)]);
  const path = activePath(doc);
  return (
    <>
      <SetPageTitle title="" />
      <Situations
        path={path ? { pack: path.pack, field: path.field, goal: path.goal } : null}
        initialSaved={visibleFor(saved ?? [], doc.activeId, doc.paths.map((item) => item.id))}
        savedFailed={saved === null}
      />
    </>
  );
}
