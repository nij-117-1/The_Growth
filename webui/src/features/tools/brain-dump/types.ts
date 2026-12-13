// src/features/tools/brain-dump/types.ts
// Ported from android/src/features/brain-dump/types.ts.

export interface Note {
  id: string;
  /** Optional. When empty, the first line of the body is shown instead. */
  title: string;
  body: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export type NotePatch = Partial<Pick<Note, "title" | "body" | "pinned">>;

/** Result shape returned by every server action in this feature. */
export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };
