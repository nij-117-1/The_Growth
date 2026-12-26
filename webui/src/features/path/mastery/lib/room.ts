/** Pure rules for the Hostile room. */
import { ROOM_ORDER, type MasteryDoc, type Room } from "../types";

export const trapTurns: readonly number[] = ROOM_ORDER.flatMap((who, index) => (who === "bluffer" ? [index] : []));

/** The browser must not learn which claim is false, or the truth, before the room ends. */
export function forClient(doc: MasteryDoc): MasteryDoc {
  const hide = (room: Room): Room => ({ id: room.id, topicId: room.topicId, turns: room.turns.map(({ who, text, answer }) => ({ who, text, answer })) });
  return { ...doc, fields: doc.fields.map((field) => (field.room ? { ...field, room: hide(field.room) } : field)) };
}
