/**
 * Server component for a Today page: one body action, last night's sleep and water.
 * Usage: `<BodyTodayCard username={username} />`. It renders nothing if the data cannot be read.
 */
import Link from "next/link";
import { getDeviceDay } from "@/features/device-day/server";
import { readDayLogs } from "@/features/path/lib/store";
import { bodyToday } from "@/features/path/today/lib/plan";
import { nextAction, sleepHours } from "../lib/body";
import { readBody } from "../lib/store";
import { WaterButton } from "./WaterButton";

const ROW = "flex min-h-11 items-center rounded-lg text-sm underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring";

export async function BodyTodayCard({ username }: { username: string }) {
  const today = await getDeviceDay();
  const data = await Promise.all([readBody(username), readDayLogs(username)]).catch((error) => {
    console.error("[body] Could not read today's data:", error);
    return null;
  });
  if (!data) return null;
  const [doc, logs] = data;
  const action = nextAction(doc, today, bodyToday(logs, today).level);
  const night = doc.nights.find((item) => item.date === today);
  return (
    <section aria-labelledby="body-today" className="space-y-2 rounded-xl border bg-card p-4">
      <h2 id="body-today" className="font-semibold">Body today</h2>
      <Link href={action.href} className={`${ROW} font-medium`}>{action.title}</Link>
      <Link href="/wellbeing/body/sleep" className={ROW}>{night ? `Slept ${sleepHours(night)} hours` : "Log last night's sleep"}</Link>
      <WaterButton initial={doc.water.find((item) => item.date === today)?.glasses ?? 0} />
      <Link href="/wellbeing/body" className={ROW}>Open Body</Link>
    </section>
  );
}
