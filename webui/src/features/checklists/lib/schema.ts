/** Input and stored-data schemas for checklists. Pure: no server imports. */
import { z } from "zod";
import { LIMITS, type Checklist, type ChecklistStore, type Item, type Section, type Subsection } from "./model";

const id = z.string().min(1).max(64);
const title = z.string().trim().min(1).max(LIMITS.titleLength);
const label = z.string().trim().min(1).max(LIMITS.labelLength);

export const checklistChange = z.discriminatedUnion("type", [
  z.object({ type: z.literal("add-list"), title }),
  z.object({ type: z.literal("rename-list"), list: id, title }),
  z.object({ type: z.literal("remove-list"), list: id }),
  z.object({ type: z.literal("restart"), list: id }),
  z.object({ type: z.literal("add-section"), list: id, title }),
  z.object({ type: z.literal("remove-section"), list: id, section: id }),
  z.object({ type: z.literal("add-subsection"), list: id, section: id, title }),
  z.object({ type: z.literal("remove-subsection"), list: id, subsection: id }),
  z.object({ type: z.literal("add-item"), list: id, group: id, label }),
  z.object({ type: z.literal("toggle-item"), list: id, item: id, done: z.boolean() }),
  z.object({ type: z.literal("remove-item"), list: id, item: id }),
]);
export type ChecklistChange = z.infer<typeof checklistChange>;

const item: z.ZodType<Item> = z.object({ id, label, done: z.boolean() });
const subsection: z.ZodType<Subsection> = z.object({
  id,
  title,
  items: z.array(item).max(LIMITS.itemsPerGroup),
});
const section: z.ZodType<Section> = z.object({
  id,
  title,
  items: z.array(item).max(LIMITS.itemsPerGroup),
  subsections: z.array(subsection).max(LIMITS.subsections),
});
const checklist: z.ZodType<Checklist> = z.object({
  id,
  title,
  run: id,
  finished: z.number().int().min(0),
  sections: z.array(section).max(LIMITS.sections),
});

/** What is read back from the saved file. Anything else means the file is damaged. */
export const storedStore: z.ZodType<ChecklistStore> = z.object({
  lists: z.array(checklist).max(LIMITS.lists),
});
