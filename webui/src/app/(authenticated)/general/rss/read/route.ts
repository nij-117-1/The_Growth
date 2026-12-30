// Saves which RSS articles the signed-in user has read. A plain route (not a Server
// Action) so the browser can send it with keepalive and it is not queued behind other
// actions. The owner always comes from validateIdentity(); keys are checked with Zod.
import { NextResponse } from "next/server";
import { z } from "zod";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { MAX_KEY_LENGTH } from "@/features/utilities/rss/lib/read-state";
import { recordReadKeys } from "@/features/utilities/rss/lib/read-store";

const BodySchema = z.object({
  keys: z.array(z.string().min(1).max(MAX_KEY_LENGTH)).min(1).max(500),
});

export async function POST(request: Request) {
  // Only the app's own pages may write here. Browsers send Sec-Fetch-Site on every request.
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  const { username } = await validateIdentity();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Could not read the request." }, { status: 400 });
  }
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Could not mark those articles as read." }, { status: 400 });
  }
  await recordReadKeys(username, parsed.data.keys);
  return new NextResponse(null, { status: 204 });
}
