/** The steganography record file: one per user, sets tagged with the master subject they were played in. */
import "server-only";
import { type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { addSet, inSetScope, StegoSetSchema, type StegoSet, type StoredSet } from "./record";

const NAMESPACE = "gym.stego-record";
interface RecordFile {
  sets: StoredSet[];
}
const EMPTY: RecordFile = { sets: [] };

/** Only this subject's sets, without the storage tag. A set that no longer parses is skipped, not deleted. */
function visible(file: RecordFile, scope: MasterSubjectScope): StegoSet[] {
  return file.sets
    .filter((set) => inSetScope(set, scope))
    .flatMap((set) => {
      const parsed = StegoSetSchema.safeParse(set);
      return parsed.success ? [parsed.data] : [];
    });
}

export async function listSets(owner: string, scope: MasterSubjectScope): Promise<StegoSet[]> {
  return visible(await readUserData(owner, NAMESPACE, EMPTY), scope);
}

export async function putSet(owner: string, scope: MasterSubjectScope, set: StegoSet): Promise<StegoSet[]> {
  const next = await updateUserData(owner, NAMESPACE, EMPTY, (file) => ({
    sets: addSet(file.sets, { ...set, masterSubjectId: scope.activeId }, (item) => inSetScope(item, scope)),
  }));
  return visible(next, scope);
}
