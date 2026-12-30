/** The bias record file: one per user, rounds tagged with the master subject they were played in. */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { BiasRoundSchema, inRecordScope, upsertRound, type BiasRound, type StoredRound } from "./record";

const NAMESPACE = "practice.bias-record";
interface RecordFile {
  rounds: StoredRound[];
}
const EMPTY: RecordFile = { rounds: [] };

/** Only this subject's rounds, without the storage tag. A round that no longer parses is skipped, not deleted. */
function visible(file: RecordFile, scope: MasterSubjectScope): BiasRound[] {
  return file.rounds
    .filter((round) => inRecordScope(round, scope))
    .flatMap((round) => {
      const parsed = BiasRoundSchema.safeParse(round);
      return parsed.success ? [parsed.data] : [];
    });
}

export async function listRounds(owner: string, scope: MasterSubjectScope): Promise<BiasRound[]> {
  return visible(await readUserData(owner, NAMESPACE, EMPTY), scope);
}

export async function putRound(owner: string, scope: MasterSubjectScope, round: BiasRound): Promise<BiasRound[]> {
  const next = await updateUserData(owner, NAMESPACE, EMPTY, (file) => ({
    rounds: upsertRound(file.rounds, { ...round, masterSubjectId: scope.activeId }, (item) =>
      inRecordScope(item, scope),
    ),
  }));
  return visible(next, scope);
}

export async function removeRound(owner: string, scope: MasterSubjectScope, id: string): Promise<BiasRound[]> {
  const next = await updateUserData(owner, NAMESPACE, EMPTY, (file) => ({
    rounds: file.rounds.filter((item) => item.id !== id || !inRecordScope(item, scope)),
  }));
  return visible(next, scope);
}
