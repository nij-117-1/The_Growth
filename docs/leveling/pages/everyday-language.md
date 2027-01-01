# Everyday language
Status: proposed merge G15
Address: `/linguistic/everyday`
## Purpose
A person opens it to get words for a real place, from a list or from their own photo.
## What is inside
Tabs, in `?tool=`.
- Places (old `/linguistic/everyday`, first tab). A list of places. Each has phrases, replies, words, signs and a self-check marked in code. Keeps saved sets, practised places and the `?place=` address.
- Snap (old `/linguistic/snap`). Photograph a sign, menu, label or bill and get each line explained. The photo is not saved. Saved words go to My Words.
## Design
Tabs page (`ToolTabsHub`). See `../changes/DESIGN.md`.
```
Desktop                              Phone
Everyday language   [Places][Snap]   [Places][Snap]
┌ places ──┬ chosen place ───────┐   place list
│          │ phrases, check      │   or one place
│          │ Finish panel        │   check, Finish panel
└──────────┴─────────────────────┘
Snap: photo form | result           form, then result
```
- Shared blocks: Tabs page, Finish panel (Places only), Handoff.
- Main button: "Start the check" on a place. "Explain photo" on Snap.
- Empty: Places suggests a first place. Snap shows a labelled example.
- Loading: names the step, such as "Getting the place ready" or "Reading your photo".
- Error: says what failed, with "Try again". No language pair yet asks for one first.
- Done: Places shows the score and the Finish panel. Snap shows the lines and one next step.
## Flow
- Places: pick a place, read and listen, run the check, see the score. Main next step "Next stop". Quiet one "Practise this scene".
- Snap: take or pick a photo, explain it, read, save words. Next step "Review saved words".
## Connections
- Comes from: the hub `/linguistic`; `linguistic-today.md`, which passes the place as `?place=`.
- Goes to: `linguistic-roleplay.md` (`/linguistic/roleplay?place=`) and `linguistic-words.md` (`/linguistic/words`).
- Skill and subskill: none are passed, as there is no switch.
- Reads: language pair, level and goal; learner memory for practised places.
- Writes: Places logs source `linguistic`, area `language`, key with a set id, score as `measured`. Missed lines go to learner memory and My Words. A learning note names the place and what went wrong.
- Snap writes an unscored entry, 0 XP (suggested, not decided). Photo text never goes into an address, log or note.
- Time beats on both tabs.
## Skill and modes
No Skill switch: the places are fixed and the photo decides the topic. No Practice/Test. No hints. "Try again" on the same set is review and gives no XP.
## If the merge is rejected
Everyday Life stays at `/linguistic/everyday` and Snap at `/linguistic/snap`. Each gets the same logging and next step. The place list keeps its link to Snap.
## Build
Card W04 in `../STEPS.md`. Guide: `../changes/linguistic.md`, sections Everyday Life and Snap and Learn. Redirects come from S12.
## Done when
- `/linguistic/snap` opens the Snap tab in one redirect.
- `?place=` still opens that place.
- A finished check logs a score once, and "Try again" adds no XP.
- An explained photo shows in the log and has one next step.
## Discussion points
- Merge. Current: tabs. Other: keep two pages, since a photo tool feels different.
- Snap XP. Current: unscored (suggested, not decided). Other: keep 20.
## Decisions
