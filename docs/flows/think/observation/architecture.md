# Observation Trainer: architecture

## Parts

Pages and routes
- `webui/src/app/(authenticated)/think/observation-trainer/page.tsx`: server route. Sets the page title, wraps the client page in the shared session component (`ToolSessions`, tool id `practice.observation-trainer`, with the session picker on). Its metadata description is the catalogue line.
- `webui/src/features/practice/observation-trainer/components/pages/ObservationTrainerPage.tsx`: the client page. Holds the form, the mode, the image, the round history, and the calls to the server actions.

Components (all under `webui/src/features/practice/observation-trainer/components/`)
- `ImagePicker.tsx`: the upload field, the "Give me a random scene" button, and the web search panel.
- `ImageSearchPanel.tsx`: search box and result grid for openly licensed web images.
- `ImageStage.tsx`: shows the picture, and runs the timed look (hides the picture when the look time ends).
- `ImageLightbox.tsx`: full-size view with magnify.
- `LensBar.tsx`: the six scan-lens buttons.
- `Choices.tsx`: a row of choice buttons used for mode, look time, and scenario.
- `CoachPanel.tsx`: the chat log, the message box, the quick asks, and "Score my observations".
- `results/ObservationTrainerResult.tsx`: score, history line, blind spots, the training tip, and the full assessment.
- `results/SecondLook.tsx`: the per-detail "I see it now" and "I can't find it" marks.

Server actions (files marked "use server")
- `actions/train.ts`: `trainObservationAction`. Three model steps: describe the picture, evaluate the notes, and (when asked) reveal the missed details.
- `actions/coach.ts`: `startCoachAction` (describes the picture once) and `coachReplyAction` (answers each message from the text description).
- `actions/image-search.ts`: `searchObservationImagesAction` and `fetchObservationImageAction`. Both check the signed-in user first, then call the image index.

Shared libraries (under `webui/src/features/practice/observation-trainer/lib/`)
- `prompts.ts`: the instructions for the describer, evaluator, revealer, and coach.
- `schema.ts`: the output shapes the model must return. Reasoning fields come before the score.
- `vision.ts`: turns the uploaded image into the input the model reads; runs one forced tool call per step.
- `openverse.ts`: searches the image index and fetches one thumbnail, with checks on the link, the file type, the size, and the time limit.
- `load-image.ts`: turns a search result into a file the page can use like an upload; picks a random scene from a fixed list of ten search phrases.
- `image.ts`: reads a file into a data URL for sending.
- `training.ts`: pure logic. Counts notes and covered lenses, adds lens lines, keeps the round history (up to 10 rounds), finds blind spots, tallies second-look marks, and defines the two quick asks.

Shared infrastructure used (not owned by this app)
- `webui/src/features/ai/lib/structured.ts` (`runStructured`): the forced tool call and the check of the reply.
- `webui/src/features/ai/lib/llm.ts` (`getLlmForCurrentUser`): the signed-in user's model.
- `webui/src/features/learning/explainer/hooks/usePersistedForm.ts`: saves the form and last result.
- `webui/src/features/sessions/components/tool-sessions.tsx`: the session list and the active session.

## Server and browser split

- The picture, the notes, and the chat are sent from the browser to the server actions. The model is called only on the server.
- The image search and thumbnail fetch run on the server. The browser never calls the image index itself.
- The score history, blind-spot counts, and second-look tally are worked out in the browser (`training.ts`) from the returned results.
- The coach chat is held in the browser and sent with each message. The server keeps nothing between messages.

## Request paths

Score my report:

```
Browser: Score my report button
  → trainObservationAction (server)
    → validate request (zod)
    → describe picture (model call 1)
    → evaluate notes and reveal missed details (model calls 2 and 3, run together; 3 only when "Show me the details I missed" is ticked)
    → return analysis, evaluation, hidden details
  → Browser: addRound() adds the score and blind-spot categories to the history
```

Coach chat:

```
Browser: Send to coach
  → coachReplyAction (server)
    → getLlmForCurrentUser() (the signed-in user's model)
    → runStructured with the description, the last 20 turns, and the new message (one model call)
    → return coach_reply text
  → Browser: adds the reply to the chat
```

Score my observations (coach chat):

```
Browser: Score my observations
  → trainObservationAction (server), with the chat text as the notes
  → same steps as Score my report
```

Random scene:

```
Browser: Give me a random scene
  → loadRandomScene (browser helper) picks one phrase from ten
  → searchObservationImagesAction (server): checks signed-in user, calls the image index
  → fetchObservationImageAction (server): checks the link, fetches the thumbnail
  → Browser: makes a File from the result
```

## Connections to other apps

- The session list and saving come from the shared session component (`webui/src/features/sessions/`). Its storage is described in `data.md`.
- The practice tool list (`webui/src/features/practice/lib/observation-trainer-tools.ts`) and the photo studio (`webui/src/features/gym/studio/studios.ts`) link to this route. They do not share data with it.

## AI and external calls

What runs on the server
- Three model calls per score (describe, evaluate, and optional reveal). The describer sees the image. The evaluator and the reveal step see the image too, as the model is called with the picture each time.
- One model call per coach reply. The coach reply call does not send the picture, only the description made once at the start of the chat.
- Image search: one request to the image index's search endpoint (`api.openverse.org`) with the search text. Timeout 10 seconds. HTTP 429 gives "The image index is busy. Wait a minute and try again."
- Thumbnail fetch: one request to the same host, only for links of the form the index uses for thumbnails. Accepted types are JPEG, PNG, and WebP. Maximum size 8 MB.

What user data is sent
- The picture (as an image) and the learner's notes, scenario, focus, and picture kind go to the AI model.
- The search text goes to the image index.
- The coach chat messages go to the AI model with each reply (the last 20 turns).

What comes back
- Score (1 to 10), rating, strengths, areas to work on, feedback text, and (optionally) missed details with category, significance, and priority.
- Coach reply as text.

What the person sees on failure
- Score failure: the error text from the server is shown in a box with role "alert". The notes are kept.
- Image read failure: "Could not read the selected image." or "This image cannot be opened. Use a PNG, JPG, or WEBP file."
- Image search failure: the message from the index (for example "The image index is busy. Wait a minute and try again.") or "Image search failed. Try again."
- Coach failure: "The coach could not reply. Try again." The message stays in the chat box.

eu-compliance-review applies: the picture, the notes, and the chat are personal text and images sent to an AI model. The page says so next to the submit button: "The image and your report are sent to your AI model. The score is AI-generated." and, in coach mode, "The image and your chat messages are sent to your AI model."
