# Snap

Snap (the page is titled **Snap and Learn**) lets a learner take or choose a photo of a sign, menu, label or bill. The app sends the photo to an AI model and shows what each line says, how to read it, and what to do about it.

## Summary

- **Route:** `/linguistic/snap`
- **Category:** Language, group **Learn** (see `webui/src/features/navigation/lib/app-categories.ts`)
- **Catalogue line:** "Photograph a sign, menu, label or bill and learn what it says." (`docs/APP_CATALOGUE.md`, section "Language (14)")
- **What the learner gets:** a result card with the kind of thing photographed, a summary, a "What to do" box, every readable line with its reading and meaning, and up to 8 key words and 6 objects to save.
- **What is not kept:** the photo. The app does not save it (the on-screen note says so).

**Terms used in this document**

- **Language pair:** the native language (the one explanations are written in) and the target language (the one being learned), chosen once on the Linguistic hub and stored per user. The app reads it on the server.
- **CEFR level:** the learner's level from A1 (beginner) to C2. The app uses A1 when none is set.
- **Engine:** the shared server code in `webui/src/features/linguistic/shared/` that calls the model and returns a result or a readable error.
- **Learner memory:** a per-user record of practice, kept by `webui/src/features/linguistic/memory/`.
- **My Words:** the saved word list. Words are saved only when the learner presses **Save word**.

## Where it is reached

- **Navigation board:** the **Language** area, group **Learn**, item **Snap** (`app-categories.ts`).
- **Page description for search:** "Photograph a sign, menu, label or bill and learn what it says." (`webui/src/features/navigation/lib/page-descriptions.ts`)
- **Every URL:** `/linguistic/snap` only. There are no query parameters and no redirects to or from this page.
- **Page title:** "Snap and Learn" (the `SetPageTitle` call in `webui/src/app/(authenticated)/linguistic/snap/page.tsx`).

## Sub-apps, tabs, and modes

None. The page has one mode. On phone widths, the **Another photo** button switches from the result back to the form. Choosing a new photo clears the previous result.

## Access

- The route is inside the signed-in area. `webui/src/app/(authenticated)/layout.tsx` calls `requireAccountReady()` and `validateIdentity()` before any page renders.
- The Linguistic area layout (`webui/src/app/(authenticated)/linguistic/layout.tsx`) loads the learner's language profiles and passes the chosen pair to the page.
- The Server Action `explainPhotoAction` (`webui/src/features/linguistic/snap/actions/explain.ts`) takes the learner identity from the server, not from the browser. It reads the language pair with `getEnginePair()`.
- If no pair is chosen, the page shows "Choose a language pair before using this tool." with a link labelled "Choose a pair" to `/linguistic`. The **Explain photo** button stays disabled.

## Exits and outcomes

- **Success:** the result card appears on the same page, beside the form. The learner can copy lines, save words, or choose **Another photo**.
- **Failure:** the form stays, and the error text appears above **Explain photo** (see `flow.md` for the messages).
- **Stopped:** the learner can press **Stop waiting**. The client then ignores the result, but the server may still finish.
- **Leaves the page:** through the navigation board. Saved words go to My Words (`../my-words/README.md`).
- **Side effect:** each successful run adds a practice entry and an activity-log entry (see `data.md`).

## Open questions

- Checked by reading only: the layout at phone and desktop widths has not been run in a browser.
- Checked by reading only: the behaviour of the listen button (`ListenButton`, `webui/src/features/voice/`) and of the copy button's clipboard call in a real browser.
- The model provider and its data terms are chosen in `webui/src/features/ai/lib/llm.ts` (`getLlmForCurrentUser`). This document does not verify which provider runs in production.
- The activity-log record written by `logDone` (`webui/src/features/practice/communication/log.ts`) is named here but its fields were not documented.
- No retention period for learner memory is set in the code for this app. See `requirements.md`.

## Index

- `architecture.md`: the parts, the server and browser split, the request path, and the AI call.
- `flow.md`: the steps, the page specification, and every on-screen string.
- `design.md`: layout on desktop and phone, patterns, colour roles, and exceptions to the project UI rules.
- `data.md`: the learner memory record, the saved words it links to, and lifecycle.
- `requirements.md`: numbered `SNAP-FR-NN` statements and the non-functional needs.
