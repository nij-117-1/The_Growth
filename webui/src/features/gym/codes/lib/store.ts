/** Per-user codebreaking progress. The username must come from validateIdentity(). */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { normalizeProgress, record, type CodeProgress, type Outcome } from "./progress";
import { addSet, normalizeRecord, type Score, type SignalRecord } from "./signals";

const NAMESPACE = "gym.codes";

export async function readCodeProgress(username: string): Promise<CodeProgress> {
  return normalizeProgress(await readUserData<unknown>(username, NAMESPACE, {}));
}

/** `counted` is false when this case was already recorded. */
export async function addOutcome(username: string, outcome: Outcome): Promise<{ progress: CodeProgress; counted: boolean }> {
  let counted = false;
  const progress = await updateUserData<unknown>(username, NAMESPACE, {}, (stored) => {
    const before = normalizeProgress(stored);
    counted = !before.done.includes(outcome.id);
    return record(before, outcome);
  });
  return { progress: progress as CodeProgress, counted };
}

const SIGNALS = "gym.codes-signals";

export async function readSignalRecord(username: string): Promise<SignalRecord> {
  return normalizeRecord(await readUserData<unknown>(username, SIGNALS, {}));
}

/** `counted` is false when this set was already recorded. */
export async function addSignalSet(username: string, id: string, result: Score): Promise<{ record: SignalRecord; counted: boolean }> {
  let counted = false;
  const record = await updateUserData<unknown>(username, SIGNALS, {}, (stored) => {
    const before = normalizeRecord(stored);
    counted = !before.done.includes(id);
    return addSet(before, id, result);
  });
  return { record: record as SignalRecord, counted };
}
