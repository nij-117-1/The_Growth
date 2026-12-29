/**
 * Tests for the Reminders server actions: owner scoping (one user never sees or changes another
 * user's reminders), the list limit, input checks, saving toggles and deletes, and the alert feed.
 *
 * The signed-in user comes from the session cookie, which does not exist outside a request, so the
 * identity lookup is replaced with a stub. Everything else in the action chain runs for real, with
 * DATA_DIR set to a temp folder by the runner. Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/tools/reminders/actions.test.ts
 */
import { before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { writeUserData } from "@/features/user-data/lib/user-data-store";
import type { Reminder } from "./types";
import { MAX_REMINDERS, REMINDERS_NAMESPACE } from "./lib/validate";

let signedInAs = "reminders-alice";

let actions: typeof import("./actions");
before(async () => {
  const guard = (await import("@/features/identity/lib/auth-guard")) as unknown as { validateIdentity: unknown };
  guard.validateIdentity = async () => ({ username: signedInAs, email: "", groups: [], mustChangePassword: false });
  actions = await import("./actions");
});

function validBody(name = "Stretch") {
  return { name, every: "2", unit: "hours", windowStart: "09:00", windowEnd: "21:00", weekdays: [1, 2, 3, 4, 5] };
}

function stored(id: string, overrides: Partial<Reminder> = {}): Reminder {
  return {
    id,
    name: `Reminder ${id}`,
    every: 1,
    unit: "days",
    windowStart: "09:00",
    windowEnd: "21:00",
    weekdays: [1],
    enabled: true,
    createdAt: "2026-03-02T00:00:00.000Z",
    ...overrides,
  };
}

describe("addReminderAction", () => {
  test("adds a reminder for the signed-in user and returns the full list", async () => {
    signedInAs = "reminders-add-ok";
    await writeUserData(signedInAs, REMINDERS_NAMESPACE, []);
    const result = await actions.addReminderAction(validBody("Water"));
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.data.length, 1);
    const [added] = result.data;
    assert.equal(added.name, "Water");
    assert.equal(added.enabled, true);
    assert.equal(typeof added.id, "string");
    assert.notEqual(added.id, "");
    assert.ok(!Number.isNaN(Date.parse(added.createdAt)));
  });

  test("assigns a new id each time", async () => {
    signedInAs = "reminders-add-ids";
    await writeUserData(signedInAs, REMINDERS_NAMESPACE, []);
    const first = await actions.addReminderAction(validBody("One"));
    const second = await actions.addReminderAction(validBody("Two"));
    assert.equal(first.ok && second.ok, true);
    if (!first.ok || !second.ok) return;
    assert.notEqual(second.data[1].id, first.data[0].id);
  });

  const invalid: [string, unknown, string][] = [
    ["not an object", "reminder", "Invalid reminder."],
    ["unknown unit", { ...validBody(), unit: "weeks" }, "Invalid reminder."],
    ["blank name", validBody("   "), "Give the reminder a name."],
    ["repeat above the unit limit", { ...validBody(), unit: "minutes", every: "4" }, "Repeat every 5 to 1440 minutes."],
    ["no weekdays", { ...validBody(), weekdays: [] }, "Pick at least one day."],
  ];
  for (const [name, body, error] of invalid) {
    test(`rejects ${name} and stores nothing`, async () => {
      signedInAs = `reminders-invalid-${name.replace(/\W+/g, "-")}`;
      await writeUserData(signedInAs, REMINDERS_NAMESPACE, []);
      assert.deepEqual(await actions.addReminderAction(body), { ok: false, error });
      const after = await actions.getAlertSourcesAction();
      assert.equal(after.ok && after.data.reminders.length, 0);
    });
  }

  test("refuses the 21st reminder and keeps the 20 that exist", async () => {
    signedInAs = "reminders-limit";
    const full = Array.from({ length: MAX_REMINDERS }, (_, i) => stored(`full-${i}`));
    await writeUserData(signedInAs, REMINDERS_NAMESPACE, full);
    const result = await actions.addReminderAction(validBody("Extra"));
    assert.equal(result.ok, false);
    assert.match(!result.ok ? result.error : "", /limit of 20 reminders/);
    const alerts = await actions.getAlertSourcesAction();
    assert.equal(alerts.ok && alerts.data.reminders.length, MAX_REMINDERS);
  });
});

describe("saveRemindersAction", () => {
  test("saves a list and returns the normalised copy", async () => {
    signedInAs = "reminders-save";
    const result = await actions.saveRemindersAction([stored("a"), { id: "" }, stored("b", { name: "  padded  " })]);
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.deepEqual(result.data.map((r) => r.id), ["a", "b"]);
    assert.equal(result.data[1].name, "padded");
  });

  test("caps the saved list at the maximum", async () => {
    signedInAs = "reminders-save-cap";
    const many = Array.from({ length: MAX_REMINDERS + 5 }, (_, i) => stored(`cap-${i}`));
    const result = await actions.saveRemindersAction(many);
    assert.equal(result.ok && result.data.length, MAX_REMINDERS);
  });

  test("a non-array input saves an empty list", async () => {
    signedInAs = "reminders-save-empty";
    const result = await actions.saveRemindersAction({ not: "a list" });
    assert.deepEqual(result, { ok: true, data: [] });
  });

  test("turning a reminder off removes it from the alert feed", async () => {
    signedInAs = "reminders-toggle";
    await actions.saveRemindersAction([stored("on"), stored("off")]);
    await actions.saveRemindersAction([stored("on"), stored("off", { enabled: false })]);
    const alerts = await actions.getAlertSourcesAction();
    assert.equal(alerts.ok && alerts.data.reminders.map((r) => r.id).join(","), "on");
  });
});

describe("owner scoping", () => {
  test("another user cannot see reminders from a different account", async () => {
    signedInAs = "reminders-owner-a";
    await actions.saveRemindersAction([stored("a-only")]);

    signedInAs = "reminders-owner-b";
    const bob = await actions.getAlertSourcesAction();
    assert.equal(bob.ok && bob.data.reminders.length, 0);
  });

  test("saving as one user does not change another user's list", async () => {
    signedInAs = "reminders-owner-c";
    await actions.saveRemindersAction([stored("c-1")]);

    signedInAs = "reminders-owner-d";
    await actions.saveRemindersAction([stored("d-1"), stored("d-2")]);

    signedInAs = "reminders-owner-c";
    const alerts = await actions.getAlertSourcesAction();
    assert.deepEqual(alerts.ok ? alerts.data.reminders.map((r) => r.id) : [], ["c-1"]);
  });
});

describe("getAlertSourcesAction", () => {
  test("empty for a new user", async () => {
    signedInAs = "reminders-alerts-new";
    const result = await actions.getAlertSourcesAction();
    assert.deepEqual(result, { ok: true, data: { reminders: [], countdowns: [] } });
  });
});

describe("per-reminder actions keep other tabs' changes", () => {
  test("a remove from a stale tab keeps a reminder another tab just added", async () => {
    signedInAs = "reminders-stale-tab";
    await writeUserData(signedInAs, REMINDERS_NAMESPACE, [stored("a"), stored("b")]);
    // Another tab adds "c" after this tab loaded its list.
    await writeUserData(signedInAs, REMINDERS_NAMESPACE, [stored("a"), stored("b"), stored("c")]);
    const result = await actions.removeReminderAction("b");
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.deepEqual(result.data.map((r) => r.id), ["a", "c"]);
  });

  test("toggling one reminder leaves the others exactly as stored", async () => {
    signedInAs = "reminders-toggle";
    await writeUserData(signedInAs, REMINDERS_NAMESPACE, [stored("a"), stored("b")]);
    const result = await actions.toggleReminderAction("a");
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.data.find((r) => r.id === "a")?.enabled, false);
    assert.equal(result.data.find((r) => r.id === "b")?.enabled, true);
  });

  test("an unknown id is refused and nothing is written", async () => {
    signedInAs = "reminders-unknown";
    await writeUserData(signedInAs, REMINDERS_NAMESPACE, [stored("a")]);
    const result = await actions.removeReminderAction("missing");
    assert.deepEqual(result, { ok: false, error: "That reminder no longer exists. Refresh the page." });
    const after = await actions.toggleReminderAction("a");
    assert.equal(after.ok, true);
    if (after.ok) assert.equal(after.data.length, 1);
  });

  test("an update keeps the id and creation day, and an invalid change is refused", async () => {
    signedInAs = "reminders-update";
    await writeUserData(signedInAs, REMINDERS_NAMESPACE, [stored("a", { createdAt: "2026-03-02T00:00:00.000Z" })]);
    const ok = await actions.updateReminderAction("a", { name: "Renamed" });
    assert.equal(ok.ok, true);
    if (ok.ok) {
      assert.equal(ok.data[0].name, "Renamed");
      assert.equal(ok.data[0].id, "a");
      assert.equal(ok.data[0].createdAt, "2026-03-02T00:00:00.000Z");
    }
    const bad = await actions.updateReminderAction("a", { name: "" });
    assert.equal(bad.ok, false);
    const still = await actions.toggleReminderAction("a");
    if (still.ok) assert.equal(still.data[0].name, "Renamed");
  });
});
