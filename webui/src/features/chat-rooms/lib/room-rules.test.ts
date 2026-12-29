import assert from "node:assert/strict";
import { test } from "node:test";
import {
  LIMITS,
  cleanUser,
  contextMessages,
  mentionedIds,
  parseRouterChoice,
  pendingMention,
  roomDraftProblem,
  roomToMarkdown,
  routerPrompt,
  speakerSystemPrompt,
  transcriptLines,
  type Room,
  type RoomDraft,
  type RoomMessage,
} from "./room-model";

function msg(speakerId: string, text: string, mentions: string[] = [], name = speakerId): RoomMessage {
  return { id: `${speakerId}-${text}`, speakerId, speakerName: name, text, mentions, createdAt: "2026-01-01T00:00:00.000Z" };
}

const draft: RoomDraft = {
  title: "Launch plan",
  topic: "Should we launch in March?",
  mode: "router",
  turnLimit: 3,
  user: { name: "Sam", avatar: "🙂", profile: "", task: "" },
  participants: [{ id: "a", task: "" }],
};

const room: Room = {
  id: "r1",
  title: "Launch plan",
  topic: "Should we launch in March?",
  mode: "router",
  turnLimit: 3,
  user: { name: "Sam", avatar: "🙂", profile: "a founder", task: "decide" },
  participants: [
    { id: "a", name: "Sceptic", avatar: "🤖", about: "Doubts every claim.", task: "find the risks" },
    { id: "c", name: "Teacher", avatar: "🤖", about: "Explains simply.", task: "" },
  ],
  summary: "",
  summaryUpTo: 0,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

test("draft limits are reported with the field that is wrong", () => {
  const cases: [string, Partial<RoomDraft>, RegExp][] = [
    ["topic too long", { topic: "x".repeat(LIMITS.topicChars + 1) }, /topic under 500/],
    ["title too long", { title: "x".repeat(LIMITS.titleChars + 1) }, /name under 80/],
    ["unknown mode", { mode: "vote" as RoomDraft["mode"] }, /Choose how/],
    ["fractional turns", { turnLimit: 2.5 }, /whole number from 1 to 8/],
    ["too many turns", { turnLimit: LIMITS.turnLimit.max + 1 }, /from 1 to 8/],
    ["blank user name", { user: { ...draft.user, name: "   " } }, /name for this room/],
    ["user name too long", { user: { ...draft.user, name: "x".repeat(LIMITS.nameChars + 1) } }, /under 60/],
    ["user profile too long", { user: { ...draft.user, profile: "x".repeat(LIMITS.profileChars + 1) } }, /profile under 500/],
    ["user task too long", { user: { ...draft.user, task: "x".repeat(LIMITS.taskChars + 1) } }, /task under 300/],
    ["agent task too long", { participants: [{ id: "a", task: "x".repeat(LIMITS.taskChars + 1) }] }, /each agent's task/],
  ];
  for (const [label, change, pattern] of cases) {
    assert.match(roomDraftProblem({ ...draft, ...change }) ?? "", pattern, label);
  }
});

test("draft limits accept the exact boundary values", () => {
  assert.equal(roomDraftProblem({ ...draft, title: "x".repeat(LIMITS.titleChars) }), null);
  assert.equal(roomDraftProblem({ ...draft, topic: "x".repeat(LIMITS.topicChars) }), null);
  assert.equal(roomDraftProblem({ ...draft, turnLimit: LIMITS.turnLimit.min }), null);
  assert.equal(roomDraftProblem({ ...draft, turnLimit: LIMITS.turnLimit.max }), null);
  const six = Array.from({ length: LIMITS.participants }, (_, i) => ({ id: `p${i}`, task: "" }));
  assert.equal(roomDraftProblem({ ...draft, participants: six }), null);
});

test("cleanUser trims, caps, and gives a default avatar", () => {
  assert.deepEqual(cleanUser({ name: "  Sam  ", avatar: "   ", profile: " p ", task: " t " }), {
    name: "Sam",
    avatar: "🙂",
    profile: "p",
    task: "t",
  });
  const long = cleanUser({ name: "x".repeat(200), avatar: "🤖", profile: "y".repeat(900), task: "z".repeat(900) });
  assert.equal(long.name.length, LIMITS.nameChars);
  assert.equal(long.profile.length, LIMITS.profileChars);
  assert.equal(long.task.length, LIMITS.taskChars);
  assert.equal(cleanUser({ name: "Sam", avatar: "🤖🙂", profile: "", task: "" }).avatar, "🤖🙂");
});

test("mentions ignore names that are not in the room, and repeats count once", () => {
  assert.deepEqual(mentionedIds("@Stranger and @Teacher", room.participants), ["c"]);
  assert.deepEqual(mentionedIds("ask @Teacher, then @Teacher.", room.participants), ["c"]);
  assert.deepEqual(mentionedIds("@Teacher_2 is not a match", room.participants), []);
  assert.deepEqual(mentionedIds("", room.participants), []);
});

test("when two agents are named, the first unanswered one is pending", () => {
  const asked = [msg("user", "@Teacher then @Sceptic", ["c", "a"], "Sam")];
  assert.equal(pendingMention(asked), "c");
  assert.equal(pendingMention([...asked, msg("c", "Done.")]), "a");
  assert.equal(pendingMention([...asked, msg("c", "Done."), msg("a", "Done too.")]), null);
});

test("a message from an agent with no user message before it has no pending mention", () => {
  assert.equal(pendingMention([]), null);
  assert.equal(pendingMention([msg("user", "Hello, no names.", [], "Sam")]), null);
});

test("router answers accept trimmed quotes and reject ids of other rooms", () => {
  assert.equal(parseRouterChoice("'c'", room.participants), "c");
  assert.equal(parseRouterChoice("user.", room.participants), "user");
  assert.equal(parseRouterChoice("", room.participants), null);
  assert.equal(parseRouterChoice("room-starter-facilitator", room.participants), null);
});

test("the router sees only the newest messages and one line per agent", () => {
  const messages = Array.from({ length: LIMITS.routerMessages + 2 }, (_, i) => msg("c", `line ${i}`, [], "Teacher"));
  const prompt = routerPrompt(room, messages, "a");
  assert.equal(prompt.includes("line 0"), false);
  assert.equal(prompt.includes(`line ${LIMITS.routerMessages + 1}`), true);
  assert.match(prompt, /- c \| Teacher/);
  assert.match(prompt, /Last speaker: a/);
  assert.match(prompt, /Topic: Should we launch in March\?/);
  assert.match(prompt, /"user"/);
});

test("the router prompt says so when the room is empty", () => {
  const prompt = routerPrompt({ ...room, topic: "" }, [], null);
  assert.match(prompt, /Topic: \(none\)/);
  assert.match(prompt, /Last speaker: none/);
  assert.match(prompt, /Recent messages:\n\(none yet\)/);
});

test("an agent's system prompt has its own instructions, its task, and the others but not itself", () => {
  const prompt = speakerSystemPrompt({ id: "a", name: "Sceptic", instructions: "  Be sharp.  " }, room, "");
  assert.ok(prompt.startsWith("Be sharp."));
  assert.match(prompt, /You are Sceptic in a group chat room/);
  assert.match(prompt, /Your task in this room: find the risks/);
  assert.match(prompt, /- Teacher: Explains simply\./);
  const others = prompt.split("The other agents:")[1]?.split("\n\n")[0] ?? "";
  assert.equal(others.includes("Sceptic"), false);
  assert.match(prompt, /Sam \(the user\): a founder\. They want: decide\./);
  assert.equal(prompt.includes("Earlier in this room"), false);
});

test("an agent's system prompt includes the summary only when there is one", () => {
  const withSummary = speakerSystemPrompt({ id: "c", name: "Teacher", instructions: "Teach." }, room, "Agreed: launch in March.");
  assert.match(withSummary, /Earlier in this room \(a summary, not the full text\):\nAgreed: launch in March\./);
  const noTask = speakerSystemPrompt({ id: "c", name: "Teacher", instructions: "Teach." }, room, "");
  assert.equal(noTask.includes("Your task in this room"), false);
  assert.match(noTask, /- Sceptic: Doubts every claim\. \(their task: find the risks\)/);
});

test("contextMessages handles a summary point past the end of the list", () => {
  const few = [msg("a", "one"), msg("a", "two")];
  assert.deepEqual(contextMessages(few, 5), []);
  assert.deepEqual(contextMessages(few, -1), few);
  assert.deepEqual(contextMessages([], 0), []);
});

test("transcripts and downloads name the user with the (the user) tag only in transcripts", () => {
  const messages = [msg("user", "Hi", [], "Sam"), msg("c", "Hello", [], "Teacher")];
  assert.equal(transcriptLines(messages, room.user), "Sam (the user): Hi\n\nTeacher: Hello");
  const markdown = roomToMarkdown(room, messages);
  assert.match(markdown, /^# Launch plan\n\nTopic: Should we launch in March\?\n\nParticipants: Sam, Sceptic, Teacher\n\n/);
  assert.match(markdown, /\*\*Sam:\*\* Hi\n\n\*\*Teacher:\*\* Hello\n$/);
});

test("a room with no topic or messages still gives a valid Markdown file", () => {
  const markdown = roomToMarkdown({ ...room, topic: "" }, []);
  assert.equal(markdown, "# Launch plan\n\nParticipants: Sam, Sceptic, Teacher\n\n\n");
});
