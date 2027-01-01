# Visual Feedback: data

## 1. Saved critiques (server)

- **Name in code:** user-data namespace `visual-feedback` (`webui/src/features/practice/visual-feedback/lib/store.ts`).
- **Storage:** the per-person JSON store (`USER_DATA_DIR`, or `DATA_DIR/user-data`), one file per person, one list of critiques for every master subject.
- **Owner key:** the signed-in username. Each critique also carries the id of the master subject it was made under.
- **Scope:** only the active subject's critiques are listed. Another subject's critiques are kept unchanged on every write.
- **Cap:** 200 critiques per subject (`MAX_ENTRIES`). When a new one is added, the oldest of that subject is dropped. Other subjects are not affected.
- **Write frequency:** once per successful critique (only when a subject is active), and once per delete.
- **Photo:** **not stored.** The photo is sent to the model for one request and then discarded by the app.

**Fields of one critique (`VisualFeedbackEntry`)**

- `id`: text. Random id made on the server. Required.
- `masterSubjectId`: text. The subject it was made under. Set on save. Optional in the type, set whenever a subject is active.
- `createdAt`: text, ISO date-time. Required.
- `skill`: text, up to 120 characters. What the photo shows, as the person typed it. Required.
- `focus`: text, up to 400 characters. The question the person asked, or empty. Optional.
- `level`: one of "beginner", "some", "intermediate", "advanced". The person's stated level (defaults from the subject profile). Required.
- `kind`: the subject kind at the time ("knowledge", "creative", "physical", or "mixed"). Required.
- `rubricId`: "creative", "physical", or "generic". The kind of photo the person picked. Required.
- `overall`: text. The model's description of what it sees. Required.
- `criteria`: one item per criterion of the rubric, in the rubric's order, each with:
  - `key`: text, the criterion key (for example "proportion").
  - `label`: text, the label shown (for example "Proportion").
  - `observation`: text, what the model sees for that criterion.
  - `rating`: whole number, 1 to 5.
- `strengths`: up to three texts.
- `fixes`: up to two texts, most important first.
- `drill`: text. One practice drill for the next session.
- `cannotTell`: text. What a photo cannot show for this skill.
- `sinceLast`: text, optional. Only when there was an earlier critique for the same skill and kind: how the earlier fixes show in this photo.
- `thumbnail`: text, optional. A small JPEG as a data address, at most 9000 characters, kept only if the person ticked "Keep a tiny thumbnail".

**Example**

Example (made-up values, shortened):

```
{
  "id": "4e0b8d7c-6a2f-4c19-b3e5-9d1a7f2c8e33",
  "masterSubjectId": "subject-example-3",
  "createdAt": "2027-01-02T16:20:00.000Z",
  "skill": "Figure drawing",
  "focus": "Is the head too big?",
  "level": "some",
  "kind": "creative",
  "rubricId": "creative",
  "overall": "A standing figure in pencil, with the weight on one leg.",
  "criteria": [
    { "key": "proportion", "label": "Proportion", "observation": "The head is slightly large.", "rating": 3 },
    { "key": "composition", "label": "Composition", "observation": "The figure sits low in the frame.", "rating": 3 }
  ],
  "strengths": ["The line is confident."],
  "fixes": ["Push the head line higher so the figure fills more of the frame."],
  "drill": "Five one-minute gestures of the same pose.",
  "cannotTell": "A photo cannot show the colour of the paper or the pressure of the pencil.",
  "thumbnail": null
}
```

**Who sets each field:** the person sets `skill`, `focus`, `level`, and `rubricId` (through the form) and whether to keep a thumbnail. The app sets `id`, `masterSubjectId`, `createdAt`, `kind`, and the rubric order of `criteria`. The AI model writes `overall`, the criterion observations and ratings, `strengths`, `fixes`, `drill`, `cannotTell`, and `sinceLast`.

## 2. Limits on the text sent in

- Skill name: up to 120 characters (`SKILL_MAX`). Longer names are refused with `Keep "what the image shows" under 120 characters.`.
- Question: up to 400 characters (`FOCUS_MAX`). Longer text is refused with "Keep the feedback request under 400 characters.".
- Thumbnail: a valid small JPEG data address only, at most 9000 characters. Anything else is dropped (not stored).

## 3. Previous attempt (read, not stored)

- For the same skill name (letters and spacing normalised) and the same kind of photo, the newest earlier critique is read and its fixes and drill are sent with the new photo. Nothing is written for this step.

## Lifecycle

- **Created:** when a critique is made and a subject is active. Without a subject, the critique is shown but not saved.
- **Changed:** not changed after saving. Regenerating a critique makes a new one.
- **Deleted:** through the history's two-tap Delete. The entry is removed from the person's list; nothing is kept for undo.
- **Exported:** the result's copy and download (Markdown). Made from the critique's fields; the thumbnail is not part of the text.
- **Old records:** the oldest beyond 200 per subject are dropped when a new one is added.

## Links to other apps' data

- Uses the active master subject from the Learn page; the subject's level and kind set the defaults.
- Not linked to the activity log by this page's code (checked in the actions).
