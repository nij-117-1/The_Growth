"use client";

/** Three characters pressure the person on one topic, aloud if wanted, then a debrief. */
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { ListenButton, VoiceTextarea, useVoiceStatus } from "@/features/voice";
import { speak, stopSpeaking } from "@/features/voice/lib/speaker";
import { closeRoomAction, disputeRoomAction, leaveRoomAction, openRoomAction, roomAnswerAction } from "../room-actions";
import { CAST, LIMITS, OUTCOME_LABELS, ROOM_ORDER, type Field } from "../types";
import { ConfirmButton } from "./ConfirmButton";
import type { Run } from "./MasteryApp";

export function HostileRoom({ field, run, busy, active }: { field: Field; run: Run; busy: boolean; active: boolean }) {
  const [topicId, setTopicId] = useState("");
  const [draft, setDraft] = useState("");
  const [aloud, setAloud] = useState(false);
  const { tts } = useVoiceStatus();
  const speechId = useId();
  const { room, report } = field;
  const current = room?.turns[room.turns.length - 1];
  const waiting = current && !current.answer ? current : null;
  const line = waiting?.text ?? "";
  const rate = waiting ? CAST[waiting.who].rate : 1;

  useEffect(() => {
    if (!aloud || !active || !line) return;
    void speak(speechId, line, { serverVoice: tts, rate });
    return () => stopSpeaking();
  }, [aloud, active, line, rate, speechId, tts]);

  const titleOf = (id: string) => field.topics.find((topic) => topic.id === id)?.title ?? "";
  const open = () => run("Gathering the room…", () => openRoomAction(field.id, topicId || null), () => setDraft(""));

  const aloudToggle = (
    <label className="flex min-h-11 items-center gap-2 text-sm">
      <input type="checkbox" className="size-5" checked={aloud} onChange={(event) => setAloud(event.target.checked)} />
      Speak each line aloud
    </label>
  );

  if (room && current) {
    const turn = room.turns.length;
    const answered = room.turns.filter((item) => item.answer).length;
    const send = () => {
      if (busy || !draft.trim()) return;
      stopSpeaking();
      run("They are reacting…", () => roomAnswerAction(field.id, room.id, turn, draft), () => setDraft(""));
    };
    const close = () => run("Writing your debrief…", () => closeRoomAction(field.id, room.id));
    return (
      <section aria-labelledby="room-heading" className="mx-auto w-full max-w-3xl space-y-4">
        <header className="space-y-1">
          <h2 id="room-heading" className="text-lg font-semibold break-words">{titleOf(room.topicId)}</h2>
          <p className="text-sm text-muted-foreground">Turn {turn} of {ROOM_ORDER.length}. The confident one is not always wrong.</p>
          {aloudToggle}
        </header>
        <ol className="space-y-2">
          {room.turns.map((item, index) => (
            <li key={index} className="space-y-2">
              <div className="rounded-xl border bg-card p-3 text-sm">
                <p className="text-xs font-semibold">{CAST[item.who].name} (AI)</p>
                <p className="break-words whitespace-pre-wrap">{item.text}</p>
                <ListenButton text={item.text} label={`${CAST[item.who].name}, turn ${index + 1}`} rate={CAST[item.who].rate} />
              </div>
              {item.answer && <p className="ml-6 rounded-xl border bg-accent p-3 text-sm break-words whitespace-pre-wrap text-accent-foreground">{item.answer}</p>}
            </li>
          ))}
        </ol>
        {waiting && (
          <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); send(); }}>
            <label className="block space-y-1 font-medium">
              Your reply
              <VoiceTextarea
                value={draft}
                maxLength={LIMITS.answer}
                readOnly={busy}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                    event.preventDefault();
                    send();
                  }
                }}
                placeholder="Stay calm. Say what you know, and what you would need to check."
                className="min-h-28 text-base"
              />
            </label>
            <Button type="submit" className="h-11" disabled={busy || !draft.trim()}>Reply</Button>
          </form>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant={waiting ? "outline" : "default"} className="h-11" disabled={busy || answered === 0} onClick={close}>
            {waiting ? "End now and debrief" : "Get my debrief"}
          </Button>
          <ConfirmButton label="Leave room" confirm="Tap again to discard this room" disabled={busy} onConfirm={() => run("Leaving…", () => leaveRoomAction(field.id))} />
        </div>
      </section>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      {report && (
        <section aria-labelledby="debrief-heading" className="space-y-3 rounded-xl border bg-card p-4 text-sm break-words">
          <h2 id="debrief-heading" className="text-base font-semibold">Debrief: {titleOf(report.topicId)}</h2>
          <p className="text-xs text-muted-foreground">Written by AI, which can be wrong. Proof levels do not change here.</p>
          <dl className="space-y-2">
            {report.people.map((person) => (
              <div key={person.who}>
                <dt className="font-semibold">{CAST[person.who].name}: {OUTCOME_LABELS[person.outcome]}</dt>
                <dd>{person.note}</dd>
              </div>
            ))}
            <div><dt className="font-semibold">Your manner</dt><dd>{report.manner}</dd></div>
            <div><dt className="font-semibold">Practise next</dt><dd>{report.next}</dd></div>
          </dl>
          {report.claims.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-semibold">What the confident one claimed (check before you repeat it)</h3>
              <ul className="space-y-2">
                {report.claims.map((claim, index) => (
                  <li key={index} className="rounded-lg border bg-muted p-3">
                    <p>“{claim.claim}” was <strong>{claim.isTrue ? "true" : "false"}</strong>.</p>
                    <p>{claim.truth}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p role="status">
            {report.disputed
              ? "You disputed this debrief. Its mistakes were removed."
              : `${report.missIds.length} added to your mistake book.`}
          </p>
          {!report.disputed && report.missIds.length > 0 && (
            <ConfirmButton label="I disagree" confirm="Tap again to remove these mistakes" disabled={busy} onConfirm={() => run("Removing…", () => disputeRoomAction(field.id, report.roomId))} />
          )}
        </section>
      )}

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <p className="text-sm">{ROOM_ORDER.length} turns with three AI characters. Best after you have taken a few exams on the topic.</p>
        <ul className="space-y-1 text-sm">
          {Object.values(CAST).map((person) => (
            <li key={person.name}><span className="font-semibold">{person.name}</span> {person.about}.</li>
          ))}
        </ul>
        {field.topics.length === 0 ? (
          <p className="text-sm text-muted-foreground">Add topics in Territory first.</p>
        ) : (
          <>
            <label className="block space-y-1 text-sm font-medium">
              Topic
              <select value={topicId} onChange={(event) => setTopicId(event.target.value)} className="h-11 w-full rounded-lg border bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <option value="">My weakest spot</option>
                {field.topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.title}</option>)}
              </select>
            </label>
            {aloudToggle}
            <Button type="button" className="h-11" disabled={busy} onClick={open}>Enter the room</Button>
          </>
        )}
      </section>
    </div>
  );
}
