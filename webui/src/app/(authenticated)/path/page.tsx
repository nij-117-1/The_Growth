// Adopted design (design-lab, 2026-12-30). Differs on purpose: the no-path start points first to "Set my goal" (the one goal form at /start, which creates the path), with the path map as a second step; the no-stage state gives a real checkpoint example. Same access check, same data reads and the same session component.
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DeviceDaySync } from "@/features/device-day/DeviceDaySync";
import { getDeviceDay } from "@/features/device-day/server";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { activePath, currentStage } from "@/features/path/lib/paths";
import { readDayLogs, readPaths } from "@/features/path/lib/store";
import { TodaySession } from "@/features/path/today/components/TodaySession";
import { bodyToday, defaultMinutes, nextCheckpoint, phaseFor, weekOf } from "@/features/path/today/lib/plan";
import { readToday } from "@/features/path/today/lib/store";
import { PACKS } from "@/features/path/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Today | My Path" };

const CARD = "rounded-xl border bg-card p-4";
const ROW =
  "flex min-h-11 items-center justify-between gap-2 rounded-lg px-2 py-2 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring";

function Shell({ children, intro, today }: { children: React.ReactNode; intro: string; today: string }) {
  return (
    <>
      <SetPageTitle title="" />
      <DeviceDaySync day={today} />
      <div className="mx-auto w-full max-w-6xl space-y-4">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Today&apos;s Training</h1>
          <p className="text-sm break-words text-muted-foreground">{intro}</p>
        </header>
        {children}
      </div>
    </>
  );
}

export default async function PathTodayPage() {
  const { username } = await validateIdentity();
  const today = await getDeviceDay();
  const [doc, saved, logs] = await Promise.all([
    readPaths(username).catch((error) => {
      console.error("[path/today] Could not read paths:", error);
      return null;
    }),
    readToday(username).catch((error) => {
      console.error("[path/today] Could not read finished sessions:", error);
      return null;
    }),
    readDayLogs(username).catch((error) => {
      console.error("[path/today] Could not read body logs:", error);
      return null;
    }),
  ]);

  if (!doc) {
    return (
      <Shell today={today} intro="One clear session for today.">
        <div role="alert" className={`${CARD} space-y-3`}>
          <p>Your path could not be loaded. Nothing was lost or changed.</p>
          <Button asChild className="min-h-11">
            <Link href="/path" prefetch={false}>Try again</Link>
          </Button>
        </div>
      </Shell>
    );
  }

  const path = activePath(doc);
  if (!path) {
    return (
      <Shell today={today} intro="From where you are now to the top of your field, one day at a time.">
        <section aria-labelledby="path-start" className={`${CARD} max-w-2xl space-y-4 sm:p-6`}>
          <div className="space-y-1">
            <h2 id="path-start" className="text-lg font-semibold">Start with your goal</h2>
            <p className="text-sm text-muted-foreground">
              Say it in one line, for example &ldquo;{PACKS.medicine.example}&rdquo;. Setting it takes about two minutes.
            </p>
          </div>
          <ol className="list-decimal space-y-1 pl-5">
            <li>Set your goal and how many minutes a day you can give it.</li>
            <li>Add the stages between here and there on your path map.</li>
            <li>Come back here for one clear session each day.</li>
          </ol>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Button asChild size="lg" className="min-h-11">
              <Link href="/start">
                Set my goal
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </section>
      </Shell>
    );
  }

  const stage = currentStage(path);
  const checkpoint = nextCheckpoint(stage);
  const done = saved?.done ?? [];
  const week = weekOf(done, today);
  const trained = week.filter((day) => day.trained).length;
  const ticked = stage?.checkpoints.filter((item) => item.done).length ?? 0;
  const body = bodyToday(logs ?? [], today);
  const links = [
    { href: "/communicate/real-situations", label: "Practise a real situation" },
    { href: "/path/recovery", label: body.level === "unknown" ? "Say how you feel today" : "Body and recovery" },
    { href: "/test-yourself/scores", label: "Add a score" },
  ];

  return (
    <Shell today={today} intro={`Your goal: ${path.goal}`}>
      {(!saved || !logs) && (
        <p role="alert" className="text-sm text-destructive">
          {!saved ? "Your finished sessions could not be loaded. " : ""}
          {!logs ? "Your body check could not be loaded, so today's session ignores it." : ""}
        </p>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <TodaySession
            key={path.id}
            pathId={path.id}
            pack={path.pack}
            safety={PACKS[path.pack].safety}
            checkpoint={checkpoint && { id: checkpoint.id, text: checkpoint.text }}
            hasCheckpoints={Boolean(stage?.checkpoints.length)}
            phase={checkpoint ? phaseFor(done, checkpoint.id, today) : "learn"}
            body={body}
            today={today}
            defaultMinutes={defaultMinutes(path.hoursPerWeek)}
            doneToday={done.some((item) => item.date === today && item.pathId === path.id && item.checkpointId === checkpoint?.id)}
            trainedToday={done.some((item) => item.date === today)}
            detail={saved?.detail ?? null}
          />
        </div>

        <div className="min-w-0 space-y-4">
          <section aria-labelledby="today-stage" className={`${CARD} space-y-2`}>
            <h2 id="today-stage" className="font-semibold">Where you are</h2>
            {stage ? (
              <>
                <p className="break-words">{stage.title}</p>
                <p className="text-sm text-muted-foreground">{ticked} of {stage.checkpoints.length} checkpoints ticked</p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No stages yet.</p>
            )}
            {path.aiDrafted && <p className="text-sm text-muted-foreground">These stages are an AI draft. Please check them.</p>}
            <Link href="/path/map" className={`${ROW} -mx-2`}>
              See the whole path
              <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
          </section>

          {saved && (
            <section aria-labelledby="today-week" className={`${CARD} space-y-3`}>
              <h2 id="today-week" className="font-semibold">This week</h2>
              <p className="text-sm text-muted-foreground">
                {trained === 0 ? "No sessions marked yet this week." : `Trained on ${trained} ${trained === 1 ? "day" : "days"}.`}
              </p>
              <ul className="grid grid-cols-7 gap-1 text-center">
                {week.map((day) => (
                  <li key={day.date} className="space-y-1">
                    <span aria-hidden="true" className={`block text-xs ${day.isToday ? "font-bold" : "text-muted-foreground"}`}>
                      {day.letter}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`mx-auto flex size-8 items-center justify-center rounded-full border ${day.trained ? "border-primary bg-primary text-primary-foreground" : ""} ${day.isToday ? "ring-2 ring-ring" : ""}`}
                    >
                      {day.trained && <Check className="size-4" />}
                    </span>
                    <span className="sr-only">
                      {day.name}{day.isToday ? ", today" : ""}: {day.trained ? "trained" : "no session"}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <nav aria-label="Also today" className={`${CARD} space-y-1`}>
            <h2 className="font-semibold">Also today</h2>
            <ul>
              {links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={`${ROW} -mx-2`}>
                    {link.label}
                    <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </Shell>
  );
}
