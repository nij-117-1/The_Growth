# Vision Converter
Status: stays as is
Address: `/general/vision`
## Purpose
Turn a screenshot, photo of a page, table or whiteboard into Markdown, without retyping.
## What is inside
One page.
- Image upload (PNG, JPG, WEBP), focus presets, optional instruction.
- Result: Markdown to edit, copy, download or share.
- Keeps the last result per person. The instruction draft stays in the browser.
## Design
Tool page (`../changes/DESIGN.md`). No shared game block. Theme tokens only, so the Quest look reaches it through them.
```
Desktop                  Phone
┌ image ──┬ Markdown ┐   ┌ image     ┐
│ focus   │ edit     │   │ [Convert] │
│[Convert]│ copy     │   │ Markdown  │
└─────────┴──────────┘   └───────────┘
```
Main button: convert. The result is labelled as AI-generated, with a note to check it.
- Empty: "No conversion yet" with an example.
- Loading: the button shows it is working.
- Error: wrong file type or no image is said next to the field.
- Done: the Markdown with its actions.
## Flow
Choose an image, pick a focus, convert, check against the original, copy or download.
## Connections
- Comes from: `/general` (the Tools area from S12, `../changes/tools.md`), search and the menu.
- Goes to: no other app page. The Markdown is copied, downloaded or shared.
- Reads: the last saved result and the AI model. The image is shrunk in the browser and sent to the AI.
- Writes: the last result, per person. No activity log key, proof or XP. No time beat.
## Skill and modes
None. Tools are outside the game (K03 in `../MERGE_MAP.md`). No skill is sent to the AI, and there is no Practice/Test.
## Build
No page change. S12 may title `/general` "Tools" and update navigation (`../changes/tools.md`). S13 changes theme tokens only.
## Done when
- A photo of a table becomes Markdown.
- After a reload the last result is still there.
- No Finish panel, XP, rank, quest or switch appears.
- `/general/*` counts no time (S03).
## Discussion points
- A "Next step" link: proposal is none yet (suggested, not decided). Other option: an "Open in Markdown Viewer" link (`general-markdown-viewer.md`).
## Decisions
