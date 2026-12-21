// src/features/practice/practice-log/lib/page-data.ts
/** Server-only entry for the route's server component. Reads the clock here, not during render. */
import "server-only";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { loadPracticeLogData } from "./data";
import type { PracticeLogData } from "../types";

export async function getPracticeLogPageData(): Promise<PracticeLogData> {
  const { username } = await validateIdentity();
  return loadPracticeLogData(username);
}
