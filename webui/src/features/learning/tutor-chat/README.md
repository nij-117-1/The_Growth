# Tutor Chat

Why it exists: learn one topic over many turns, with a tutor that remembers the conversation and leaves you revision notes (key concepts) under each reply.

- Route: `/chat/tutor` (`?session=<id>`); `/learning/tutor-chat` redirects there.
- Empty chats offer openers; the latest reply offers Simpler, Example, Quiz me. Unsent text is kept per session in sessionStorage.
- Stored shape is unchanged: `breakdowns[n]` belongs to the n-th assistant message.
- Actions return `{ ok, data | error }`. The model call is in `lib/tutor-turn.ts` (server-only).
