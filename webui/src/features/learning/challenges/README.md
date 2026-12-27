# Challenge Giver (`/test-yourself/challenges`)

Purpose: practise a skill with a challenge sized to your level and time, then find out whether your answer meets it.

- Flow: form, challenges, write an answer, **Check my answer**. A passed check marks the challenge done.
- Ticked or answered challenges survive **New challenges**. The Kept tab tracks done and time spent, and exports Markdown.
- Data: one draft per master subject (`lib/store.ts`). Older drafts load with empty answers (`lib/normalise.ts`).
- Saving starts only after the draft loads, so a failed load cannot overwrite it.
- AI: `actions.ts` (`giveChallenges`, `checkChallengeAnswer`), prompts in `lib/schema.ts`. The check does not run code.
