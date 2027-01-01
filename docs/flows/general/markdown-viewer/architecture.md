# Markdown Viewer: architecture

## Parts

- **Page route** `webui/src/app/(authenticated)/general/markdown-viewer/page.tsx`: a server component. It reads the signed-in identity with `getCurrentIdentity` and passes the username to the page as `owner`, which only scopes the browser copy of the text. It sets the browser title.
- **MarkdownViewerPage** `webui/src/features/utilities/markdown-viewer/components/pages/MarkdownViewerPage.tsx` (client): the header, the desktop toolbar (**Open file**, **Download**, **Copy**, **Sample**, **Clear**), the phone tabs and the overflow menu, the editor, the preview, the **Sections** list, and the confirmation dialog. It holds all state in the browser.
- **Preview helpers** `webui/src/features/utilities/markdown-viewer/lib/preview.ts` (pure): `frontMatterAsCode` (shows a YAML front-matter block as a code block), `outlineFromMarkdown` (builds the **Sections** list from the headings), `slugify` and `findAnchorTarget` (find the target of an in-page link such as `#setup` by heading text).
- **MarkdownContent** `webui/src/components/ui/markdown-content.tsx` (shared client component): renders Markdown with GitHub-style extras (`remark-gfm`), maths (`remark-math` with `rehype-katex`, on by default), and the **Listen** control.
- **ListenButton** `webui/src/features/voice/components/ListenButton.tsx` and `webui/src/features/voice/lib/speaker.ts`: read the text aloud, with the browser voice or the app's speech route.
- **VoiceTextarea** `webui/src/features/voice` (shared): the editor's text area with voice input support.
- **Tests:** `webui/src/features/utilities/markdown-viewer/lib/preview.test.ts` covers the pure helpers.

## Server and browser split

- **Browser:** everything the person does to the text: editing, saving to local storage, copying, downloading, opening a file, the sections list, and the preview.
- **Server:** only the page load, which reads the signed-in identity. The text never goes to the server through this page.
- **Why it matters:** the document is private to the browser. The app stores nothing for the person on the server, so the document is not in the app data folder. The only server call that can carry the text is the speech route, and only when the Listen control uses server voice.

## Request path

```
Page load → getCurrentIdentity (server) → owner (username) → MarkdownViewerPage
  → useEffect: read localStorage key "tools.markdown-viewer.content.v1:<owner>"
      → saved text, or the sample document when nothing is saved
Typing → updateContent → setState + localStorage.setItem (every change)
  → on failure: "Not saved in this browser" status and one toast per failure
Preview → frontMatterAsCode → MarkdownContent (remark-gfm, remark-math, rehype-katex)
  → Listen (optional) → speak → browser voice, or POST /api/voice/speak when server voice is set up
Open file → file.text() in the browser (no upload) → confirm if text exists → replace
Download → Blob in the browser → link click → object URL revoked
```

## Connections to other apps

- None. The text is not shared with Notes, the Markdown files of other apps, or any other store. Notes is a separate app (`personal/notes`) with its own storage.

## AI and external calls

- **No AI model** is called by this app.
- **Speech (optional):** the **Listen** control appears under the preview (the shared `MarkdownContent` has it on by default, and this page does not turn it off). It reads the text aloud after removing the Markdown marks.
  - Browser voice: nothing leaves the browser.
  - Server voice: when the person has set up text-to-speech, each passage of the text is sent to `POST /api/voice/speak`. If the server voice is not set up, the browser voice is used.
- **Raw HTML** in the document is not rendered as HTML: the Markdown renderer has no raw-HTML plugin. How the tags are shown (escaped or dropped) was not run.
- **Personal data:** the document may hold personal information. It is kept only in this browser, but the speech route receives the passage it reads, when server voice is used. eu-compliance-review applies to that speech path.
