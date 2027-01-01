# Observation Trainer: flow

## Steps

1. The learner opens `/think/observation-trainer`. The page shows the heading, the "Training mode" choice (Score my report, Coach chat), and the image area.
2. No image yet: the learner picks an image in one of three ways.
   - Upload: the "Image to observe" file field (`FileUploadField`).
   - Random: "Give me a random scene" picks one of ten phrases and loads an openly licensed picture.
   - Search: "Search the web for an image" opens a search box, then a result grid. Picking a result loads it.
3. The image shows large beside the work area, with the file name or the credit line (for example "Openverse · license · by creator · source").
4. Score my report mode: the learner sets the look time (Keep visible, 15s, 30s, 60s), writes notes in "What did you notice?", and may use the six scan-lens buttons.
5. The learner presses "Score my report". The page shows a status box while the model works ("Studying the image and scoring your report…").
   - Branch: if no notes are written, the page shows "Write at least one thing you noticed." and does not call the model.
   - Branch: if no image is chosen, the page shows "Choose an image to observe first." and does not call the model.
   - Branch: "Stop waiting" stops the wait and shows "Stopped. Your report is kept, so you can run it again."
6. The result appears: score, rating, history, blind spots, "Try this next time", the second-look list (when details were revealed), and the full assessment (collapsed when details were revealed).
7. The learner can go on with "Next image", "Edit my report", "Change image", or "Focus next round on this" under a blind spot.
8. Coach chat mode: the learner presses "Start coaching chat". The coach describes the picture once ("The coach is studying the image…"). The chat opens with the coach's first message.
9. The learner sends observations with "Send to coach" (or Ctrl or ⌘ + Enter). The coach replies. The quick asks "Give me a hint" and "Show what I missed" send a ready-made message.
10. "Score my observations" sends the chat to the scoring step and shows the same result as in step 6.
11. "End chat" removes the chat after a second tap.

## Page specs

### Page: Observation Trainer (the only page in this app)

**Identity**
- Route: `/think/observation-trainer`
- Route file: `webui/src/app/(authenticated)/think/observation-trainer/page.tsx` (server component)
- Client page: `webui/src/features/practice/observation-trainer/components/pages/ObservationTrainerPage.tsx` (client component, file starts with "use client")
- Route group: `(authenticated)`, so the URL is `/think/observation-trainer`.

**Purpose**
- Let the learner look at a picture, write what they noticed, and see a score and the details they missed (or chat with a coach about the picture).

**Layout regions** (desktop, in order)
1. Header: title and one-line description.
2. Draft status bar (the shared `DraftStatus` control with "Clear").
3. Offline notice (only when the server cannot be reached).
4. Left column: the image area (picker, or the picture with its credit line and "Change image").
5. Right column: the "Training mode" choice, the status box, then either the notes form, the result, or the coach chat.
6. Inside the form: look time, notes, lens bar, the collapsed "Training for" setup, the "Show me the details I missed" checkbox, and the submit row.

**On-screen text** (from `ObservationTrainerPage.tsx` unless noted)

Header and mode
- Heading: "Observation Trainer"
- Description: "Train your eye: look at a picture, write what you noticed, then see what you missed."
- Offline notice: "Can't reach the server, so this work is saved on this device only."
- Mode choice label "Training mode": "Score my report", "Coach chat"

Image area
- Picker label: "Image to observe" (`FileUploadField`, in `ImagePicker.tsx`)
- "Give me a random scene" and, while loading, "Finding a scene…"
- "Search the web for an image"
- Search placeholder: "e.g. crowded market, x-ray of a hand" (`ImageSearchPanel.tsx`)
- Search hint: "Try “crowded market”, “street scene”, or “x-ray of a hand”." (`ImageSearchPanel.tsx`)
- Picture buttons: "Change image", "Next image" (after a score)
- Credit line: "Openverse · {license}" then "by {creator}" and the word "source" (link)

Score mode (form)
- Look time label "Look time", options "Keep visible", "15s", "30s", "60s"
- Notes label "What did you notice?"
- Notes placeholder: "One note per line. Start with the whole scene, then look closer."
- Notes counter: "{n} note(s) · {k} of 6 lenses used"
- Lens bar text: "Look again one way at a time. Each button starts a note line."
- Lens buttons: People, Things, Words and signs, Light and colour, Positions, Odd or missing
- Setup summary: "Training for: {scenario}", plus " · Focus: {focus}" when set, and "Change"
- Setup fields: "Common training scenarios" (Everyday awareness, Crime scene investigation, Safety inspection, Art appreciation, Medical imaging), "Or type your own", "Focus on (optional)" (placeholder "e.g. body language, lighting, text"), "Kind of image (optional)" (placeholder "e.g. portrait, x-ray, landscape")
- Checkbox label: "Show me the details I missed"
- Submit: "Score my report" (pending "Scoring…")
- Submit note: "The image and your report are sent to your AI model. The score is AI-generated."
- Back to result (when a result exists): "Back to last result ({score}/10)"
- Training tip box: "Focus for this round", then the tip text

Coach mode (form and chat)
- Coach intro (first message from the coach, `CoachPanel.tsx`): "I have studied the image. Tell me what you notice, starting with the overall scene and then moving to the details. I will give you hints as we go."
- Coach intro line in the form: "Send what you see a bit at a time. The coach gives hints without giving the answers away."
- Start button: "Start coaching chat" (pending "Looking at the image…")
- Submit note: "The image and your chat messages are sent to your AI model."
- Chat region labels: "Coach chat", "Conversation", "Ask the coach"
- Quick asks: "Give me a hint", "Show what I missed"
- Message box placeholder: "Describe what you see. Send it, then keep refining after the coach's hints."
- Hint under the box: "Ctrl or ⌘ + Enter to send."
- "Send to coach"
- "Score my observations" (pending "Scoring…")
- "End chat"; after one tap: "Tap again to end and delete this chat"

Status and errors
- Busy (score): "Studying the image and scoring your report…"
- Busy (coach start): "The coach is studying the image…"
- Stop button: "Stop waiting"
- Stopped: "Stopped. Your report is kept, so you can run it again."
- Validation: "Write at least one thing you noticed." and "Choose an image to observe first."
- Scenario validation: "Training scenario is required"
- Image errors: "Could not read the selected image." and "This image cannot be opened. Use a PNG, JPG, or WEBP file." (`lib/image.ts`)

Result (`results/ObservationTrainerResult.tsx`, `results/SecondLook.tsx`)
- Score caption: "AI-generated estimate. Check it against the image."
- History: "Recent scores: " followed by the scores joined with " → " (for example 4 → 6 → 7), and "Up {n} from last try", "Down {n} from last try", "Same as last try"
- Section: "Try this next time"
- Blind spots heading: "Your blind spots"; line "· missed in {n} of your last {m} rounds"; button "Focus next round on this"
- "Full assessment" (disclosure), then "Strengths", "To work on", "Accuracy", "Scenario relevance", "For this scenario"
- "What is actually in the image" (disclosure), then "Key elements", "Subtle details"
- Missed details: "Skill gap", "Practice exercise"; second-look buttons "I see it now" and "I can't find it"
- "The reveal found nothing you missed." and "None checked yet."

**States**
- Empty (no picture): the picker, with "Give me a random scene" and "Search the web for an image" shown. No example is shown on this page; the lens bar and the notes box are the guide.
- Loading: the status box with the step named (see Busy text). The picture and the form stay visible but disabled. "Stop waiting" is available.
- Error: a message in a box with role "alert" under the result area or under the form. The notes and picture are kept (the page does not clear them on error).
- Success: the result, with "Next image", "Edit my report", and "Focus next round on this" under each blind spot.

**Actions**
- Choose image (upload, random, or search): replaces the picture and clears any running request. Confirm: not needed.
- "Score my report": starts a score. Cannot be undone; a new score adds a history entry (a re-score of the same picture replaces the last entry).
- "Stop waiting": stops the wait, keeps the report. Undo: press the score button again.
- "Next image": clears the picture and the notes, keeps the history.
- "Edit my report": reopens the notes for the same picture.
- "Focus next round on this": sets the focus field and starts a new picture.
- "I see it now" / "I can't find it": records the second-look mark for one missed detail.
- "Start coaching chat": describes the picture, opens the chat. A new chat replaces the previous score under it.
- "End chat": second tap needed.
- "Clear" (draft status bar): asks for a second tap before it clears the form and the result.

**Data on this page**
- See `data.md` for the saved form, the last result, the score history, and the second-look marks.
