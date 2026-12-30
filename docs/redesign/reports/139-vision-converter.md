# 139 Vision Converter (/general/vision)

Status: done for this run, with the live-model and sign-in checks left open (see below).

## Goal
Turn a screenshot, photo of a page or whiteboard into Markdown the person can copy, edit or download. The Markdown is AI output, so the person must be able to check it against the picture.

## Is it achieving it?
Partly. Upload, paste, convert, edit, copy, download and clear all work. But the instruction was free text only (a first-time user had to invent a focus), and once the result appeared the source image was out of sight, so checking the Markdown meant opening the file again.

## What was wrong
- No quick way to say what to focus on (tables, notes, code); the default text was the only example.
- The result could not be compared with the picture on the same screen.
- The adopted-design note was missing from the page.

## What changed
- Focus choices above the instruction: Whole image, Tables and prices, Notes and headings, Code or commands. One tap fills the instruction. The chip for the current text shows a check mark and `aria-pressed`, so it does not rely on colour. Free typing still works, and the default text is unchanged.
- "Compare with your image" on the result: a collapsed panel (native details) showing the image that made this result. It is kept only in this page session, so it is gone after a reload. It never shows a different image than the one converted.
- Clearing the page also clears that comparison.
- Adopted-design comment at the top of `VisionConverterPage.tsx`, listing the differences on purpose.
- New pure logic: `lib/presets.ts` (`presetFor`, the preset list) with `lib/presets.test.ts` (node:test, 4 tests).
- Spec `general-vision.spec.ts`: one new test for the focus choices; the empty-Convert test now waits for hydration before clicking.

## Kept on purpose
- Stored data: unchanged (Markdown only, empty instruction). No image is saved. Old results still load.
- Props, server actions, the AI call path and the consent note under the button are unchanged.
- The empty state keeps its example text (a price list becomes `| Item | Price |`). I did not add a rendered sample.

## Verified
- `presets.test.ts` (node:test, run through jiti as webui/AGENTS.md says): 4 of 4 pass.
- `npx tsc --noEmit -p .` from `webui/`: no errors in the vision folders.
- Mocked success run (convert action answered by the test, since the QA server has no model), 1366 and 390 wide, light and dark: the table renders, the compare panel opens and shows the source image, the focus chip is pressed, no sideways scrolling, no console errors on desktop.
- Real convert with the QA dummy key: the error appears as a plain message above the button, and the image and instruction stay put.
- Playwright `general-vision.spec.ts` on the QA server: 6 of 7 passed in one run, and the one failure was the Convert-without-image test. On later runs, 3 and then 2 tests were stopped at a redirect to `/login` during sign-in, before any page code ran. The sign-in helper and QA server are shared, so I did not change them.

## Not verified
- Real model output and quality (no model in QA).
- The Share button (headless Chromium has no `navigator.share`).
- Ctrl+V paste into the page, and the keyboard and screen-reader walk-through.
- Measured contrast of the pressed focus chip (primary text on a 10% primary tint). It should be close to the 4.5:1 limit; not measured.
- The compare panel after a reload: by design it is absent.

## Shared requests
None.

## Other notes
- During my run, commit `1b4bac9` ("uihu", author nij) was made by someone else. It includes my five files, with the same content I tested. I did not commit, stash or change history.
- The QA dev server showed a parse error in `features/utilities/charts/components/pages/ChartsPage.tsx` (another agent's work in progress). It did not block this page.
- One React warning ("state update on a component that hasn't mounted") showed in one run and did not return.

## Open decisions for the owner
- Keep the source image for a reload? That would store user images, which the page currently says it does not do. Recommend no.
- Pressed-chip contrast: if the primary colour fails 4.5:1, darken it in `globals.css` (same open issue as 001).
