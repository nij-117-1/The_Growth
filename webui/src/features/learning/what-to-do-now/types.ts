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
}

export interface WhatToDoNowDraft {
  form: WhatToDoNowFormValues;
  result: WhatToDoNowResult | null;
  masterSubjectId?: string;
}

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };
