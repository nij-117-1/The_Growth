# /linguistic/words
Status: stays as is
Address: `/linguistic/words`
## Purpose
A person opens it to review saved words before forgetting them.
## What is inside
One page, called My Words. No tabs.
- Review panel: how many words are ready, and a round of recall, reveal, "I knew it" or "Not yet".
- Saved words: search, memory stage, listen, remove with undo. Keeps the stored words and schedule.
## Design
See `../changes/DESIGN.md`.
```
Desktop                          Phone
┌ 7 ready  ┬ search ────────┐    7 ready [Review]
│ [Review] │ word list      │    search
│ counts   │                │    word list
└──────────┴────────────────┘    (a round takes the page)
```
- Shared blocks: Finish panel, Handoff.
- Main button: "Review N".
- Empty: explains saving a word, with "Get today's word".
- Loading: "Saving your answer".
- Error: "Could not save your answer. Try again."
- Done: round score, Finish panel, "Review more" if words are still ready.
## Flow
Open, start a round, answer each word, see the score, review more or go back.
## Connections
- Comes from: the hub `/linguistic`; the "Save word" button in Linguistic apps; `word-and-sentence-of-the-day.md`; `everyday-language.md`; `listening.md`. `linguistic-today.md` uses the same review round inside its first step.
- Goes to: `word-and-sentence-of-the-day.md` when there are no words.
- Passes: no topic, skill or subskill.
- Reads: saved words for the current target language.
- Writes: word schedule; one log entry per round, source `linguistic`, area `language`, key `linguistic:words:<day>`, label `Word review`, scored knew out of total. Learning note. Time beats.
## Skill and modes
No Skill switch and no Practice/Test: the words are the person's own list. No hints. The score is self-graded.
## Build
Card W04 in `../STEPS.md`. Guide: `../changes/linguistic.md`, section My Words.
## Done when
- A round gives one entry with its score, written when the round ends.
- Today's Session still shows only one Finish panel.
- Old saved words still open.
## Discussion points
- A round under 3 words. Current: `session`, no score (suggested, not decided). Other: score it.
- Self-graded result. Current: `measured` as the guide says. Other: `self`, as suggested for recall in other areas.
- Should these due words feed the Duty quest? Not settled in the guides, and not seen in today's Today code.
## Decisions
