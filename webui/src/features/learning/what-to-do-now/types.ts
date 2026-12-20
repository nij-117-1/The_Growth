// src/features/learning/what-to-do-now/types.ts

export interface WhatToDoNowFormValues {
  goals: string;
  dateTime: string;
  situation: string;
  extraInfo: string;
}

export interface NextAction {
  action: string;
  goal: string;
  reason: string;
  minutes: number | null;
  done: boolean;
}

export interface WhatToDoNowResult {
  timeContext: string;
  doNow: NextAction[];
  avoid: string[];
  nextCheckpoint: string;
  /** ISO time the plan was generated. Optional: plans saved before this field have none. */
  generatedAt?: string;
  /** The form values the plan was generated from, used to show when the inputs have changed since. */
  basis?: WhatToDoNowFormValues;
}

export interface WhatToDoNowDraft {
  form: WhatToDoNowFormValues;
  result: WhatToDoNowResult | null;
  masterSubjectId?: string;
}

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };
