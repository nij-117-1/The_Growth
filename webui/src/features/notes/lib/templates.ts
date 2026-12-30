// src/features/notes/lib/templates.ts
/** Starting points offered when no note is open. */

export interface NoteTemplate {
  id: string;
  name: string;
  hint: string;
  /** One line of a filled-in note, so the start screen shows what the template turns into. */
  example: string;
  body: (today: string) => string;
}

export const NOTE_TEMPLATES: NoteTemplate[] = [
  {
    id: "meeting",
    name: "Meeting notes",
    hint: "Who, what was said, what happens next",
    example: "Sam, Priya · Decided: launch on Friday · Next: send the agenda",
    body: (today) => `**Date:** ${today}\n\n**People:** \n\n## Notes\n\n- \n\n## Decisions\n\n- \n\n## Next steps\n\n- [ ] \n`,
  },
  {
    id: "todo",
    name: "To-do list",
    hint: "Boxes you can tick, also shown in Tasks",
    example: "☑ Book dentist · ☐ Renew passport",
    body: () => "## Today\n\n- [ ] \n\n## Later\n\n- [ ] \n",
  },
  {
    id: "idea",
    name: "Idea",
    hint: "Catch it before it slips away",
    example: "A reading corner by the window · First step: measure it",
    body: () => "## The idea\n\n\n## Why it matters\n\n\n## First step\n\n- [ ] \n\n#idea\n",
  },
];
