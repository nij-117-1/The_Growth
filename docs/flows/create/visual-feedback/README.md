# Visual Feedback (`/create/visual-feedback`)

## Summary

Visual Feedback is a second pair of eyes on practice. The person uploads a photo of their work or their stance, names what it shows, picks what kind of photo it is, and gets a critique from the AI model: what it sees, a 1 to 5 rating for each criterion of that kind of photo, two things to fix, one drill, and the limits of judging from a photo. The person can then retake the same skill later, and the app checks whether the earlier fixes show. Saved critiques are listed, and ratings are charted over time.

Terms used here:

- **Critique:** one AI review of one photo. Saved as text only (and an optional tiny thumbnail).
- **Rubric:** the set of criteria for a kind of photo. Three exist: "Drawing or art", "Stance or posture", and "Other work".
- **Criterion:** one thing rated from 1 to 5, for example "Proportion" or "Stance and balance".
- **Skill:** the name the person gives the photo ("What is it?"). Retakes with the same skill name are compared with the earlier critique.
- **Fixes and drill:** the two things to change next, and one practice exercise for the next session.

## Where it is reached

- **Navigation board:** Create category, "Check" group, item "Visual Feedback" (`webui/src/features/navigation/lib/app-categories.ts`).
- **Every URL:** `/create/visual-feedback`. Page file: `webui/src/app/(authenticated)/create/visual-feedback/page.tsx`.
- **Redirects:** `/practice/visual-feedback/:path*` moves to `/create/visual-feedback/:path*` (`webui/next.config.ts`). The legacy-path map in `app-categories.ts` also lists it.
- **Also linked from:** the drawing and music related tools of [Craft Studios](../craft-studios/README.md) ("Visual Feedback", and "Posture check" for Music). Visual Feedback is not one of the six exercises on [Creative Exercises](../creative-exercises/README.md).

## Sub-apps, tabs, and modes

None. One screen. Inside it there are three modes of the rubric ("Drawing or art", "Stance or posture", "Other work") chosen with a switch, and a "More options" disclosure for the question, the level, and the thumbnail.

## Access

- The page calls `validateIdentity()` and reads the active master subject. A signed-out person is sent to `/login`.
- Without an active subject, the page still works, but the critique is **not saved**. The result shows "Not saved: choose a master subject on the Learn page to keep critiques and compare sessions."
- The AI call needs the person's own AI model profile. Without one, the person sees "Add a model profile in Settings > AI, or ask an admin to configure a shared key."

## Exits and outcomes

- **Get feedback:** makes one critique. Saved (with a subject) or shown only.
- **Retake:** for a skill in "Practise again", pre-fills the skill and the kind of photo; the person adds a new photo.
- **Regenerate** (the newest critique only): asks the AI again for the same photo. Not offered for saved critiques opened later.
- **Open a past critique** / **Delete** a past critique (two taps).
- **Copy or download** the critique as Markdown (the shared result actions).
- **New photo:** the "New photo" back button in the result view returns to the form (the shared page shell; its exact behaviour was not traced).

## Open questions

- The photo is sent to the AI model for one request and is not kept. Whether the person's browser or any cache keeps a copy was not traced.
- The thumbnail is resized in the browser and kept as a small JPEG text string. Its visible size on screen was not checked.
- Phone layout was read from class names, not rendered.
- The AI's ratings can vary from one photo to the next; the app says so on the chart.

## Index

- [architecture.md](architecture.md): parts, the photo path, the AI call, and the checks.
- [flow.md](flow.md): the screen, its states, and its actions.
- [design.md](design.md): layout, patterns, and the differences from the UI rules.
- [data.md](data.md): saved critiques, the thumbnail, and the limits.
- [requirements.md](requirements.md): what the app must do, with status and checks.
