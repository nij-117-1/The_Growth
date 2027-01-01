# Language Roleplay: design

This file describes how the two screens look and behave. The screens are listed in [flow.md](flow.md). The rules they follow are in `webui/AGENTS.md` (UI and UX rules); the differences are listed at the end under "Exceptions".

## Layout

### Roleplay Chat on desktop (1366 by 768 and 1920 wide)

- Two columns inside the app's page frame.
- **Main column** (wide): the page header with the title and the "Restart scene" control, then the scene card (once there is a line), the notices, and the chat. The chat fills the column and has a fixed height, so the composer stays in view while the transcript scrolls. The height is the screen height minus a fixed amount, bounded between a minimum and a maximum.
- **Right column** (narrower, labelled "Scene settings"): the language pair bar, the scene picker, the character, the level and the extra instructions. On narrow desktop windows the settings fall below the chat.
- Primary action: "Send message" at the bottom of the chat. The scene picker and the character are secondary.

### Roleplay Chat on a phone (below 768px)

- Full-height screen with no outer padding.
- **Header**: a back icon that opens the session list ("All sessions"), the scene title and a line "{language} · {level} · {session name}", the "Restart scene" icon, and a "Scene" button that opens the settings sheet.
- **Goal strip** (after the first line): one line with the goal. Tap to open the full goal text. The progress line sits above it.
- **Chat**: fills the rest of the screen and scrolls. The composer is pinned to the bottom, above the safe-area inset.
- **Settings sheet** (bottom sheet, up to 90% of the screen height, scrolls inside): "Scene and level" with a "Done" button at the top.

### Personas page on desktop

- Page header with a back link, the title and a one-paragraph description.
- Two columns from the large breakpoint: the form on the left (about 420px wide), the saved list on the right. Below that breakpoint the two stack.

### Personas page on a phone

- A two-button switch at the top: "Saved" (with the count) and "Edit persona" or "New persona". One panel shows at a time.
- The form has a sticky area at the bottom with the "Save persona" or "Save changes" button, above the safe-area inset.

## Patterns and where they appear

- **Card**: the scene card and the coach block (`SceneCard.tsx`, `CoachFeedback.tsx`); the settings panel and the form and list panels on the personas page.
- **Disclosure** (native `<details>`): "Describe your own with AI", "Character" (desktop settings), "More options" (extra instructions), the goal strip on phones, the older coach notes, and "Show help" for a reply's reading and translation.
- **Bottom sheet**: the phone settings (`RoleplayPhoneView.tsx`).
- **Chat bubbles**: the learner's lines on the right in the primary colour; the character's lines on the left on a muted surface with the label "Character (AI-generated)" (`ChatParts.tsx`, `RoleplayTranscript.tsx`).
- **Form**: the scene hint, the persona form (name and character), and the extra instructions.
- **List**: the saved personas, with a divider between items (`RoleplayRolesPage.tsx`).
- **Dialog-like confirm**: the two-tap confirm on "Restart scene" (`ChatHeaderActions.tsx`) and on "Delete" (persona list). The browser's confirm is used once for discarding unsaved form text.
- **Notice**: a bordered muted strip with a short message and one or two buttons (the "New scene" undo, the "Your chat is still here" offer, the language note).
- **Segmented switch**: the phone "Saved" / "Edit persona" choice (buttons with pressed state).

## Colour roles

The screens use theme roles only, not raw colour codes. The roles used:

- **Primary action**: the default button (send, save, "Practise", "Save persona").
- **Secondary action**: outlined buttons ("Draft with AI", "Surprise me", "Copy chat", "Show help").
- **Ghost action**: text-only buttons ("Start new", "Keep this chat", "Redo my last line").
- **Destructive**: error text and the second tap of a delete ("Delete for good?", "Tap again to discard chat").
- **Success**: the goal-reached icon and text, and the "Saved" message.
- **Muted text**: hints, the progress line, the persona preview and the coach notes.
- **Card surface**: the settings panel, the scene card and the coach block.
- **Notice surface**: a muted strip with a border for the notices.
- **Learner bubble**: the primary action colour with its text colour.
- **Character bubble**: the muted surface with the text colour.

No hard-coded colours were found in the files read for this app.

## Type and spacing the code relies on

- **Chat text**: learner lines at the base size on phones and the small size on desktop; the character's reply uses the compact markdown size.
- **Headings**: the chat title on phones is base size, semibold, one line (truncated). The personas page title is extra-large on small screens and 2xl from the small breakpoint. Section titles on the scene card are small semibold.
- **Helper text**: extra-small muted text under fields and under the chat.
- **Touch targets**: interactive controls are 44px tall or wide on phones (`h-11`, `size-11`). On desktop they are 32px (`md:h-8`), which the project rules allow for a mouse. The phone send button is 44px square.
- **Spacing**: stacked sections use a 3 or 4 unit gap; cards use 3 units of padding; the chat log uses a 3 unit gap between bubbles.
- **Phone bottom padding**: the composer and the persona save area add the device's bottom safe-area inset.

## Interaction rules

- **Destructive actions**:
  - "Restart scene" asks for a second tap within about four seconds. The second tap clears the chat, the draft and the session seed.
  - Delete of a persona asks for a second tap ("Delete for good?"). Leaving the button cancels the first tap. The button's screen-reader label names the persona ("Confirm: delete {name}").
  - Discarding unsaved form text on the personas page uses the browser's confirm ("Discard the unsaved changes in the form?").
- **Undo**: after a scene change that replaced a chat, "Undo" restores the earlier scene and chat. It works only while the page stays open.
- **Progressive disclosure**: the character, the scene hint, the extra instructions, the reply's help, the older coach notes and the goal text on phones are collapsed until opened.
- **AI output**: character lines are labelled "Character (AI-generated)". Draft personas are not saved until the learner presses "Save persona". The personas page says "Your idea and the names of your personas are sent to the AI model."
- **Regenerate and correct**: a scene can be written again with the AI; a persona can be drafted again; the character text can be edited before or during the chat, with changes applied from the next line.
- **Keyboard**:
  - Enter sends the message; Shift+Enter adds a new line. The hint for this is shown only on wide screens.
  - Disclosures and buttons show a visible focus ring (`focus-visible:ring-2` with the ring colour).
  - Icon-only controls have labels: "All sessions", "Send message", "Save name", "Cancel rename", "Rename {name}", "Delete {name}", "Edit {name}", "Practise with {name}".
- **Screen readers**:
  - The conversation is a log region labelled "Conversation" with polite live updates.
  - Errors use the alert role (for example the chat error, the scene error, the persona field messages).
  - Progress and notices use the status role ("Replying", "Loading your personas…", the progress line, the saved notice).
  - The settings sheet has a title and a description.
- **Reduced motion**: the chat's auto-scroll drops smooth scrolling when reduced motion is set (`ChatParts.tsx`). The typing dots and the personas page spinner animate only when motion is allowed (`motion-safe:`). The settings chevron does not animate when reduced motion is set. The send-button spinner does not check reduced motion (see Exceptions).
- **Light and dark**: the colour roles above are theme-based, so both themes follow the app's theme. Contrast was not measured.

## Exceptions to the project UI rules (`webui/AGENTS.md`)

- **Adopted design on the chat page.** `RoleplayPage.tsx` opens with an "Adopted design" comment (design-lab, 2026-12-30). It differs from the default layout on purpose, as the comment says:
  - on desktop, the conversation is the main column and the scene settings are a side panel, not a form before the chat;
  - the character and the AI-writer fields sit behind disclosures;
  - a progress line is worked out from the coach notes, so the learner can see how the conversation is going.
- **"Redo my last line" has no confirm and no undo.** It removes the last learner line and the character's reply after it, and puts the learner's line back in the box. The rule asks for a confirm or an undo for destructive actions. The code gives no reason.
- **The coach block is not labelled as AI-generated.** It reads "Coach Feedback" with a fluency score; only the character's lines carry the "(AI-generated)" label. The rule asks for AI output to be labelled. The code gives no reason.
- **Delete on the personas page names the persona only in a screen-reader label.** The visible second-tap text reads "Delete for good?". The rule asks for a confirm that names the object. Partly met.
- **Undo after a scene change lasts only while the page is open.** A reload loses it. The code gives no reason.
- **The send-button spinner does not respect reduced motion.** `ChatSurface.tsx` uses a plain spin class while a reply is pending. The rule asks for `prefers-reduced-motion` to be respected. The code gives no reason.
- **Some loading texts name the thing being loaded, not a step.** "Loading your personas…" and "Loading your sessions" name the data, not a step. The rule asks for the step to be named. The chat's loading texts ("Writing the scene…", "Replying") do name the step.
- **Desktop targets are 32px tall** (`md:h-8`). The rule sets 44px for phones only, so this is within the rule and is listed here only for reference.
