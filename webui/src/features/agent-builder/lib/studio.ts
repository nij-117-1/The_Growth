// src/features/agent-builder/lib/studio.ts
/**
 * Versioned library store for the Prompt Studio and Skill Studio (DATA_DIR/prompts.json,
 * DATA_DIR/skills.json). A save or restore appends a new version, so older text is
 * kept. Names are unique within each library. Server only.
 */

import { randomUUID } from "node:crypto";
import { dataFile, readJsonFile, updateJsonFile } from "./json-store";
import {
  latestVersion,
  type StudioBody,
  type StudioField,
  type StudioItem,
  type StudioResult,
} from "./studio-config";

export const MAX_TEXT_LENGTH = 100_000;
const NOTE_LIMIT = 200;

type Update = { data: StudioItem[]; result: StudioResult };

export function createStudio(
  fileName: string,
  label: string,
  fields: StudioField[],
  validate: (body: StudioBody) => string | null,
) {
  const file = dataFile(fileName);
  const keys = fields.map((field) => field.key);

  function clean(raw: StudioBody): StudioBody {
    return Object.fromEntries(keys.map((key) => [key, (raw[key] ?? "").trim()]));
  }

  function nameOf(item: StudioItem) {
    return latestVersion(item).body.name ?? "";
  }

  function nameTaken(items: StudioItem[], name: string, exceptId: string) {
    const lower = name.toLowerCase();
    return items.some((item) => item.id !== exceptId && nameOf(item).toLowerCase() === lower);
  }

  function appendVersion(items: StudioItem[], id: string, body: StudioBody, note: string): Update {
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) return { data: items, result: { ok: false, error: `This ${label} no longer exists.` } };
    const item = items[index];
    const last = latestVersion(item);
    if (keys.every((key) => last.body[key] === body[key])) {
      return { data: items, result: { ok: false, error: "No changes to save." } };
    }
    if (nameTaken(items, body.name, id)) {
      return { data: items, result: { ok: false, error: `Another ${label} is already named "${body.name}".` } };
    }
    const now = new Date().toISOString();
    const updated: StudioItem = {
      ...item,
      updatedAt: now,
      versions: [...item.versions, { version: last.version + 1, note: note.trim().slice(0, NOTE_LIMIT), createdAt: now, body }],
    };
    return { data: items.map((entry, i) => (i === index ? updated : entry)), result: { ok: true, id } };
  }

  return {
    async list(): Promise<StudioItem[]> {
      const items = await readJsonFile<StudioItem[]>(file, []);
      return items.sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
    },

    async get(id: string): Promise<StudioItem | undefined> {
      return (await readJsonFile<StudioItem[]>(file, [])).find((item) => item.id === id);
    },

    async create(raw: StudioBody): Promise<StudioResult> {
      const body = clean(raw);
      const problem = validate(body);
      if (problem) return { ok: false, error: problem };

      return updateJsonFile<StudioItem[], StudioResult>(file, [], (items) => {
        if (nameTaken(items, body.name, "")) {
          return { data: items, result: { ok: false, error: `A ${label} named "${body.name}" already exists.` } };
        }
        const now = new Date().toISOString();
        const item: StudioItem = {
          id: randomUUID(),
          createdAt: now,
          updatedAt: now,
          versions: [{ version: 1, note: "Created", createdAt: now, body }],
        };
        return { data: [...items, item], result: { ok: true, id: item.id } };
      });
    },

    async save(id: string, raw: StudioBody, note: string): Promise<StudioResult> {
      const body = clean(raw);
      const problem = validate(body);
      if (problem) return { ok: false, error: problem };
      return updateJsonFile<StudioItem[], StudioResult>(file, [], (items) => appendVersion(items, id, body, note));
    },

    /** Makes an older version the newest one. The history keeps every version. */
    async restore(id: string, version: number): Promise<StudioResult> {
      return updateJsonFile<StudioItem[], StudioResult>(file, [], (items) => {
        const source = items.find((item) => item.id === id)?.versions.find((entry) => entry.version === version);
        if (!source) return { data: items, result: { ok: false, error: `Version ${version} was not found.` } };
        return appendVersion(items, id, source.body, `Restored from v${version}`);
      });
    },

    async remove(id: string): Promise<void> {
      await updateJsonFile<StudioItem[], void>(file, [], (items) => ({
        data: items.filter((item) => item.id !== id),
        result: undefined,
      }));
    },
  };
}
