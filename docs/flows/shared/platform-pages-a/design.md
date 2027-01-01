# Design: platform pages (part A)

This file describes how the 27 pages look and behave, as the code sets it. The project's UI rules are in `webui/AGENTS.md`. Where a page differs from those rules, the difference is listed at the end, as the rules ask.

Browser checks were not run for this file. Sizes and colours come from the class names in the code, not from a rendered page (OQ-8 in the README).

## Layout

**Desktop (1366 by 768 and wider)**

- Most pages sit in a single column with a capped width:
  - Admin pages and the Agent Builder pages use a full-width stack (`space-y-6`). The billing and settings pages cap the width at about 5xl, and use two columns from the large breakpoint (`lg:grid-cols-2`).
  - Settings pages (account, AI, Quest) cap the width at 3xl and centre the column.
  - The chat page fills the window. It removes the frame's padding and sets its height from the window height, minus the navbar and the chat bar.
- Side menus: the Admin area and the Agent Builder have a side menu on the left. The Agent Builder menu has groups "Build" and "Use" for everyone, and "Admin" (Approvals, Traces) only for admins. The Admin area menu has one group, "Management".
- Breadcrumbs appear above the page in the Agent Builder.
- The settings tabs sit in a row at the top of the settings pages, with a bottom border.

**Phone (below the medium breakpoint)**

- The shared page class `PHONE_PAGE` (`features/agent-builder/components/phone-page.ts`) does three things: it tightens the vertical spacing (`space-y-4` instead of `space-y-6`), makes the page title smaller (`text-xl`) and lets long titles wrap, and hides the icon beside the title and reduces the bottom padding of the header.
- Below the medium breakpoint, the Agent Builder menu is not shown beside the page; the navbar drawer lists its pages instead (the comment in the layout says so).
- On phones, the "All prompts" and "All skills" buttons on the detail pages are hidden, because the breadcrumb is used to go back.
- On phones, the settings tabs hide some words: the Quest tab shows only "On" or "Off", and the "Set up" mark shows only its dot.
- Buttons are 44 pixels tall on phones (`h-11`) and 32 pixels on desktop (`md:h-8`). This is used on the list buttons, the skill buttons and the action buttons. Full-width buttons on the smallest screens (`max-sm:w-full`) are used on the prompt and skill detail pages.

## Patterns

- **Page header:** most pages start with the shared `PageHeader` (an icon, a title and a one-line description). The account, AI and Quest settings pages use a plain heading block instead. Browser titles are set with `SetPageTitle` on most pages.
- **Status list:** a list of short lines, each with a label, a value, a short detail and an optional next step. Used on `/admin/billing` ("Connected now") and `/admin/settings` ("Live now").
- **Cards:** bordered panels on the surface colour with a title and a description. Used on billing (two cards), the account profile section, and the settings profile.
- **Form:** the studio editor (name, description and a multi-line body), the profile editor, the announcement editor, the shared AI form, the profiles manager and the Quest form. Field labels are in the text sections of `flow.md`.
- **List with filters:** the user list (filter values all, active, pending, inactive) and the trace list (search, agent, service, errors only, page of 25). Both are children of the page (text not read, OQ-1).
- **Tabs and switchers:**
  - The settings tabs (a navigation block labelled "Settings") for Account, AI and speech, and Quest mode. The current one is marked by its link state.
  - The skill buttons on the by-skill, subject and chat pages. The current one is marked with `aria-current`.
- **Disclosure (collapsed section):** native `details` elements. Used for "What can each role do?" and "Recent security and admin activity" on `/admin/users`, and for "Speech" on `/settings/ai`.
- **Empty state:** a centred block with an icon, a title, a sentence that gives a real example, and a button. Used on `/agent-builder/by-skill` and `/agent-builder/subject` ("No skills yet" with "Add your first skill").
- **Message box:** a bordered, centred box with a short message and buttons. Used on the traces pages for non-admins.
- **Alert line:** a line in the error colour with `role="alert"`, used when a read fails (for example the user list, the audit log, the profiles, the speech settings).
- **Studio:** a library of items (list and create form, then a detail page with the editor, the version history and restore). Used for prompts and skills.
- **Notice:** an informational box with the shared `FormMessage` component (tone "info"). Used on the account page when a password change is required.
- **Dashed placeholder:** a box with a dashed border and a muted background, used on the billing page for the three things that will appear when billing exists.

## Colour roles

Colours come from the theme tokens in the class names. The roles below are what each colour means on these pages. They are not raw colour values.

- **Primary action:** the solid button (for example "Add your first skill", "Save" in the editors). The default button style.
- **Secondary action:** the outline button (for example "Edit notes", "All prompts", "Open System Settings").
- **Attention:** the status tone for something missing or needing setup. Used for "Not connected", "Not set" and "No shared key", and for the "Set up" mark on the AI tab (a small dot in the primary colour).
- **Positive status:** the status tone for something working. Used for "Showing to everyone", "Key saved" and the active seat count.
- **Off status:** the status tone for something not on. Used for "Off" on the announcement.
- **Error:** the error text colour, with an error-tinted icon circle on the error screen. Used for failed reads and the error page.
- **Muted text:** the secondary text colour for descriptions, details, timestamps and empty lines.
- **Surface:** the card background and border. Used for cards, the notes box and the profile section.
- **Placeholder surface:** a muted background with a dashed border, used for the "coming soon" items on billing.
- **Focus ring:** the ring colour for keyboard focus, used on the speech disclosure summary.

## Type and spacing

- Page titles: large, semibold, tight tracking (`text-2xl`). On phones, Agent Builder pages use `text-xl` (through `PHONE_PAGE`).
- Section titles: large, semibold (`text-lg`). Card titles use the card title style.
- Body text: small (`text-sm`). Details and timestamps: small and muted.
- Notes and the text of `subject.md`: monospace, small, in a box with a scroll limit (`max-h-40`), so long notes do not push the page down.
- Spacing between blocks: `space-y-6` on desktop, `space-y-4` on phones (Agent Builder pages). The account profile section uses a padding of 4 on phones and 5 from the small breakpoint.
- Long words and addresses break onto a new line (`break-all`, `break-words`, `wrap-anywhere`) so the page does not scroll sideways.

## Interaction rules

- **Destructive actions:** the pages give a button for delete (prompt, skill), and a reset password, sign out and deactivate on the user list. Whether each one asks to confirm, or offers an undo, is in the child components, which were not read (OQ-1). The rule in `AGENTS.md` (a confirm that names the object, or an undo) is not checked here.
- **Progressive disclosure:**
  - Long secondary content is collapsed: the role guide and the activity log on the user page, and the speech settings on the AI page (open by itself when speech is configured).
  - The two "Show" and "Hide" labels on the speech disclosure change with its state.
- **Links to in-page sections:** "Edit announcement" and "Edit shared AI key" move to the matching form on the System Settings page, with a small offset so the heading is not hidden (`scroll-mt-6`).
- **Keyboard and screen readers:**
  - Errors use `role="alert"`.
  - The loading screen uses `role="status"` with a polite live region, and its text says "Loading..." so the state is not only shown by the spinner.
  - The error screen uses `role="alert"`.
  - Navigation blocks have labels ("Settings", "Skills").
  - The current page or skill is marked (`aria-current`).
  - Icon-only items are hidden from screen readers when the text next to them says the same thing (`aria-hidden`).
  - The frame has a skip link to the main content (the link text is "Skip to content", shown on focus).
  - The speech summary has a visible focus ring.
- **Reduced motion:** the loading spinner stops turning when the user prefers reduced motion (`motion-reduce:animate-none`).
- **Dates:** the admin activity log shows "YYYY-MM-DD HH:MM UTC". The announcement date on System Settings is also UTC, without the word. The prompt and skill headings format the date with `toLocaleString()` on the server, so the time zone shown is the server's, not the person's. This was read from the code and not checked in a browser (OQ-11 in the README).

## Exceptions to `webui/AGENTS.md`

The rule is that a finished screen follows `AGENTS.md`. An "Adopted design" comment at the top of a file marks a screen that differs on purpose.

- **`/admin/billing`:** marked "Adopted design (design-lab, 2026-12-30)". The code comment says it differs on purpose: it states what is connected today (no payment provider, real seat counts, the shared key's billing side) and shows what the page will hold once billing exists, instead of one "not set up" box with no next step. This is a reason from the code comment.
- **`/admin/settings`:** marked with the same "Adopted design" comment. The code comment says a "Live now" summary sits above the forms, and the two forms sit side by side on desktop, so the admin sees what is in effect before changing it. This puts two forms on one screen, so the page has two main actions, where the rule asks for one. The reason is the one in the comment.
- **`/settings/ai`:** marked "Adopted design". The code comment says a setup line above the profiles says what is missing or which defaults are in use, speech is a collapsed section with its own status (opened by itself when configured), and the settings tabs carry a "needs setup" mark. The comment adds that the profile and speech forms are shared components and are unchanged.

Other differences from the rules, found by reading:

- None of the 27 page files uses a hard-coded colour. The colour rule is met in the page files. The child components were not checked (OQ-1).
- The traces pages (non-admin message) and the user-facing error texts are plain text on the page. That is consistent with the rule that errors be plain and kept.
- No other exception was marked in the page files. Whether the child components follow the rules (confirm or undo, the two-tap pattern, light and dark mode) was not checked.
