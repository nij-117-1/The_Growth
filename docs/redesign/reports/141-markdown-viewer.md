# 141 Markdown Viewer (/general/markdown-viewer)

Goal: read a Markdown file properly formatted, or write one and check how it looks. The page already had a split editor and preview, phone tabs, confirm dialogs, and a preview empty state with an example. Verdict: Partly. Long documents had no way to find a section, and the page did not say whether the text was saved.

## What was wrong
- A long document could only be read by scrolling. Heading links worked only if the document wrote them by hand.
- The only save signal was a toast when saving failed. Nothing showed that the text was saved in normal use.
- Phone buttons carried hand-added 44px classes, while the shared Button already gives 44px on touch screens.

## What changed
- Sections list: a native details control in the Preview heading row (desktop) or above the preview (phone). It lists every heading, indented by level. Tapping one closes the list and scrolls the preview to that heading. It opens as a popover, so the editor and preview columns stay the same height.
- Save state: the stats line reads "Saved in this browser", or "Not saved in this browser" in red when the write fails. Saving moved from an effect into the change handler, so no effect sets state.
- Phone buttons, the overflow menu, and the confirm dialog use the Button's built-in 44px size. The phone tabs keep an explicit 44px height.
- New pure function `outlineFromMarkdown` in `lib/preview.ts`: skips fenced code and front matter, strips closing hashes and emphasis, skips empty headings.
- Unchanged: storage key and format, owner scoping, copy, download, open file, clear, sample, confirm wording, and the preview empty state.

## Verified
- Type check: `tsc --noEmit` has no errors in the markdown-viewer folders. Two errors remain in live-transcription (another agent's work in progress).
- ESLint on the markdown-viewer folder and route: clean.
- Unit tests: `preview.test.ts`, 24 of 24 pass, including 6 new outline cases.
- Screenshots (qa141, 1366 and 390, light and dark): no sideways overflow, no console errors. Desktop columns line up.
- Browser script (qa141, light and dark, 21 checks each): a 42-heading document shows "Sections (42)". The popover does not push the preview down. A jump puts the heading at the top of the preview (desktop) or in the viewport (phone). Keyboard Enter opens the list. A simulated storage failure shows "Not saved in this browser" and one toast, and a reload keeps the earlier text. Phone list rows and the summary are 44px tall. Dialog buttons are 44px computed. No page errors.
- Download (qa141): file name is document.md, and the toast shows.
- Spec `general-markdown-viewer.spec.ts`: I added a Sections test and a save-state assertion. The new Sections test passed in one run. The other tests failed in most runs at sign-in: the spec signs in as e2e095 through the real form and stayed on /login. Not caused by this page, but this run did not show a clean full pass.

## Not verified
- Screen reader and full keyboard walk-through.
- Filled AI output: this page has no model calls.
- Phone Preview with the sticky app header: the jumped heading sits just below the header on phone, but I did not check every heading position.
- Real touch devices (emulated only).
- Long documents beyond about 40 sections, and very large files.

## Shared requests
None.

## Open decisions for the owner
- The spec signs in as e2e095, not the QA account qa141. Its sign-in failed in most runs on the shared QA server. Decide whether to switch it to a dedicated account or to fix the QA login timing.
- Not built, for the owner to choose: drag and drop a .md file onto the editor, a reading-only full-width mode on desktop, and several saved documents instead of one.
