/** Server-only entry for the route's server component. Reads the clock here, not during render. */
import "server-only";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import type { TaskData } from "../types";
import { loadTaskData } from "./data";

export async function getDailyTaskPageData(): Promise<TaskData> {
  const { username } = await validateIdentity();
  return loadTaskData(username);
}
