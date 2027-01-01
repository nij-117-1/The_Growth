# Visual Feedback: architecture

Visual Feedback sends one photo to the AI model, gets a structured critique back, and keeps only the text (and an optional tiny thumbnail). The photo itself is not stored. The browser prepares the photo and shows the result; the server checks the person, checks the photo's real type, calls the model, checks the answer, and saves the critique under the active subject.

## The parts

- **Route page** (`webui/src/app/(authenticated)/create/visual-feedback/page.tsx`): a server page. Checks the sign-in, reads the active subject, and loads the person's saved critiques for that subject (newest first). Passes the subject's name, kind, and level to the screen.
- **Screen** (`webui/src/features/practice/visual-feedback/components/VisualFeedbackPage.tsx`): a client component. Holds the photo, the skill name, the question, the level, the kind of photo (rubric), the thumbnail choice, the current result, and the history. It uses the shared page shell, the shared form fields, the shared file-upload field, and a shared request hook that handles busy, error, and cancel.
- **Skill loop** (`webui/src/features/practice/visual-feedback/components/SkillLoop.tsx`): "Practise again" cards, one per skill, with the latest average, the change since the last attempt, and a Retake button.
- **Result view** (`webui/src/features/practice/visual-feedback/components/FeedbackResult.tsx`): the critique, the "Your next step" block, the limits note, and the shared result actions.
- **Trend panel** (`webui/src/features/practice/visual-feedback/components/TrendPanel.tsx`): a chart of ratings over time for one skill at a time.
- **History** (`webui/src/features/practice/visual-feedback/components/FeedbackHistory.tsx`): past critiques, open, and delete with two taps.
- **Rubrics** (`webui/src/features/practice/visual-feedback/lib/rubrics.ts`): pure. The three kinds of photo, each with its criteria (key, label, what to look for) and the known limits of a photo for that kind.
- **Prompt** (`webui/src/features/practice/visual-feedback/lib/prompt.ts`): pure. Builds the instructions (supportive coach, rate every criterion from 1 to 5, no invented detail, and for physical subjects, the safety rules).
- **Output schema** (`webui/src/features/practice/visual-feedback/lib/schema.ts`): the structure the model must return, and the order rule that makes the model write observations before ratings.
- **Entry builder** (`webui/src/features/practice/visual-feedback/lib/normalize.ts`): turns the model's answer into a saved critique. Aligns criteria to the rubric's order, trims the lists (three strengths, two fixes), and keeps the thumbnail only if it is a valid small JPEG.
- **Stats** (`webui/src/features/practice/visual-feedback/lib/stats.ts`): pure. Finds the previous attempt for the same skill and kind, sorts, and builds the skill cards and the trend.
- **Image checks** (`webui/src/features/practice/visual-feedback/lib/image-check.ts`): shared by the browser (fast check) and the server (the real check). Allowed types are JPEG, PNG and WEBP; the largest image accepted is 5 MB; the browser accepts up to 30 MB before resizing.
- **Input checks** (`webui/src/features/practice/visual-feedback/lib/validate.ts`): the skill name (up to 120 characters) and the question (up to 400 characters).
- **Thumbnail** (`webui/src/features/practice/visual-feedback/lib/thumbnail.ts`): makes the small picture in the browser when the person chooses to keep one.
- **Markdown export** (`webui/src/features/practice/visual-feedback/lib/to-markdown.ts`): turns a critique into text for copy or download.
- **Store** (`webui/src/features/practice/visual-feedback/lib/store.ts`): server-only. Reads and writes the person's critiques, with the cap per subject.
- **Actions** (`webui/src/features/practice/visual-feedback/actions.ts`): `generateFeedbackAction` (make one critique), `deleteFeedbackAction`, and `loadFeedbackAction`.
- **Shared AI helpers**: the person's model profile lookup, and the structured-call runner (`webui/src/features/ai/lib/`).

## Server and browser split

- **Browser:** resizes the photo, makes the thumbnail if asked, shows the form and results, and sends one request with the photo. Nothing is sent until the person presses "Get feedback".
- **Server:** checks the person and the subject, checks the photo's real type from its first bytes (a renamed file is refused), calls the model, checks the answer, saves the text, and returns the list.

Why it matters: the photo is handled on the server only for the length of one request. The browser's copy is the one the person picked.

## Request path

```
Press "Get feedback"
  → screen (browser) → prepares the photo (resize) → makes a thumbnail if kept
  → generateFeedbackAction (server) → validates sign-in
  → checks the form fields → checks the photo's type and size (first bytes)
  → reads the active subject → finds the previous critique for this skill and kind
  → AI structured call (photo + text + rubric + previous fixes)
  → builds the critique → refuses if no criterion was rated
  → saves it for the active subject (if any) → returns the critique and the list
  → screen shows the result, clears the photo, keeps the skill name
Delete a critique
  → deleteFeedbackAction → removes it for the active subject → returns the list
```

## Connections to other apps

- **Craft Studios** (`/create/studio/art`, `/create/studio/music`): links to this page from the related-tools list.
- **Learn** (`/learn`): the master subject and its level come from there.
- **Activity log**: this app does not write to it (not traced for this page).
- **Shared result actions**: copy and download of the critique as Markdown.

## AI and external calls

**What runs on the server**

- One structured AI call per critique. The photo is attached to this request as base64 data. Temperature 0.3.
- The instructions ask for: a description before judgement; one rating per criterion (1 to 5) for the stated level; the two strongest things, two fixes, and a drill; a plain statement of what a photo cannot show; and, when a previous attempt exists, whether each earlier fix shows in this photo.
- For physical subjects (or the "Stance or posture" kind), extra safety rules apply: no diagnosis, no claim that the form is safe or passed, no judgement of movement or power, no partner work, and stop if it hurts.

**What user data is sent**

- The photo (for this request only, not stored), the skill name, the question (if given), the level, the rubric text, and the previous critique's fixes and drill (if any). The subject profile (goals, injuries, limits) is added by the shared learning runner.

**What comes back**

- Observations, per-criterion observations and ratings, strengths, fixes, a drill, a cannot-tell note, and (when there was a previous attempt) an assessment of the earlier fixes.

**What the person sees on failure**

- Photo not accepted: "Use a JPEG, PNG or WEBP image.", "This image is too large. Keep it under 5 MB.", or "This file is not a valid JPEG, PNG or WEBP image.".
- The model rated no criterion: "The model did not rate any criteria. Try again, or use a clearer photo.".
- Any other failure: the error text, and the photo and text are kept on screen.
- No model profile: the AI-not-configured message.

**Labels**

- The result shows a badge "AI-generated feedback" and the footer "This is an AI opinion from one photo, not an expert verdict. Ratings are for your stated level".
- The form note says: "The photo and your text (and last time's fixes) go to an AI model. The photo is not saved, only a thumbnail if you keep one. The written critique is saved."

`eu-compliance-review` applies: the photo is personal content sent to the AI model, the critique and any thumbnail are stored per subject, and the app offers copy, download, and delete. Photos of a person's body or stance are sensitive: the physical-subject rules (no health claims) are the app's main control.
