import type { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { currentMasterSubject } from "@/features/master-subject/lib/context";
import { MasteryApp } from "@/features/path/mastery/components/MasteryApp";
import { forClient } from "@/features/path/mastery/lib/room";
import { readMastery } from "@/features/path/mastery/lib/store";
import { activePath } from "@/features/path/lib/paths";
import { readPaths } from "@/features/path/lib/store";
import { dateKey } from "@/features/tools/tasks/lib/dates";

export const metadata: Metadata = { title: "Mastery | My Path" };

export default async function MasteryPage() {
  const { username } = await validateIdentity();
  const [doc, paths, subject] = await Promise.all([readMastery(username), readPaths(username).catch(() => null), currentMasterSubject()]);
  const suggestion = (paths && activePath(paths)?.field) || subject?.name || "";
  return (
    <>
      <SetPageTitle title="" />
      <MasteryApp initial={forClient(doc)} suggestion={suggestion.slice(0, 80)} today={dateKey(new Date())} />
    </>
  );
}
