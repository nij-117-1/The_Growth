# Topic of the Day: flow

## The steps, in order

1. The person opens Topic of the Day from the Learn category. The list of areas and today's panel appear. (Page spec 1.)
2. If there are no areas, the person adds one: "New broader topic", then a name such as "Biology", and saves it. (Page spec 1.)
3. The person chooses "Get today's topic" for an area, or opens the area and chooses "New topic" for the form. (Page spec 2 and 3.)
4. The topic appears. The person reads it, does today's task, and marks it done. (Page spec 4.)
5. The person can edit the focus, or delete topics they no longer want. (Page spec 4 and 5.)

Branches:

- If no master subject is active, the page shows "No master subject chosen" and "Choose a master subject on the Learn page."
- If the area no longer exists, the page shows "Broader topic not found" with "Go back and choose a broader topic."
- If the topic no longer exists, the page shows "Topic not found" with "It may have been deleted. Go back to the list."
- If the server cannot be reached, "Could not reach the server. Try again." shows and the form keeps its answers.
- If the person stops waiting for a slow topic, the "Stopped waiting" message shows (see Page spec 3).

---

## Page spec 1: Topic of the Day, the list of areas

**Identity**

- Route: `/learn/topic-of-the-day`.
- Source: `webui/src/app/(authenticated)/learn/topic-of-the-day/page.tsx` (title "Topic of the Day"), `components/TopicOfTheDayList.tsx`, `components/TodayPanel.tsx`.

**On-screen text** (`TopicOfTheDayList.tsx`, `TodayPanel.tsx`)

- Page title: "Topic of the Day".
- Areas empty state: title "No broader topics yet"; text "Add a broad area you study, such as Biology."
- Start card: heading "Start with one broader area"; text "Add an area you study, such as Biology, Machine learning, or Personal finance. Each day you get one topic name to research."
- Add form: heading "New broader topic"; placeholder "e.g. Biology, Machine learning, Personal finance"; button "Save broader topic" (while saving: "Saving…").
- Notices: "Broader topic added."; "Broader topic renamed."; "Could not reach the server. Try again."
- Rename: dialog "Edit broader topic", text "Rename this area.", the button "Save broader topic".
- Delete: dialog "Delete this broader topic?" with "Cancel" and the delete action.
- Area button: "Get today's topic" (while choosing: "Choosing…"; screen text "Choosing today's topic for {name}").
- Area text: "Focused topics are added inside it."
- Today panel: when no topic for today: "No topic picked for today."; when all done: "All of today's topics are done." with "Come back tomorrow for new ones."
- Filter: "Hide completed" or "View completed ({n})".
- Last seven days: the section labelled "Last seven days"; the day list and the studied count line (for example "{n} of 7 days studied"). The done list is labelled "Topics done today".
- Failure line under an area: the message from the action, or "Could not reach the server. Try again."

**Actions**

- "Get today's topic": creates today's topic for that area and opens it.
- Area name: opens the area.
- Edit and delete on an area: open the dialogs.

---

## Page spec 2: One broader area

**Identity**

- Route: `/learn/topic-of-the-day/[id]`.
- Source: `webui/src/app/(authenticated)/learn/topic-of-the-day/[id]/page.tsx` (title is the area's name), `components/BroadTopicView.tsx`.

**On-screen text** (`BroadTopicView.tsx`)

- Heading: the area's name.
- Intro: "Focused topics inside this area. Each one comes with a small task you can mark done."
- Empty state: title "No topics yet"; the "Get a focused topic for today inside this area, for example Cell division at Beginner level." hint.
- Loading: "Loading your broader topic…".
- Not found: title "Broader topic not found", with "Go back to the list."
- Selection: "Select topics", "Select", "Select all", "Clear selection", "Cancel selection", "Delete selected".
- Delete confirmation: "Delete the selected topics?" with "Cancel" and the delete action.
- Untitled topic: "Untitled topic" when a topic has no title.

**Actions**

- "New topic": opens the form (Page spec 3).
- Topic row: opens the topic (Page spec 4).
- Select and delete several topics.

---

## Page spec 3: New topic form

**Identity**

- Route: `/learn/topic-of-the-day/[id]/new`.
- Source: `webui/src/app/(authenticated)/learn/topic-of-the-day/[id]/new/page.tsx` (title "New topic"), `components/TopicOfTheDayForm.tsx`.

**On-screen text** (`TopicOfTheDayForm.tsx`)

- Heading "New topic". Intro: "Choose a focus and a level, and get one topic for today with a small task."
- "Broader topic" (the area's name, shown read-only).
- "Focus (optional)": placeholder "e.g. Cell division, Recursion, Budgeting for beginners".
- "Level": placeholder "Choose a preset or type your own"; the presets are "Beginner", "Intermediate", "Advanced", "Professional", "Expert".
- "Context (optional)": placeholder "e.g. I have a biology exam next week".
- "User instructions (optional)": placeholder "e.g. focus on everyday examples…".
- Button "Get topic of the day". While choosing: "Choosing today's topic…" and the line "Choosing today's topic. This can take a little while, and your inputs stay on screen."
- Saved: "Topic of the day saved."
- Stopped waiting: "Stopped waiting. The AI may still finish and save a topic under this broader topic. Nothing from it is shown here; check the broader topic's list, and delete it there if you do not want it."
- Reset: the button labelled "Reset topic form" (aria-label) and the confirmation "Clear this topic form?" with "Cancel".
- Loading: "Loading the form…".

**Actions**

- "Get topic of the day": creates the topic and opens it.
- "Reset topic form": clears the form and the draft.

---

## Page spec 4: One topic

**Identity**

- Route: `/learn/topic-of-the-day/[id]/[topicId]`.
- Source: `webui/src/app/(authenticated)/learn/topic-of-the-day/[id]/[topicId]/page.tsx`, `components/TopicDetail.tsx`.

**On-screen text** (`TopicDetail.tsx`)

- Section titles: "Why it matters", "Key ideas", "Explained", "Worked example", "Think about", "Try it today".
- Today's status: "This is today's topic. Study it today, then mark it done. It is on today's list." Or, once marked: "You marked this studied today. It stays on today's list until tomorrow."
- Done control: "Mark done for today" and "Done for today" (`DoneCheckbox`); the study label "Study today" or "Studied today" (`StudyLabel`).
- Focus: heading "Focus"; button "Edit focus"; note "Only the focus text changes. The topic content stays as it is."; placeholder "e.g. Cell division"; buttons "Save focus" (while saving: "Saving…") and "Cancel".
- Notices: "Focus updated."; "Could not reach the server. Try again."
- Delete: "Delete this topic?" with "Cancel" and the delete action.
- Loading: "Loading this topic…".
- Not found: "Topic not found" with "It may have been deleted. Go back to the list."
- Stopped waiting: the message in Page spec 3 applies.
- Untitled topic: "Untitled topic".

**Actions**

- Mark done: "Mark done for today" sets today's done time; tap again to undo.
- "Edit focus", "Save focus", "Cancel": changes the focus text only.
- Delete topic: asks first; the topic and its task are removed.

---

## Page spec 5: Deleting areas and topics

- Area: "Delete this broader topic?" removes the area and its topics, with their shared task entries.
- Topics: "Delete the selected topics?" removes the selected topics.
- Topic: "Delete this topic?" removes the one topic.
- None of these has an undo in the code.

---

## Keyboard and screen reader notes

- The today panel's lists are labelled "Last seven days" and "Topics done today".
- The done control is a labelled checkbox with pressed state.
- Status and error messages use the shared status and alert regions.
