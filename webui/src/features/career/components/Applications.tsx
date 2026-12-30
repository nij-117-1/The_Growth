"use client";

import Link from "next/link";
import { useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/features/common/components/states";
import { TwoTapButton } from "@/features/path/map/components/TwoTapButton";
import { deleteCareerItemAction, saveApplicationAction } from "../actions";
import { followUpsDue } from "../lib/board";
import { pipeline } from "../lib/job-board";
import { APP_STATUS, CAREER_LIMITS, type Application, type AppStatus } from "../types";
import { SELECT } from "./Targets";
import { useSave } from "./useSave";

const EMPTY: Omit<Application, "id"> = { company: "", role: "", status: "saved", appliedOn: "", followUpOn: "", asked: "", wentWell: "", hard: "" };

const NOTES = [
  { key: "asked", label: "Questions you remember" },
  { key: "wentWell", label: "What went well" },
  { key: "hard", label: "What was hard" },
] as const;

export function Applications({ applications, today }: { applications: Application[]; today: string }) {
  const [adding, setAdding] = useState("");
  const due = new Set(followUpsDue(applications, today).map((item) => item.id));
  const addButton = (
    <Button type="button" variant="outline" className="min-h-11" onClick={() => setAdding(crypto.randomUUID())}>Add an application</Button>
  );
  return (
    <section aria-labelledby="applications" className="space-y-3">
      <h2 id="applications" className="text-lg font-semibold">Applications</h2>
      {applications.length > 0 && (
        <ul aria-label="Applications by stage" className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {pipeline(applications).map((stage) => (
            <li key={stage.status} className="rounded-lg border bg-card px-2 py-2 text-center">
              <span className="block text-lg font-semibold tabular-nums">{stage.count}</span>
              <span className="block text-xs text-muted-foreground">{stage.label}</span>
            </li>
          ))}
        </ul>
      )}
      {due.size > 0 && <p role="status" className="text-sm font-medium">{due.size} ready for a follow-up message.</p>}
      {applications.length === 0 && !adding && (
        <EmptyState icon={Send} title="No application sent yet" action={addButton}>
          Add a job you have seen, for example: Shop assistant at Greenfield Ltd, saved this week. Its stage then moves from Saved to Applied, Interview or Offer.
        </EmptyState>
      )}
      <ul className="space-y-2">
        {applications.map((item) => (
          <li key={item.id}>
            <details className="rounded-xl border bg-card px-4 py-2">
              <summary className="min-h-11 cursor-pointer py-2">
                <span className="font-semibold break-words">{item.role} at {item.company}</span>
                <span className="block text-xs text-muted-foreground">
                  {APP_STATUS[item.status]}
                  {item.followUpOn && ` · follow up ${item.followUpOn}`}
                  {due.has(item.id) && " (due)"}
                </span>
              </summary>
              <ApplicationForm key={JSON.stringify(item)} application={item} />
              {(item.asked || item.hard) && (
                <Button asChild variant="outline" className="mb-2 min-h-11">
                  <Link href={`/work/interview?application=${encodeURIComponent(item.id)}`}>Mock interview from these notes</Link>
                </Button>
              )}
            </details>
          </li>
        ))}
      </ul>
      {adding ? (
        <div className="rounded-xl border bg-card p-4">
          <ApplicationForm application={{ ...EMPTY, id: adding }} onDone={() => setAdding("")} />
        </div>
      ) : (
        applications.length > 0 && addButton
      )}
    </section>
  );
}

function ApplicationForm({ application, onDone }: { application: Application; onDone?: () => void }) {
  const [value, setValue] = useState(application);
  const [saved, setSaved] = useState(false);
  const { error, pending, run } = useSave();
  const set = (patch: Partial<Application>) => {
    setSaved(false);
    setValue({ ...value, ...patch });
  };
  const input = (key: "company" | "role" | "appliedOn" | "followUpOn", label: string, type = "text") => (
    <label className="block space-y-1 text-sm">
      <span>{label}</span>
      <Input type={type} className="h-11" required={type === "text"} maxLength={CAREER_LIMITS.short} value={value[key]} onChange={(event) => set({ [key]: event.target.value })} />
    </label>
  );
  return (
    <form
      className="space-y-3 py-2"
      onSubmit={(event) => {
        event.preventDefault();
        run(() => saveApplicationAction(value), () => { setSaved(true); onDone?.(); });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {input("role", "Job")}
        {input("company", "Company")}
        <label className="block space-y-1 text-sm">
          <span>Status</span>
          <select className={`${SELECT} w-full`} value={value.status} onChange={(event) => set({ status: event.target.value as AppStatus })}>
            {Object.entries(APP_STATUS).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </label>
        {input("appliedOn", "Applied on", "date")}
        {input("followUpOn", "Follow up on", "date")}
      </div>
      <details open={value.status === "interview"}>
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">After a real interview</summary>
        <div className="space-y-2">
          {NOTES.map((note) => (
            <label key={note.key} className="block space-y-1 text-sm">
              <span>{note.label}</span>
              <Textarea rows={3} maxLength={CAREER_LIMITS.note} value={value[note.key]} onChange={(event) => set({ [note.key]: event.target.value })} />
            </label>
          ))}
        </div>
      </details>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" className="min-h-11" disabled={pending}>{pending ? "Saving" : "Save"}</Button>
        {onDone ? (
          <Button type="button" variant="ghost" className="min-h-11" onClick={onDone}>Cancel</Button>
        ) : (
          <TwoTapButton disabled={pending} confirmLabel={`Tap again to delete ${application.role} at ${application.company}`} onConfirm={() => run(() => deleteCareerItemAction("application", application.id))}>
            Delete
          </TwoTapButton>
        )}
        {saved && <span role="status" className="text-sm">Saved.</span>}
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </form>
  );
}
