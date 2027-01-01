# Snap: flow

This file sets out the steps a learner takes, and the page specification for the one page in the app. Field meanings are in `data.md`. The design rules are in `design.md`.

## Steps

1. The learner opens `/linguistic/snap` from the navigation board (Language → Learn → Snap). The page title is "Snap and Learn".
2. The page shows the title bar, the form column, and the example card (`SnapExample`).
   - If no language pair is chosen: the pair bar shows "Choose a language pair before using this tool." and the button "Choose a pair" (to `/linguistic`). Go to step 3 after the learner chooses a pair on the hub.
   - If a pair is chosen: the pair bar shows the active language (`ActiveLanguageNotice`), and the hint reads "Next: take a photo or choose one.".
3. The learner takes a photo or chooses a file.
   - **Take photo** sets the file input to `capture="environment"`, which asks a phone for the rear camera. Whether the camera actually opens depends on the device and browser; this was not tested.
   - **Choose file** opens the file picker.
   - Accepted types are JPEG, PNG and WEBP. Other types are rejected before any upload.
   - The photo is resized in the browser. See the error messages in the page specification.
   - Branch: a photo that cannot be opened or made small enough shows an error above the photo buttons, and the preview is cleared.
4. The photo preview appears (`alt="The photo you chose"`). The hint changes to "Next: choose a language pair." when no pair is chosen, or disappears when both are ready.
5. The learner presses **Explain photo**. The button is disabled until both a pair and a photo exist.
   - The button changes to "Reading…" with a spinner. The busy box shows "Reading your photo…" and a **Stop waiting** button.
   - Branch: **Stop waiting** stops the wait in the browser. The notice "Stopped waiting. The server may still finish, and nothing new is shown." appears. The form stays. The server run may still complete, but its result is discarded.
6. The server checks the file, calls the model, and cleans the answer (see `architecture.md`).
   - Branch: a readable error (for example "Choose a photo first.") or a model error shows as a red alert above the button, and the form stays with the photo.
   - Branch: any other error shows "Something went wrong. Please try again."
7. On success, the result card replaces the example card. The busy box is gone, and the status "Result ready" is announced.
   - The learner can copy all lines, or save key words and objects. A single line cannot be copied on this page.
   - On phone widths, the **Another photo** button (`backLabel`) switches from the result view back to the form. It keeps the result and the photo. On wide screens the form and result sit side by side, so that button is hidden.
   - Choosing a new photo (**Take photo** or **Choose file**) clears the previous result.
8. Optional: the learner presses **Save word** on a phrase. The button changes to "Saved", which links to My Words (`/linguistic/words`).

## Page specification: Snap and Learn (`/linguistic/snap`)

**Identity**

- **Route:** `/linguistic/snap`
- **Source page:** `webui/src/app/(authenticated)/linguistic/snap/page.tsx`
- **Route group folder:** `(authenticated)` is removed in the real URL. The page is server-rendered and renders the client component `SnapPage`.
- **Components:** the route page is a server component. `SnapPage`, `SnapResultView`, `SnapExample` and the helpers are client code (`"use client"` in `SnapPage.tsx` and `SnapResultView.tsx`).

**Purpose**

- To let a learner photograph a sign, menu, label or bill and see what it says, how to read it, and what to do.

**Layout regions** (numbered, in page order)

1. Title bar: the title "Snap and Learn" (`<h1>`), an icon button with the label "About Snap and Learn" that shows the description, and the session controls of the shell.
2. Form column (left on wide screens, top on narrow ones): the language pair bar, the two photo buttons, the error line, the photo preview, the next-step hint, the submit row and the privacy note.
3. Result column (right on wide screens, below on narrow ones): either the example card or the result card. On phone widths the form and the result are separate views, and buttons move between them.

**On-screen text**

Each string is copied from the cited file. Strings with a variable are marked.

- *Title and description* (`SnapPage.tsx`, lines 104–105)
  - Title: "Snap and Learn"
  - Description: "Photograph a sign, menu, label or bill. See what each line says, how to read it, and what to do."
  - Page title (`SetPageTitle`, `page.tsx`): "Snap and Learn"
- *Busy box* (`SnapPage.tsx` line 107; `ExplainerPageShell.tsx` lines 319–322)
  - "Reading your photo…"
  - "Stop waiting"
  - Stop notice (`ExplainerPageShell.tsx` line 79): "Stopped waiting. The server may still finish, and nothing new is shown."
- *Photo buttons* (`SnapPage.tsx` lines 121–122)
  - "Take photo"
  - "Choose file"
- *Photo errors* (`SnapPage.tsx` line 98 and `lib/image.ts`)
  - "This photo could not be opened." (fallback in `SnapPage.tsx`)
  - "This photo is too large. Choose one under 30 MB." (`image.ts` line 7)
  - "This file could not be opened. Use a JPEG, PNG or WEBP image." (`image.ts` line 12)
  - "This browser could not prepare the photo." (`image.ts` line 20)
  - "This photo could not be made small enough. Crop it and try again." (`image.ts` line 26)
- *Server checks* (`image-check.ts`; `explain.ts`)
  - "Use a JPEG, PNG or WEBP image."
  - "This image is empty."
  - "This image is too large. Keep it under 5 MB." (the source is a template: "Keep it under" followed by the limit in MB, 5 for the default limit)
  - "This file is not a valid JPEG, PNG or WEBP image."
  - "Choose a photo first." (`explain.ts` line 13)
- *Photo and hints* (`SnapPage.tsx` lines 127–134; `snap.ts` lines 41–42)
  - Preview alt text: "The photo you chose"
  - "Next: choose a language pair."
  - "Next: take a photo or choose one."
- *Submit row* (`SnapPage.tsx` lines 139–141; `FormActions.tsx` lines 50–56)
  - "Explain photo"
  - "Reading…"
  - Privacy note: "The photo and your language pair are sent to an AI model. This app does not save the photo. Cover card numbers, addresses or anything private first."
- *Language pair bar* (`ToolLanguagePair.tsx` lines 19, 21)
  - "Choose a language pair before using this tool."
  - "Choose a pair"
- *Back button* (`SnapPage.tsx` line 110)
  - "Another photo"
- *Example card* (`SnapPage.tsx` lines 58–67)
  - Heading: "Your photo's text will appear here" (the source writes the apostrophe as `&apos;`, which shows as ')
  - Body: "Try a station sign, a lunch menu or a label on a bottle. You get each line with its reading and meaning, words to save, and names for things in the picture."
  - Example caption: "Example only, not from your photo: a station sign"
  - Example words: "Sortie", "Exit", "Do: follow this sign to leave the platform."
- *Result card* (`SnapResultView.tsx`)
  - Note: "AI-generated. It can misread text, so check anything important with a person."
  - Photo alt: "Your photo"
  - Section: "What to do"
  - Readability box (shown when the readability is not "clear" or there is an unreadable note): "No text could be read. " when readability is "none", otherwise "Some parts could not be read for certain. ", then the model's note, then " A closer, well-lit, straight photo helps."
  - Section: "Line by line"
  - Copy button: "Copy" and "Copied" (`CopyButton.tsx` line 24). The screen-reader name is "Copy " followed by the label, and Snap passes the label "all lines", so the name is "Copy all lines" (`CopyButton.tsx` line 22, `SnapResultView.tsx` line 66)
  - Line labels: "Do: " followed by the action, and "Not sure: part of this was hard to read."
  - Sections: "Key words", "Things in the photo"
- *Copy errors* (`CopyButton.tsx` line 17): "Could not copy. Select the text and copy it yourself."
- *Save word* (`SaveWordButton.tsx` lines 24–56)
  - "Saved" (links to `/linguistic/words`)
  - "Saving…" and "Save word"
  - Failure: "Could not reach the server. Try saving again."
  - Aria label: "Save to My Words: " followed by the phrase
- *Other messages*: "Result ready" (`ExplainerPageShell.tsx` line 443), "Working…" (default busy label, not used by Snap).

**States**

- **Empty (no result yet):** the example card. Its words, the caption and the body are listed above. No real data is shown.
- **Loading:** the button shows "Reading…" with a spinner, and the busy box shows "Reading your photo…" with "Stop waiting". The photo and the pair stay visible. The submit button is disabled while loading.
- **Error:** a red alert (`role="alert"`) above the button, with the message from the server (or "Something went wrong. Please try again."). The form stays, the photo stays, and the pair stays.
- **Photo error:** a red line above the photo buttons (`role="alert"`). The photo preview is cleared.
- **Success:** the result card with the photo beside the text, the "What to do" box, the readability warning if needed, the line list, the key words and the objects. Next actions: **Copy all lines**, **Save word** on each key word and object, and **Another photo** (phone widths).

**Actions**

- **Take photo:** opens the camera input. Nothing is uploaded yet. Replaces the photo and clears any earlier result.
- **Choose file:** opens a file picker. Replaces the photo and clears any earlier result.
- **Explain photo:** uploads the resized photo to `explainPhotoAction`. No confirmation. The result replaces the example card. Nothing is undone by this action; a second press runs the model again.
- **Stop waiting:** stops waiting in the browser. Not an undo: the server may still finish. The result is not shown.
- **Another photo** (phone widths only): switches from the result view to the form. The result and photo stay until a new photo is chosen. The browser's object URL for the photo is revoked when the photo is replaced.
- **Copy all lines:** copies the text of all lines to the clipboard. The button says "Copied" for two seconds.
- **Save word:** saves one phrase to My Words. Saving the same word again changes nothing. There is no confirmation and no undo on this page. (`SaveWordButton.tsx` does not offer removal.)
- **About Snap and Learn** (icon button): shows or hides the description.

**Data on this page:** see `data.md`. The photo is not stored.
