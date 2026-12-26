/** The default boxes on a skill board, and its notes folder. Client-safe and pure. */
export const BOXES = ["tasks", "notes", "motivation"] as const;
export type Box = (typeof BOXES)[number];
export const BOX_TITLES: Record<Box, string> = { tasks: "Tasks", notes: "Notes", motivation: "Motivation" };

export const isBox = (value: unknown): value is Box => BOXES.includes(value as Box);

/** Every box shows unless the user removed it, so only the removed ones are saved. */
export interface BoardSettings {
  hidden: Box[];
  /** Set when the first note is made. Kept, so renaming the skill does not lose its notes. */
  notesFolder?: string;
}

export function normalizeBoards(raw: unknown): Record<string, BoardSettings> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return Object.fromEntries(
    Object.entries(raw).map(([id, value]) => {
      const board = (value ?? {}) as Partial<BoardSettings>;
      const hidden = Array.isArray(board.hidden) ? [...new Set(board.hidden.filter(isBox))] : [];
      const notesFolder = typeof board.notesFolder === "string" && board.notesFolder ? board.notesFolder : undefined;
      return [id, { hidden, ...(notesFolder ? { notesFolder } : {}) }];
    }),
  );
}

/** The project a skill's tasks belong to in the main Tasks app. */
export const skillProjectId = (subjectId: string) => `skill-${subjectId}`;

/** A skill name as one safe folder name. */
export function folderName(skillName: string): string {
  const safe = skillName.replace(/[\\/\x00-\x1f<>:"|?*]/g, "-").replace(/^[.\s]+/, "").slice(0, 100).trim();
  return safe || "Skill";
}
