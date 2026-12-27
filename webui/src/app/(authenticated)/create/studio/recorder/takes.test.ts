/** Checks that recordings are kept per signed-in person in the browser (IndexedDB), using a small in-memory stand-in. */
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { deleteTake, listTakes, saveTake, type Take } from "@/features/gym/studio/lib/takes";

type Store = Map<string, unknown>;
interface FakeRequest {
  result: unknown;
  error: unknown;
  onsuccess?: () => void;
  onerror?: () => void;
  onupgradeneeded?: () => void;
}

const databases = new Map<string, Map<string, Store>>();
let failOpen = false;

const done = (work: () => unknown): FakeRequest => ({ result: work(), error: null });

function fakeOpen(name: string): FakeRequest {
  const req: FakeRequest = { result: undefined, error: null };
  setTimeout(() => {
    if (failOpen) {
      req.error = new Error("open blocked");
      req.onerror?.();
      return;
    }
    const isNew = !databases.has(name);
    if (isNew) databases.set(name, new Map());
    const stores = databases.get(name) ?? new Map<string, Store>();
    req.result = {
      createObjectStore: (store: string) => stores.set(store, new Map()),
      transaction: (store: string) => {
        const data = stores.get(store) ?? new Map<string, unknown>();
        const transaction = {
          error: null as unknown,
          oncomplete: null as null | (() => void),
          onabort: null as null | (() => void),
          objectStore: () => ({
            getAll: () => done(() => [...data.values()]),
            put: (value: { id: string }) => done(() => data.set(value.id, value)),
            delete: (key: string) => done(() => data.delete(key)),
          }),
        };
        setTimeout(() => transaction.oncomplete?.(), 0);
        return transaction;
      },
      close: () => undefined,
    };
    if (isNew) req.onupgradeneeded?.();
    req.onsuccess?.();
  });
  return req;
}

const take = (id: string, owner: string, at: string): Take => ({ id, owner, at, blob: new Blob(["audio"]) });
const idsOf = (list: Take[]) => list.map((item) => item.id);

describe("recorder: takes are per person", () => {
  beforeEach(() => {
    databases.clear();
    failOpen = false;
    Object.assign(globalThis, { indexedDB: { open: fakeOpen } });
  });

  it("returns only this person's takes, oldest first", async () => {
    await saveTake(take("t1", "alice", "2026-01-02T10:00:00.000Z"));
    await saveTake(take("t2", "bob", "2026-01-01T10:00:00.000Z"));
    await saveTake(take("t3", "alice", "2026-01-01T09:00:00.000Z"));
    assert.deepEqual(idsOf(await listTakes("alice")), ["t3", "t1"]);
    assert.deepEqual(idsOf(await listTakes("bob")), ["t2"]);
  });

  it("gives an empty list when the person has no takes", async () => {
    assert.deepEqual(await listTakes("carol"), []);
    await saveTake(take("t1", "alice", "2026-01-02T10:00:00.000Z"));
    assert.deepEqual(await listTakes("carol"), []);
  });

  it("deletes only the take asked for", async () => {
    await saveTake(take("t1", "alice", "2026-01-02T10:00:00.000Z"));
    await saveTake(take("t3", "alice", "2026-01-01T09:00:00.000Z"));
    await saveTake(take("t2", "bob", "2026-01-01T10:00:00.000Z"));
    await deleteTake("t1");
    assert.deepEqual(idsOf(await listTakes("alice")), ["t3"]);
    assert.deepEqual(idsOf(await listTakes("bob")), ["t2"]);
  });

  it("rejects when the browser cannot open the store (the page shows its error message)", async () => {
    failOpen = true;
    await assert.rejects(listTakes("alice"));
  });
});
