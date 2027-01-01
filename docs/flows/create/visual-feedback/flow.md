# Visual Feedback: flow

## Steps

1. **Open the page.** The person opens `/create/visual-feedback`. The page shows "Practise again" (their skills, if they have any), the form, and the history. The result panel says "Your fixes will appear here" with a sample.
2. **Pick the kind of photo** (rubric): "Drawing or art", "Stance or posture", or "Other work". The note under the choice lists what will be rated.
3. **Add a photo.** The person chooses an image (JPEG, PNG or WEBP). The browser resizes it if needed.
4. **Name it.** "What is it?" takes the skill name, for example "Figure drawing". If the person has done this skill before, a note says so, and last time's fixes are listed.
5. **Optional: more options.** "More options" holds a question for the AI, the level, and a choice to keep a tiny thumbnail. The rating limits of the kind of photo are listed here too.
6. **Get feedback.** The photo and the text go to the AI model. The result appears: the observations, the ratings, strengths, the two fixes, the drill, and what a photo cannot show. The next step tells the person to do the drill and retake the photo with the same name.
7. **Retake.** Later, "Retake" on the skill card (or typing the same name) starts a new critique that checks last time's fixes.

**Branches**

- No master subject → the critique is shown but not saved; the result says "Not saved: choose a master subject on the Learn page to keep critiques and compare sessions.".
- The first critique of a skill → the skill card shows "first attempt".
- Photo is not an image, too large, or not a real JPEG, PNG or WEBP → refused before the AI call.
- The model rates no criterion → refused with the message to try again or use a clearer photo.
- Stance or posture → extra limits are shown, and the result says a photo cannot judge movement or power.
- Opening an older critique → the result panel shows it; on a phone the critique opens inside the history list.

## Page: Visual Feedback

**Identity**

- Route: `/create/visual-feedback`.
- Source: `webui/src/app/(authenticated)/create/visual-feedback/page.tsx` (server page), and `webui/src/features/practice/visual-feedback/components/VisualFeedbackPage.tsx` (client).
- Route group `(authenticated)` removed from the URL.
- Metadata title: "Visual Feedback | Create"; description "Photograph your practice, get the next thing to fix and a drill, then retake it to check."

**Purpose**

Give the person the one or two things to fix next in a photo of their practice, and a drill, and check the fixes on the next photo.

**Layout regions**

1. Header: the title and description (from the shared page shell).
2. Form (main column, top): "Practise again" skill cards; the kind of photo; the photo; "What is it?"; "More options"; the submit area with its note.
3. History (the shared shell's history slot; its position on desktop and phone was not traced): the "Ratings over time" chart, then "Past critiques".
4. Result (main column, when there is one): the critique. Without one: the sample empty state.

**On-screen text**

Source: `webui/src/features/practice/visual-feedback/components/VisualFeedbackPage.tsx`, `SkillLoop.tsx`, `FeedbackResult.tsx`, `FeedbackHistory.tsx`, `TrendPanel.tsx`; `webui/src/features/practice/visual-feedback/lib/rubrics.ts`, `lib/validate.ts`, `lib/image-check.ts`, and `actions.ts`.

- Title: "Visual Feedback".
- Description: "A second pair of eyes on your practice: add a photo, get the one or two things to fix next and a drill, then retake it and see if the fix shows."
- Skill cards (region 2), heading "Practise again". Each card: the skill name; "<average>/5" or "Not rated"; a change line: "first attempt", "up N.N since last time", "down N.N since last time", or "same as last time"; a "Retake" button (named "Retake: <skill>").
- Kind of photo (region 2): legend "What kind of photo?". Choices: "Drawing or art", "Stance or posture", "Other work".
  - Note: "Rated on: <criteria names, lower case, separated by commas>."
  - For "Stance or posture": also "A photo cannot judge movement or power, and this is not a medical check or proof that your form is safe."
- Photo field: label "Photo"; hint "Use good light and show the whole subject.".
- "What is it?" field: its placeholder is the example for the kind of photo: "e.g. figure drawing, watercolour landscape" (drawing or art), "e.g. Thai boxing guard, guitar posture" (stance or posture), "e.g. handwriting, woodwork joint" (other work).
  - Hint when the skill has been done before: "You have done this before: the new critique checks last time's fixes.".
  - "Last time you were asked to fix" (heading), the earlier fixes (up to three), and the note "Take the new photo after you have tried these.".
- "More options" disclosure (its summary shows the level, and " · question added" when a question is typed):
  - "A question to answer (optional)" with placeholder "e.g. Is the head too big?".
  - "Your level" with the choices "Beginner", "Some experience", "Intermediate", "Advanced".
  - Checkbox "Keep a tiny thumbnail", with "Saved with the critique so you can recognise it.".
  - The rating limits of the kind of photo, as a bullet list.
- Submit (region 2): "Get feedback"; while preparing the photo "Preparing photo…"; while reading "Reading photo…". Busy line: "Preparing your photo…" or "Reading your photo and writing feedback…".
- Submit note: "The photo and your text (and last time's fixes) go to an AI model. The photo is not saved, only a thumbnail if you keep one. The written critique is saved.".
- Result (region 4):
  - Badge: "AI-generated feedback".
  - Heading line: the skill name; "<rubric title> rubric", then "· average N.N/5" and "(last time N.N)" when relevant.
  - When not saved: "Not saved: choose a master subject on the Learn page to keep critiques and compare sessions.".
  - The critique body (observations, criteria, strengths, fixes, drill, cannot-tell).
  - "Your next step" (saved critiques only): "Do the drill: <drill>" and "Take a new photo and name it “<skill>”. The critique will check whether these fixes show.".
  - Footer: "This is an AI opinion from one photo, not an expert verdict. Ratings are for your stated level." (for stance, more text about movement and safety follows).
- History (region 3): heading "Past critiques" with "(N)" when there are some. Empty: "Nothing saved yet. Each critique is kept here so you can compare attempts.". Each item has an open control ("Open critique: <label>, N of 5") and a delete icon ("Delete critique: <label>"). The second tap reads "Tap again to delete" (named "Confirm delete: <label>").
- Trend (region 3): heading "Ratings over time"; a skill picker labelled "Skill to show" (when there is more than one skill); footnote "Oldest to newest, 1 to 5. AI ratings from photos vary, so read the direction, not single points.".
- Sample empty state (region 4): title "Your fixes will appear here"; text "Add a photo and name it, for example a quick figure drawing. You get the one or two things to fix, a drill, what is working, and ratings."; a sample box with "Example: “Figure drawing” · Drawing or art", "Fix next: push the head line higher so the figure fills more of the frame.", "Drill: five one-minute gestures of the same pose.", and "Sample text, not your data.".

**States**

- **Empty:** the sample result box; "Nothing saved yet..." in the history; no skill cards.
- **Loading:** the busy line ("Preparing your photo…" while resizing, "Reading your photo and writing feedback…" while the AI works), the submit button's label, and a stop control (the shared shell's stop action cancels the request on the screen).
- **Error:**
  - Photo missing: "Add a photo first.".
  - Photo not an image: "Choose an image file (JPEG, PNG or WEBP).".
  - Photo too large to read: "This photo is too large to read. Choose a smaller one.".
  - Skill name or question too long: the skill or question message (see [data.md](data.md) for the limits).
  - Server refusals: "Use a JPEG, PNG or WEBP image.", "This image is empty.", "This image is too large. Keep it under 5 MB.", "This file is not a valid JPEG, PNG or WEBP image.", "Choose a photo first.", "The model did not rate any criteria. Try again, or use a clearer photo.".
  - Any other error: the message from the request (the shared request hook shows it under the submit button). Photo and text are kept.
  - Delete failure: shown in the history as an alert.
- **Success:** the result panel shows the new critique, the form keeps the skill name and clears the photo and the question, and the history updates (when saved).

**Actions**

- Skill card "Retake": fills the skill name and the kind of photo from that card. The person adds a new photo.
- Kind of photo: changes the rubric; the note and the placeholder change.
- Photo: chooses a file; the browser checks type and size before upload.
- "Get feedback": sends one request. Asks for nothing else. Disabled while busy.
- "Regenerate" (on the newest critique only): sends the last request again and makes a new critique.
- Open a past critique: shows it in the result panel (or inline on a phone).
- Delete (two taps): removes the critique from the list.
- Copy or download (the result's toolbar): the critique as Markdown.
- Back ("New photo"): returns to the form (shared page shell).

**Data on this page**

See [data.md](data.md).

## Open questions

- Whether the stop action in the shared shell stops the server from saving is not traced. A server action can finish and save even after the screen stops waiting, so a stopped request may still appear in the history after a reload.
- The change-since-last line uses the average of the ratings; the exact averaging rule is in `lib/stats.ts` and was not re-checked for edge cases.
- Phone layout and the chart's readability were read from class names, not rendered.
