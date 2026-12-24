# Adaptive Tutor

Why it exists: one question in, an explanation at your level out, then one question back to check you understood it.

- Route: `/learning/adaptive-tutor` (`?tool=prompts` for templates). `/learning/tutor` redirects here.
- Reply under a lesson: answer the tutor's question, or tap Explain simpler, Give an example, Go deeper. Each turn is a new version; `source_follow_up` stores the context so Regenerate works. Older versions without it still load.
- Built-in personas (`lib/personas.ts`) are always offered. Saved templates are shared by all users.
- Actions return `{ ok, data | error }`, so messages survive production builds.
