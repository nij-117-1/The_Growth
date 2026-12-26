/** Hostile room actions. Practice only: it fills the mistake book but never changes proof levels. */
"use server";

import { randomInt, randomUUID } from "node:crypto";
import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import { pickTopic } from "./lib/mastery";
import { answerText, changeField, id, NO_AI, Problem, readField, run } from "./lib/action-helpers";
import { trapTurns } from "./lib/room";
import { debrief, speakLine } from "./lib/room-ai";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { LIMITS, ROOM_ORDER, type CastId, type Field, type MasteryResponse, type Miss, type RoomReport } from "./types";

const STALE = "This room changed in another tab. Reload the page.";

export async function openRoomAction(fieldId: string, topicId: string | null): Promise<MasteryResponse> {
  return run(async (username) => {
    const field = await readField(username, fieldId);
    const topic = topicId ? field.topics.find((item) => item.id === id.parse(topicId)) : pickTopic(field.topics, field.misses, dateKey(new Date()));
    if (!topic) return { ok: false, error: "Add a topic first." };
    const trap = trapTurns[randomInt(trapTurns.length)];
    const who = ROOM_ORDER[0];
    const line = await speakLine(field, topic, who, [], trap === 0);
    if (!line) return { ok: false, error: NO_AI };
    return changeField(username, field.id, (current) => ({
      ...current,
      room: { id: randomUUID(), topicId: topic.id, trap, turns: [{ who, ...line, answer: "" }] },
      report: null,
    }));
  });
}

/** Saves an answer and brings in the next person. After the last one, the debrief follows. */
export async function roomAnswerAction(fieldId: string, roomId: string, turn: number, input: string): Promise<MasteryResponse> {
  return run(async (username) => {
    const text = answerText.parse(input);
    const field = await readField(username, fieldId);
    const room = field.room;
    if (!room || room.id !== roomId || room.turns.length !== turn || room.turns[turn - 1].answer) return { ok: false, error: STALE };
    const topic = field.topics.find((item) => item.id === room.topicId);
    if (!topic) return { ok: false, error: STALE };
    const turns = room.turns.map((item, i) => (i === turn - 1 ? { ...item, answer: text } : item));
    const save = (next: typeof turns) =>
      changeField(username, field.id, (current) => {
        const open = current.room;
        if (!open || open.id !== room.id || open.turns.length !== turn || open.turns[turn - 1].answer) throw new Problem(STALE);
        return { ...current, room: { ...room, turns: next } };
      });

    // The last answer is saved first, so a failed debrief can be asked for again.
    if (turn === ROOM_ORDER.length) return save(turns);

    const who = ROOM_ORDER[turn];
    const line = await speakLine(field, topic, who, turns, room.trap === turn);
    if (!line) return { ok: false, error: NO_AI };
    return save([...turns, { who, ...line, answer: "" }]);
  });
}

export async function closeRoomAction(fieldId: string, roomId: string): Promise<MasteryResponse> {
  return run(async (username) => {
    const field = await readField(username, fieldId);
    const room = field.room;
    if (!room || room.id !== roomId) return { ok: false, error: STALE };
    const topic = field.topics.find((item) => item.id === room.topicId);
    const answered = room.turns.filter((turn) => turn.answer);
    if (!topic || !answered.length) return { ok: false, error: "Answer at least once before the debrief." };
    const data = await debrief(field, topic, answered);
    if (!data) return { ok: false, error: NO_AI };
    const today = dateKey(new Date());
    const clip = (value: string) => value.trim().slice(0, LIMITS.text);

    const response = await changeField(username, field.id, (current: Field) => {
      if (current.room?.id !== room.id) throw new Problem(STALE);
      const added: Miss[] = data.misses
        .filter((miss) => miss.wrong.trim() && miss.right.trim())
        .slice(0, 3)
        .map((miss) => ({ id: randomUUID(), topicId: topic.id, wrong: clip(miss.wrong), right: clip(miss.right), sure: false, day: today, fixedDay: null }));
      const report: RoomReport = {
        roomId: room.id,
        topicId: topic.id,
        people: (["sceptic", "bluffer", "beginner"] as CastId[]).flatMap((who) => {
          const person = data[who];
          return person && answered.some((turn) => turn.who === who) ? [{ who, outcome: person.outcome, note: clip(person.note) }] : [];
        }),
        manner: clip(data.manner),
        next: clip(data.next),
        claims: answered.flatMap((turn) => (turn.claim ? [turn.claim] : [])),
        missIds: added.map((miss) => miss.id),
        disputed: false,
      };
      return { ...current, misses: [...added, ...current.misses].slice(0, LIMITS.misses), room: null, report };
    });
    await recordActivity(username, [
      { key: `path:mastery-room:${room.id}`, day: today, at: new Date().toISOString(), source: "path", area: "knowledge", proof: "session", label: "Hostile room" },
    ]);
    return response;
  });
}

export async function leaveRoomAction(fieldId: string): Promise<MasteryResponse> {
  return run((username) => changeField(username, id.parse(fieldId), (field) => ({ ...field, room: null, report: null })));
}

/** The person says the debrief got it wrong: its mistakes leave the mistake book. */
export async function disputeRoomAction(fieldId: string, roomId: string): Promise<MasteryResponse> {
  return run(async (username) => {
    const fid = id.parse(fieldId);
    // The room was counted in the activity log when it closed. Take that back only if this dispute really changes it.
    const before = await readField(username, fid);
    const counted = before.report?.roomId === roomId && !before.report.disputed;
    const response = await changeField(username, fid, (field) => {
      const report = field.report;
      if (!report || report.roomId !== roomId || report.disputed) return field;
      return { ...field, misses: field.misses.filter((miss) => !report.missIds.includes(miss.id)), report: { ...report, disputed: true } };
    });
    if (counted) await removeActivity(username, [`path:mastery-room:${roomId}`]);
    return response;
  });
}
