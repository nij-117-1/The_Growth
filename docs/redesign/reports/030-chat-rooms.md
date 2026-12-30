# 030 Chat rooms

Goal: start a group talk with the right agents in few steps, then follow the talk, see what it is doing, and act on the result. Screens: list, new room, room, edit room.

## Verdict on today's pages (from screenshots at 1366 and 390)
- List: Partly. Clear, but the header was hand-made and the empty state gave no action.
- New room: Partly. The first thing a person meets is three "about you" fields. The agent picker, the main decision, sits below them, and Start room is below the fold on desktop.
- Room: Partly. Works and has a clear empty state, but a round shows only "An agent is writing..." with no progress, and nothing explains what Send, Next round and Raise hand each do.
- Edit: Yes in function, but the header differed from the other pages.

## What was wrong
- Start room was 1,500px down on desktop; the person had to scroll past three optional fields to reach it.
- Optional profile and goal fields were always open.
- No round progress.
- Composer buttons were not explained.
- Hand-rolled headers on list, new and edit pages; the list's empty state was a dashed note with no action.

## What changed
- New and edit room: agents are picked right after the room name and topic. Profile and goal are in a collapsed row (opens by itself when the room already has them). On desktop (1024px and up) the Start/Save button sits in a sticky "Your room" card beside the form, showing the chosen agents and the settings. It is one element in the page, restyled per width; on phones it stays the bottom bar.
- Room: "Reply 2 of 3: an agent is writing..." during a round. A collapsed "What do Send, Next round and Raise hand do?" explains the three.
- List: shared PageHeader with the New room action; empty state with "Start your first room".
- New and edit: shared PageHeader, same text.
- Kept: every route, action, label, validation message, delete with two taps, Ask, Raise hand, Stop, Catch me up, Download, the AI disclosure, and the people list.
- Removed: nothing.
- Spec: `communicate-chat-rooms-new.spec.ts` opens the profile row before checking its fields.
- Hard-coded 44px classes on Buttons removed (the Button handles touch sizes).

## Verified
- TypeScript: no errors in chat-rooms folders. Two errors in `features/linguistic/sentence-of-the-day` are another agent's work.
- Screenshots at 1366 and 390, light and dark: new, list (filled and empty), room, edit. No sideways overflow, no console errors.
- Sticky card at 1366 (computed `position: sticky`); fixed bar at 390; one Start room button per width.
- Playwright, QA server: 24 of 26 passed in the four chat-room specs. Rename spec passed on rerun (timing race: saved, but the room page showed the old title once). New-room and list specs: 14 of 14 passed after the last edits.

## Not verified
- Round progress text: no model in QA, so a round never runs. Checked by reading the code only.
- The 404 spec (`roomid.spec.ts`: "unknown room id answers with HTTP 404") fails: the page returns 200. Cause: already there before this run. `[roomId]/page.tsx` is unchanged from HEAD and calls `notFound()` the same way; the status is 200 on QA. The spec is marked "Kept failing on purpose". Route status logic not changed.
- Rename spec (`roomid-edit.spec.ts`: "renaming the room ..."): one timing failure in an earlier run, passes on rerun (5 of 5 on QA since). Cause: not from the redesign. The save path (`room-form.tsx` submit: `updateChatRoom`, then `router.push` and `router.refresh`, plus `revalidatePath`) is unchanged from HEAD; the diff only changes layout and classes. Intermittent race in the existing save-and-navigate flow, not fixed here.
- Filled transcripts with real replies, Catch me up, Download, screen reader, keyboard walk-through, and the 44px sizes at every tablet width.
- Contrast of white text on the primary green (see foundation report open decision).
- No pure logic changed, so no new `*.test.ts`.

## Design choices (not built)
- Moonshot, not built: a live seating view of the agents that shows who has spoken and who is next. It needs per-turn events the server does not send yet.

## Shared requests
None.

## Open decision for the owner
- Should Start room show the chosen agent count in the button text (for example "Start room with 3 agents")? Left as is, because the spec and summary card already show it.
- QA account qa030 now holds one fake room ("QA Launch Review") after the empty-state check.
