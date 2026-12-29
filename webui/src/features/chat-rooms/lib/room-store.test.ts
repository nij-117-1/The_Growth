import assert from "node:assert/strict";
import { test } from "node:test";
import { addRoom, appendRoomMessage, getRoom, listRoomMessages, listRooms, removeRoom, saveRoomSummary, updateRoom } from "./room-store";
import type { Room, RoomMessage } from "./room-model";

function makeRoom(id: string, updatedAt: string, title = `Room ${id}`): Room {
  return {
    id,
    title,
    topic: "Should we launch in March?",
    mode: "router",
    turnLimit: 3,
    user: { name: "Sam", avatar: "🙂", profile: "", task: "" },
    participants: [{ id: "room-starter-facilitator", name: "Facilitator", avatar: "🧭", about: "", task: "" }],
    summary: "",
    summaryUpTo: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt,
  };
}

function makeMessage(id: string, text: string, createdAt: string): RoomMessage {
  return { id, speakerId: "user", speakerName: "Sam", text, mentions: [], createdAt };
}

test("a new user has no rooms and no messages", async () => {
  assert.deepEqual(await listRooms("store-new-user"), []);
  assert.equal(await getRoom("store-new-user", "00000000-0000-4000-8000-000000000001"), undefined);
  assert.deepEqual(await listRoomMessages("store-new-user", "00000000-0000-4000-8000-000000000001"), []);
});

test("rooms are listed newest change first", async () => {
  const user = "store-order-user";
  await addRoom(user, makeRoom("r-old", "2026-01-01T10:00:00.000Z"));
  await addRoom(user, makeRoom("r-new", "2026-03-01T10:00:00.000Z"));
  await addRoom(user, makeRoom("r-mid", "2026-02-01T10:00:00.000Z"));
  assert.deepEqual(
    (await listRooms(user)).map((r) => r.id),
    ["r-new", "r-mid", "r-old"],
  );
});

test("one user's rooms and messages are invisible to another user", async () => {
  const alice = "store-alice";
  const bob = "store-bob";
  const roomId = "11111111-1111-4111-8111-111111111111";
  await addRoom(alice, makeRoom(roomId, "2026-01-01T10:00:00.000Z"));
  await appendRoomMessage(alice, roomId, makeMessage("m1", "Private to Alice", "2026-01-01T10:05:00.000Z"));

  assert.deepEqual(await listRooms(bob), []);
  assert.equal(await getRoom(bob, roomId), undefined);
  assert.deepEqual(await listRoomMessages(bob, roomId), []);
  assert.equal(await updateRoom(bob, roomId, (r) => ({ ...r, title: "Hijacked" })), undefined);
  assert.equal(await removeRoom(bob, roomId), false);

  // Bob's attempts changed nothing for Alice.
  assert.equal((await getRoom(alice, roomId))?.title, "Room 11111111-1111-4111-8111-111111111111");
  assert.equal((await listRoomMessages(alice, roomId)).length, 1);
});

test("a message bumps the room's last-changed time to the message time", async () => {
  const user = "store-bump-user";
  const roomId = "22222222-2222-4222-8222-222222222222";
  await addRoom(user, makeRoom(roomId, "2026-01-01T10:00:00.000Z"));
  await appendRoomMessage(user, roomId, makeMessage("m1", "First", "2026-01-05T09:00:00.000Z"));
  await appendRoomMessage(user, roomId, makeMessage("m2", "Second", "2026-01-05T09:01:00.000Z"));

  const room = await getRoom(user, roomId);
  assert.equal(room?.updatedAt, "2026-01-05T09:01:00.000Z");
  assert.deepEqual(
    (await listRoomMessages(user, roomId)).map((m) => m.text),
    ["First", "Second"],
  );
});

test("updateRoom changes only the named room and returns it", async () => {
  const user = "store-update-user";
  await addRoom(user, makeRoom("u-a", "2026-01-01T10:00:00.000Z", "Alpha"));
  await addRoom(user, makeRoom("u-b", "2026-01-02T10:00:00.000Z", "Beta"));

  const updated = await updateRoom(user, "u-a", (r) => ({ ...r, title: "Alpha 2", turnLimit: 5 }));
  assert.equal(updated?.title, "Alpha 2");
  assert.equal((await getRoom(user, "u-a"))?.turnLimit, 5);
  assert.equal((await getRoom(user, "u-b"))?.title, "Beta");
  assert.equal(await updateRoom(user, "missing-id", (r) => r), undefined);
});

test("removeRoom reports missing rooms and clears a removed room's messages", async () => {
  const user = "store-remove-user";
  const roomId = "33333333-3333-4333-8333-333333333333";
  await addRoom(user, makeRoom(roomId, "2026-01-01T10:00:00.000Z"));
  await appendRoomMessage(user, roomId, makeMessage("m1", "Bye", "2026-01-01T11:00:00.000Z"));

  assert.equal(await removeRoom(user, "not-a-room"), false);
  assert.equal(await removeRoom(user, roomId), true);
  assert.equal(await getRoom(user, roomId), undefined);
  assert.deepEqual(await listRoomMessages(user, roomId), []);
  assert.equal(await removeRoom(user, roomId), false);
});

test("a summary is saved only when the summary point has not moved", async () => {
  const user = "store-summary-user";
  const roomId = "44444444-4444-4444-8444-444444444444";
  await addRoom(user, makeRoom(roomId, "2026-01-01T10:00:00.000Z"));

  await saveRoomSummary(user, roomId, "First summary", 10, 0);
  let room = await getRoom(user, roomId);
  assert.equal(room?.summary, "First summary");
  assert.equal(room?.summaryUpTo, 10);

  // A stale writer that expected point 0 must not overwrite the newer summary.
  await saveRoomSummary(user, roomId, "Stale summary", 5, 0);
  room = await getRoom(user, roomId);
  assert.equal(room?.summary, "First summary");
  assert.equal(room?.summaryUpTo, 10);

  await saveRoomSummary(user, roomId, "Second summary", 20, 10);
  assert.equal((await getRoom(user, roomId))?.summaryUpTo, 20);
});

test("a damaged owner's data file is refused instead of being overwritten", async () => {
  const user = "store-bad-user-data";
  const { promises: fs } = await import("node:fs");
  const path = await import("node:path");
  const { dataLocationFromEnv } = await import("@/lib/data-dir");
  const file = path.join(dataLocationFromEnv("USER_DATA_DIR", "user-data"), user, "chat-rooms.json");
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, "{not json", "utf8");

  await assert.rejects(() => listRooms(user));
  await assert.rejects(() => addRoom(user, makeRoom("x", "2026-01-01T10:00:00.000Z")));
  assert.equal(await fs.readFile(file, "utf8"), "{not json");
});

test("usernames that could escape the user's folder are rejected", async () => {
  for (const bad of ["../other", "a/b", "..", ""]) {
    await assert.rejects(() => listRooms(bad), /Invalid username/, `username ${JSON.stringify(bad)}`);
  }
});
