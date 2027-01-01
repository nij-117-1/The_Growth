# /test-yourself/mastery
Status: stays as is
Address: `/test-yourself/mastery`

## Purpose
A person opens it to find weak spots in a field and prove it topic by topic.

## What is inside
One app with five views.
- Examine: the AI examines one topic in one or more turns and gives a verdict. Topics earn proof levels. A verdict can be disputed.
- Hostile room: pressure practice. It changes no proof level.
- Territory: the field's topics and their levels.
- Mistakes: the mistake book.
- Sources: the sources of the field.
Fields can be added and removed, with their progress.

## Design
Phone: views wrap, answer box full width. Desktop: layout as today.
```
Field: [ Kubernetes ▾ ]       For Python | General
[ Examine | Hostile room | Territory | Mistakes | Sources ]
Question from the examiner
[ your answer ............................ ] [ Send ]
```
Blocks: Skill switch, Finish panel, Handoff.
Main button: send the answer.
- Empty: "Which field do you want to master?" with examples.
- Loading: "Judging your answer". The answer stays visible.
- Error: say that the answer is kept, with "Try again".
- Done: verdict, then the Finish panel.

## Flow
Pick or add a field, pick a topic, answer, read the verdict, see XP, take the next step. The app's own next-step card must not contradict the panel.

## Connections
- Comes from: the menu, `quest-board.md` (Proof quest), `skill-record.md` (trial checklist). `?topic=`, `?skill=`.
- Goes to: `review.md` or `learn-a-topic.md` with the weak topic, and `skill-record.md` for a trial.
- Reads: fields, mistake book, sources. Writes: exams, levels, learning note with the weak point.
- Log: `path:mastery:<examId>` and `path:mastery-room:<roomId>`, both `session`, Knowledge. A dispute removes the entry.

## Skill and modes
Fields are not tied to a skill, so apply the main area rule or the switch. Skill switch yes, subskill later. No Practice/Test switch. It is a Prove app for trials.
The exam becomes `measured`, judged by AI, with a difficulty from the proof level. The Hostile room stays `session`.

## Build
`../STEPS.md`: S04, S04A, W06. Guide: `../changes/remember-test.md`.

## Done when
- One exam gives one entry with a result.
- Disputing it removes the XP and updates the panel.
- An unrelated field does not raise the active skill.
- `?topic=` is accepted.

## Discussion points
- Proof levels map to difficulty from Easy upwards (suggested, not decided).
- A field may span skills (suggested, not decided). Other: tie each field to one skill.

## Decisions
