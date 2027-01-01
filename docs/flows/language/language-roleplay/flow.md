# Language Roleplay: flow

## Order of the screens

1. **Open Roleplay Chat** at `/linguistic/roleplay`. The session picker opens first, on "Your roleplay sessions" (see page 2).
2. **Open a session or create one** with "New session". The chat opens (page 1).
   - Branch: if the address has `?place=<id>` (from the Everyday page or the Today page), the place scene is loaded. If a chat already has lines, the scene is not loaded; the page offers it instead ("Start that scene" or "Keep this chat").
   - Branch: if the address has `?persona=<key>` (from the persona manager's "Practise" button), the saved persona is loaded, or "That persona could not be loaded." is shown if it is not found. Both parameters are removed from the address once read.
   - Branch: the chat and its parameters are read only after a session is open. Until then the list shows (see Open questions in [README.md](README.md)).
3. **Choose a scene** in the scene settings (right column on desktop; the "Scene" button on phones). Options: a saved persona, a built-in scene, "Surprise me", or "Create scene with AI" with an optional hint. The scene's persona text then appears under "Character".
4. **Send the first line**. The learner types in the composer and sends it. The character replies, and the coach notes appear under the reply.
   - Branch: an empty message does nothing. If no language pair is saved, no persona is set, or the message is too long, the page shows an error and keeps the text in the box.
   - Branch: if the model call fails, the line goes back into the box with an error.
5. **Keep the conversation going**, with "Show help", "Coach notes", "Redo my last line" and "Copy chat" on each reply.
6. **Change or restart**: "Restart scene" clears the chat after a second tap. Loading another scene while a chat has lines keeps the old chat and offers "Undo" (while the page stays open).
7. **Manage personas** (optional): "Manage my personas" opens `/linguistic/roleplay/roles` (page 3). "Back to Roleplay Chat" returns to step 2.

## Page 1: Roleplay Chat

- **Identity**
  - Route: `/linguistic/roleplay`.
  - Source: `webui/src/app/(authenticated)/linguistic/roleplay/page.tsx` (server page) renders `RoleplayPage` (`webui/src/features/linguistic/roleplay/components/pages/RoleplayPage.tsx`, client component) inside `ToolSessions`.
  - Route group `(authenticated)` is not part of the URL.
  - Phone and desktop are one route; the layout switches at 768px.
- **Purpose**: practise a conversation with a character in the target language, with a coach note on each line.
- **Layout regions (desktop, 1366 by 768 and wider)**
  1. Page header (title, description, "Restart scene" and the save status).
  2. Main column: the scene card (once there is a line), the notices, and the chat.
  3. Right column: "Scene settings" (language pair, scene picker, character, level, extra instructions).
- **Layout regions (phone, below 768px)**
  1. Header: "All sessions" icon button, the title, the line "{language} · {level} · {session name}", the restart control, and the "Scene" button.
  2. Optional offline notice.
  3. Progress line and a goal strip (a collapsible line that opens the full goal).
  4. Chat, filling the rest of the screen, with the composer at the bottom.
  5. Bottom sheet "Scene and level" with the scene settings.
- **On-screen text, desktop**
  - Header (`RoleplayPage.tsx`):
    - Title: "Roleplay Chat".
    - Description: "Practise a conversation in your target language. The character stays in role, and a coach corrects each of your lines."
    - Restart button: "Restart scene". On the second tap: "Tap again to discard chat" (`ChatHeaderActions.tsx`).
    - Save status (`DraftStatus.tsx`): "Saving…", "Saved to your account", "Saved on this device only", "Draft saved locally", "Not saved. Retrying".
  - Scene settings (`components/chat/SceneForm.tsx`, panel label "Scene settings" from `RoleplayPage.tsx`):
    - Language pair bar (`ToolLanguagePair.tsx`), when no pair is saved: "Choose a language pair before using this tool." with the button "Choose a pair".
    - "Scene", select placeholder "Choose a scene", groups "My personas" and "Everyday scenes".
    - "Surprise me".
    - "Manage my personas".
    - Disclosure "Describe your own with AI". Inside: "Or describe your own (optional)", placeholder "e.g. returning a broken kettle", hint "Sent to the AI model, which writes the scene. Empty gives a new one.", button "Create scene with AI".
    - Disclosure "Character" (shows the persona text when closed). Field "Who you are talking to", placeholder "e.g. You are a grumpy Parisian waiter.", hint "Edit freely. Sent to the AI with every line; changes apply from your next one."
    - "Your level" (select).
    - Disclosure "More options" containing "Extra instructions", placeholder "e.g. Speak slowly and use simple words.".
  - Scene card (`components/chat/SceneCard.tsx`):
    - "Your goal: " (or "Goal reached: " once the coach marks it reached).
    - Empty persona: "Choose a scene, or describe who you want to talk to."
    - Example text before the first line: "Type the first line in {language}. The character answers, and a coach corrects you. Or try another scene:"
  - Notices (`RoleplayPage.tsx`):
    - "New scene. Your earlier chat was cleared." with "Undo".
    - "Your chat is still here. Switch to “{title}”?" with "Start that scene" and "Keep this chat".
    - "This chat started in {chatLanguage}; new replies will be in {targetLanguage}. Use “Restart scene” for a clean start."
  - Chat (`components/chat/RoleplayTranscript.tsx`, `components/ChatSurface.tsx`):
    - Empty state: "You speak first", hint "Greet the character or ask for something, in {language}. Mistakes are fine: that is what the coach is for."
    - Character lines: "Character (AI-generated)", "Show help" / "Hide help", "Coach notes · fluency {n}/10" (for older replies, folded).
    - Under the last reply: "Redo my last line" and "Copy chat", which shows "Copied" for two seconds.
    - Coach block (`components/CoachFeedback.tsx`): "Coach Feedback", "Fluency {n}/10", " · Goal reached" when reached.
    - Waiting: "Replying" (status) while the model answers.
    - Composer: field label "Your message", placeholder "Say something in {language}…", button "Send message", and on wide screens only, "Enter to send · Shift+Enter for a new line".
- **On-screen text, phone**
  - Header: "All sessions" (icon), "Scene" (button), "Scene and level" (sheet title), "Done" (sheet button), "Choose or describe the scene, the character and your level." (screen-reader text for the sheet).
  - Offline notice: "Can't reach the server, so this work is saved on this device only." (`RoleplayPhoneView.tsx`).
  - Goal strip: "Goal reached: ", "Your goal: " or "Scene: ".
  - Progress line (`lib/progress.ts`): "{n} line" or "{n} lines", then " · waiting for coach notes" or " · average fluency {x}/10". Empty before the first line.
- **States**
  - **Empty** (no lines yet): the scene card with "Your goal" and two or three example scenes (the three are "Ordering at a busy café", "Doctor's appointment" and "Checking into a hotel"; the one loaded is left out), then "You speak first" in the chat. The default scene on first visit is "Ordering at a busy café".
  - **Loading, scene**: "Writing the scene…" on the button (desktop) and as status text on phones.
  - **Loading, reply**: the "Replying" status under the transcript. The learner's line stays in the chat and the box is empty.
  - **Error, scene**: shown under the scene settings as an alert. The persona text is unchanged.
  - **Error, message**: the alert above the composer. Possible texts:
    - "Choose a language pair first. Your message is still in the box."
    - "Choose a scene or describe who you are talking to first." (the text stays in the box)
    - "Keep one message under {MESSAGE_MAX} characters (yours has {n})." (the text stays in the box; the limit is 2000)
    - "{failure} Your message was not sent. It is back in the box." where `failure` is one of "Could not reach the server.", "The AI request failed. Check your model in Settings > AI, then try again." or the schema message from the model.
    - "Could not copy. Select the text and copy it by hand." (copy failed)
    - "That place could not be found." (unknown `?place=` id)
  - **Success**: the reply appears with the coach block and the next actions "Redo my last line", "Copy chat", "Show help". If the goal is reached, "Goal reached" appears in the scene card and the coach block.
- **Actions**
  - "Restart scene": clears the chat, the draft and the session seed after a second tap within 4 seconds. Disabled when there are no lines.
  - "Undo" (after a scene change): restores the previous scene and chat. Only for the current page visit.
  - "Start that scene" / "Keep this chat": answer the offer for a linked place.
  - "Surprise me": loads a different built-in scene at random.
  - Scene picker: loads a saved persona or a built-in scene.
  - "Create scene with AI": writes a scene from the hint. The scene loads at once (no separate confirm).
  - Editing "Who you are talking to" changes the persona for the next line; the scene title becomes "Your own scene".
  - "Redo my last line": removes the last learner line and the reply after it, and puts the learner line back in the box. No confirm and no undo.
  - "Copy chat": copies the chat as Markdown, with the coach notes as quotes.
  - "Send message" or Enter: sends the line. Shift+Enter adds a new line.
  - "Show help" / "Hide help": reading and translation of a reply.
  - "Coach notes · fluency …": expands older coach notes.
- **Data on this page**: the settings, the chat, the draft, and the session list. See [data.md](data.md).

## Page 2: Session list (inside Roleplay Chat)

- **Identity**
  - Same route as page 1. Shown by `ToolSessions` in picker mode (`webui/src/features/sessions/components/tool-sessions.tsx`, list from `session-list.tsx`).
  - It is a view, not a separate address.
- **Purpose**: choose or start a session for roleplay. Each session keeps its own chat, settings and draft.
- **Layout regions**
  1. Heading and description.
  2. "New session" button (on phones it sits at the bottom of the screen).
  3. Offline notice, if the server cannot be reached.
  4. The list of sessions (name, active marker, rename, duplicate, delete).
- **On-screen text**
  - Heading: "Your roleplay sessions" (the label "roleplay" comes from the page).
  - Description: "Pick up where you left off or start a new one. Each session keeps its own inputs and results, on every device."
  - Button: "New session".
  - Empty list: "No sessions yet. Start a new one to begin."
  - Loading: "Loading your sessions" (status).
  - Delete confirm: "Tap again to delete" (menu) and "Delete?" (row button). Delete is two taps; the first tap waits a few seconds before it resets.
  - Limits: "Session limit reached. Delete an old session first." (shown when the limit of 100 sessions per tool is reached; `session-repo.ts`).
- **States**
  - **Empty**: "No sessions yet. Start a new one to begin." The "New session" button is always there.
  - **Loading**: "Loading your sessions".
  - **Offline**: "Can't reach the server, so this work is saved on this device only." at the top of the list.
  - **Success**: opening a session shows the chat (page 1).
- **Actions**
  - "New session": creates a session with the name "New session" and opens it.
  - Open a session: shows its chat.
  - Rename, duplicate and delete: work on any session. Deleting the last session leaves a fresh empty one.
- **Data on this page**: the session list. See [data.md](data.md).

## Page 3: My roleplay personas

- **Identity**
  - Route: `/linguistic/roleplay/roles`.
  - Source: `webui/src/app/(authenticated)/linguistic/roleplay/roles/page.tsx` renders `RoleplayRolesPage` (`webui/src/features/linguistic/roleplay/components/pages/RoleplayRolesPage.tsx`, client component).
  - It does not use the session picker.
- **Purpose**: save the characters the learner wants to practise with again, write them by hand or have the AI draft them, then edit, delete or practise with them.
- **Layout regions**
  1. Header: a back link to Roleplay Chat, the title, and the description.
  2. On phones, a two-button switch: the saved list or the form.
  3. Left (form): "New persona" or "Edit “{name}”". Contains the "Let AI write it (optional)" box, the name field, the character field, and the save area.
  4. Right (list): "Saved personas" with the count.
- **On-screen text**
  - Header: "Back to Roleplay Chat", "My roleplay personas", "Save the characters you want to practise with again, such as your landlord or a job interviewer. Chats that already started keep their text."
  - Phone switch: "Saved" (with the count), "Edit persona" or "New persona".
  - AI box: "Let AI write it (optional)", placeholder "e.g. a sleepy night-shift pharmacist", hint "Your idea and the names of your personas are sent to the AI model.", button "Draft with AI" (while working: "Writing…").
  - Example ideas (only when the list is empty): "Or try an example idea:", "Draft with AI: a strict job interviewer", "Draft with AI: a chatty neighbour".
  - "Bring back my text" (after an AI draft replaced the form).
  - Name field: label "Name", placeholder "e.g. My landlord", hint "Not case-sensitive." for new personas, or "A saved name cannot change." when editing.
  - Character field: label "Who is this character?", placeholder "You are my landlord. You are friendly but careful with money." with the second line "Goal for the learner: ask for the heating to be repaired.", hint "Start with “You are…”. Add a line “Goal for the learner: …” to see your goal in the chat."
  - Save button: "Save persona" (new) or "Save changes" (editing). While working: "Saving…". When editing, it is disabled until the character text changes.
  - "Start new" (when editing or when the form has text).
  - Success notices: "AI draft ready. Review it, then save.", "Saved “{label}”.", "Deleted “{label}”.".
  - Errors: "Could not reach the server. Please try again." (the list shows "Retry" after a failed load).
  - List:
    - Empty: "No personas saved yet", "Pick an idea and the AI drafts a character you can edit. Nothing is saved until you save it.", and on phones "Write my own".
    - Loading: "Loading your personas…".
    - Items: the name, "Goal: {goal}" when the persona has a goal line, the character text, and the buttons "Practise", "Edit", "Delete".
    - Delete, first tap: "Delete for good?" (red). Second tap deletes. Moving away cancels it.
    - Unsaved changes, before switching persona: "Discard the unsaved changes in the form?" (browser confirm).
- **States**
  - **Empty**: the "No personas saved yet" message with the example ideas in the AI box.
  - **Loading**: "Loading your personas…".
  - **Error, list**: alert text and "Retry".
  - **Error, AI draft or save**: alert under the form. The learner's text stays in the form.
  - **Error, name or character**: the field message turns red and the field is focused. Messages come from `RoleSaveSchema`: "Name is required", "Name is too long", "Prompt is required", "Prompt is too long". A duplicate name returns "A persona with this name already exists." from the server.
  - **Success**: "Saved “{label}”." and the form shows the saved persona; "Practise" and "Edit" are next to it in the list.
- **Actions**
  - "Draft with AI" (and the example ideas): asks the AI for a name and a character. Nothing is saved; the draft fills the form. "Bring back my text" returns the previous text.
  - "Save persona" / "Save changes": saves. Editing changes only the character text; the name cannot change.
  - "Start new": clears the form after a confirm if there are unsaved changes.
  - "Edit": loads a persona into the form (with the same confirm).
  - "Practise": opens `/linguistic/roleplay?persona=<key>`.
  - "Delete": two taps; names the persona in the button's screen-reader label ("Confirm: delete {name}").
- **Data on this page**: the persona file. See [data.md](data.md).

## Pages not owned by this app

- `/linguistic/language-tester/roleplay` redirects to `/linguistic/roleplay`. This is a redirect only; the old address is part of the Language Quiz app. See [Language Quiz](../language-quiz/README.md).
