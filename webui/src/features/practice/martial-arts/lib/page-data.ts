/** Server-only entry for the route's server component. Reads the clock here, not during render. */
import "server-only";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import type { MartialArtsData } from "../types";
import { loadMartialArtsData } from "./data";

export async function getMartialArtsPageData(): Promise<MartialArtsData> {
  const { username } = await validateIdentity();
  return loadMartialArtsData(username);
}
