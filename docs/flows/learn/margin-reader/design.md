# Margin Reader: design

## Layout

### Desktop (1366 by 768 and wider)

- Library: a page capped at the `max-w-6xl` width, with the Continue card above the document grid.
- Reader: a full-screen view for reading. The page is the main area; the tool bar sits at the bottom.
- The side panel (Contents, Marks, Search, Ask) was not checked for its exact position beside the page.

### Phone and tablet

- Library: one column of cards; the search box is full width.
- Reader: the page fills the width. The mark editor opens as a sheet (`Sheet` in `ReaderView.tsx`). How the side panel is shown on phones was not verified.
- Shared Learn layout rule: at tablet and landscape-phone widths, inputs, selects, and buttons are at least 44 pixels tall, and field text is 16 pixels so iOS does not zoom (`webui/src/app/(authenticated)/learn/layout.tsx`).

## Patterns

- **Card:** document cards in the library, and the Continue card.
- **Grid or flat list:** grid by default; flat list while searching or filtering to starred.
- **Menu:** a dropdown per document with Rename and Delete (Delete in red text).
- **Dialogs:** Rename (a form dialog with the field "Title" and the button "Save"); Delete (a confirm dialog naming the document and the number of marks).
- **Tabs:** the side panel's four tabs.
- **Tool bar:** icon buttons, each with an `aria-label` and a `title`; a hint line under the bar explains what the selected tool does.
- **Segmented choice:** Quick or Deep; This page, This chapter, Whole book.
- **Sheet:** the mark editor.

## Colour roles

- **Mark colours:** yellow, green, blue, and pink (the four `MARK_COLORS`), used for highlights, the pen, and notes.
- **Primary action:** Add PDF, Save, Send question.
- **Destructive:** the Delete menu item (red text, `text-destructive`).
- **Muted text:** hints, the "Page N of M" line, and the empty-state text.

## Type and spacing

- Library title: 2xl, bold.
- Hints and captions: small muted text.

## Interaction rules

- Delete needs a confirm dialog that names the document and says "This cannot be undone."
- Rename changes only the title in the library, and the dialog says so.
- The Ask box accepts up to 2000 characters.
- Tapping a tool changes what a tap does on the page; the hint under the tool bar says what happens.
- Ask: Stop ends the answer; New chat clears the chat.
- The page keeps a chosen point in place when zoom or rotation changes (the layout code's comment in `ReaderView.tsx`).
- Touch zoom is handled by `components/useZoomGestures.ts`; how it behaves on a phone was not run.

## Exceptions to the project UI rules (webui/AGENTS.md)

- **Full-screen reading view.** The reader is a full-screen view, without the normal page header; the library keeps the header. The code says only "The full-screen reader." No other reason is written.
- **Mark editor as a sheet.** The mark editor opens as a sheet over the page, so the page stays in view. No reason is written in the code.
