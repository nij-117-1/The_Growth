# /learn/reader
Status: stays as is
Address: `/learn/reader`

## Purpose
A person opens it to read and mark up their own PDFs.

## What is inside
One app with two pages.
- Library (`/learn/reader`): PDFs of the active subject, search, star, rename, download, delete, reading progress. Adding needs an active subject.
- Reader (`/learn/reader/[id]`): read, mark, save words, ask about the PDF. Panel for contents, marks, search and ask. Progress and marks are saved.

## Design
Phone: one column, the panel is a sheet (not checked). Desktop: pages with a side panel.
```
Library: [ Search your library ]  [ Add PDF ]
Reader:  < Back  [tools]  Ask | Search | Contents
         ┌ Document pages ──────┐ ┌ Panel ┐
         │                      │ │ Test me on this chapter
```
Blocks: Handoff. Finish panel only if a finish point is agreed.
Main button: add a PDF in the library, continue reading inside.
- Empty: "Your library is empty". With no subject, "Choose a subject on Learn".
- Loading: name the step.
- Error: say what failed, with "Try again".
- Done: none today. Reading has no finish point.

## Flow
Open a PDF, read and mark, then "Test me on this chapter".

## Connections
- Comes from: the menu and `sources.md` ("Read later", only if G23 is approved).
- Goes to: `test.md` (`/test-yourself/mcq`) with the chapter title as topic. Never the document name.
- The "Choose a subject" link points to `/learn`. It moves to `skills.md` (`/skills`) if `/learn` is retired (S12).
- Reads: documents of the active subject. Writes: progress, marks, words. No log entry and no XP today.

## Skill and modes
No switch and no subskill: a document belongs to its subject. No Practice/Test.

## Build
`../STEPS.md`: W06, S12. Guide: `../changes/learn.md`.

## Done when
- Documents list and open as before.
- The test opens with the chapter title.
- Turning pages logs nothing.

## Discussion points
- Reader is not a training app, so no Finish panel (suggested, not decided). Other: a checked finish action with a fixed label.

## Decisions
