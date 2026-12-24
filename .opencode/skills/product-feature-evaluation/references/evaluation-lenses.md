# Evaluation lenses and scoring

Contents: 1 Usability, 2 Functionality gaps, 3 UI and visual, 4 Accessibility and trust, 5 Upgrades, 6 Prioritization, 7 Success metrics

## 1. Usability (Nielsen's 10 heuristics)
Ask each question while walking the main journey.
1. **System status:** Is loading, saving, success, and failure always visible? After submit, does the result come into view?
2. **Match with the real world:** Does the wording fit the user's language, not internal terms?
3. **Control and freedom:** Can the user cancel, undo, go back, edit, or delete what they made?
4. **Consistency:** Same name for the same thing across sidebar, tab, and page title? Same controls behave the same?
5. **Error prevention:** Are bad inputs blocked or guided before submit? Are destructive actions confirmed?
6. **Recognition over recall:** Are options, recent items, and examples visible rather than remembered?
7. **Flexibility:** Shortcuts, defaults, saved settings, and templates for repeat users?
8. **Minimal design:** Is anything on screen not needed for the task?
9. **Error recovery:** Do errors say what happened and how to fix it, and keep the user's input?
10. **Help:** Is there in-context guidance, not only a far-away docs page?

Also measure: number of steps and clicks to the goal, time to first value for a new user, and what a user sees on first visit with no data (empty state).

## 2. Functionality gaps
Check the common expectations for the feature type and note which are missing:
- Create, read, update, delete: can every created item be edited, duplicated, archived, deleted?
- Find: search, filter, sort, pagination for long lists
- History: past results, drafts, autosave, restore
- Move data: export (PDF, Markdown, CSV), import, copy, share
- Bulk actions and keyboard shortcuts for repeat use
- Progress: streaks, completion state, trends over time, goals
- Notifications and reminders, where the feature depends on return visits
- Cross-feature links: can a note become a task, a chat answer become a note, a practice result feed the dashboard?
- Failure handling: offline, slow network, AI timeout, rate limit, partial results
- Settings and personalization: preferences remembered, defaults editable

## 3. UI and visual design
- Visual hierarchy: is the primary action obvious and the secondary quiet?
- Consistency with shared components, spacing, color tokens, and typography across the app
- Every state designed: empty, loading (skeletons over spinners for content), error, success, disabled, long text, many items
- Responsive: phone one column with reachable primary action; desktop uses width for parallel panes; check 360, 390, 768, 1024, 1366, 1920
- Dark and light theme parity if the app supports both
- Motion is purposeful and respects `prefers-reduced-motion`
- Perceived speed: optimistic updates, streaming AI output, no layout shift

## 4. Accessibility and trust
- Keyboard: full operation, visible focus, logical order, no traps
- Screen reader: labels on every control, `aria-label` on icon buttons, live regions for async results
- Contrast 4.5:1 for text, 3:1 for UI components; touch targets 44px preferred (WCAG 2.2 AA minimum is 24px)
- Do not rely on color alone; captions or transcripts for audio and video
- AI features: label AI output as AI-generated, show what data is sent to the model, let the user correct or regenerate, give a way to rate or report a bad answer, avoid presenting uncertain output as fact
- Privacy: collect the minimum, explain why, allow export and delete

## 5. Upgrades and opportunities
Look for these, and keep only the ones that serve the user's main job:
- **Personalization:** remember preferences, adapt difficulty or suggestions to history
- **Smart assistance:** prefill, autocomplete, summarize, suggest next step, explain results
- **Insight:** show trends, weekly summaries, comparisons to the user's own past
- **Motivation:** goals, streaks with forgiveness (streak freeze), milestones, celebratory feedback, used with care
- **Connectedness:** link features so data flows between them
- **Onboarding:** short guided first run, sample data, checklists, tips tied to the user's first goal
- **Collaboration:** share, comment, or export where it makes sense
- **Feedback loop:** a light in-product way to rate a feature or tell the team what is missing

Use web search for how comparable products handle the same problem to inform your ideas. A lack of precedent does not rule an idea out; label it as untested.

## 6. Prioritization
Score each recommendation, then sort.

- **RICE:** Reach (users per period) x Impact (3 massive, 2 high, 1 medium, 0.5 low, 0.25 minimal) x Confidence (100%, 80%, 50%) / Effort (person-weeks). Without real usage data, estimate Reach as high/medium/low and say that it is an estimate.
- **Impact vs effort grid:** quick wins (high impact, low effort), big bets (high, high), fill-ins (low, low), avoid (low, high).
- **Kano lens for what kind of value it is:**
  - Must-be: users expect it; absence is a defect (fix first)
  - Performance: more is better (invest in proportion)
  - Delighter: unexpected and pleasing (add after must-bes)
  - Indifferent: users will not care (cut)
- **MoSCoW** to cut the final list: Must, Should, Could, Won't (this round).

Severity for defects: Critical (blocks the task or loses data), Major (task is slow or error-prone), Minor (annoyance), Cosmetic.

## 7. Success metrics (HEART)
Pick two or three that match the change. Not every feature needs all five.
- **Happiness:** satisfaction rating, a one-question survey, support complaints
- **Engagement:** use frequency, sessions per week, depth of use
- **Adoption:** share of users who try the feature for the first time
- **Retention:** users who come back to it after 7 or 30 days
- **Task success:** completion rate, time on task, error rate, abandonment point

For each, write the goal, the signal, and the metric, for example: goal "users finish creating a task quickly", signal "task saved", metric "median seconds from open to save".

## Sources
- Nielsen Norman Group, 10 Usability Heuristics for User Interface Design
- Rodden, Hutchinson, Fu (Google), "Measuring the User Experience on a Large Scale: User-Centered Metrics for Web Applications" (HEART framework)
- W3C, Web Content Accessibility Guidelines (WCAG) 2.2
- Kano model, RICE, and MoSCoW prioritization, as summarized in current product management guides (found via web search)
