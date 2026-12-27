/** Ready-made cases and the checks an AI-written case must pass. Pure. */
import type { CodeKind } from "./ciphers";

export interface Scene {
  sender: string;
  scene: string;
  message: string;
}

/** First-letter messages need one short word: every letter costs a full line. */
export const messageRule = (kind: CodeKind) =>
  kind === "first-letters" ? { min: 4, max: 8, words: 1 } : { min: 8, max: 30, words: 6 };

/** The message as the engine uses it, or null when it breaks the rules or the scene gives it away. */
export function checkScene(kind: CodeKind, { scene, sender, message }: Scene): string | null {
  const text = message.toUpperCase().replace(/[.!?,]/g, "").trim().replace(/\s+/g, " ");
  const { min, max, words } = messageRule(kind);
  const letters = text.replaceAll(" ", "").length;
  if (!/^[A-Z]+( [A-Z]+)*$/.test(text) || letters < min || letters > max || text.split(" ").length > words) return null;
  const shown = new Set(`${sender} ${scene}`.toUpperCase().split(/[^A-Z]+/));
  return text.split(" ").some((word) => word.length >= 4 && shown.has(word)) ? null : text;
}

const LONG: Scene[] = [
  { sender: "Night desk, freight terminal", scene: "A note was clipped to a shipping file that had already been closed. The clerk who filed it is off duty.", message: "HOLD THE THIRD CONTAINER" },
  { sender: "Unregistered pager", scene: "A security audit turned up this text in an old message queue. It was sent shortly before a shift change.", message: "MOVE THE MEETING TO NOON" },
  { sender: "Visitor log, annex building", scene: "Someone wrote this in the comments column, where guests normally leave nothing.", message: "DO NOT USE THE MAIN DOOR" },
  { sender: "Maintenance ticket", scene: "The ticket describes no fault. Its whole description field is the text below.", message: "BACKUP FILES LEAVE TONIGHT" },
  { sender: "Internal mail, no subject", scene: "An analyst flagged this because the sender usually writes long and chatty messages.", message: "PAYMENT ARRIVES ON FRIDAY" },
];

const SHORT: Scene[] = [
  { sender: "Shift supervisor", scene: "A routine handover report reads a little stiffly. Nothing in it needs action, which is itself odd.", message: "ABORT" },
  { sender: "Site coordinator", scene: "This daily summary was sent twice, at an unusual hour, to a short list of people.", message: "HARBOR" },
  { sender: "Duty officer", scene: "The weekly log arrived as a list of unrelated statements in no usual order.", message: "DELAY" },
  { sender: "Records assistant", scene: "A status note was added to a file that nobody has opened in months.", message: "TUNNEL" },
  { sender: "Facilities team", scene: "These updates do not match the team's normal template.", message: "SWITCH" },
];

export function readyScene(kind: CodeKind, pick: number): Scene {
  const list = kind === "first-letters" ? SHORT : LONG;
  return list[pick % list.length];
}
