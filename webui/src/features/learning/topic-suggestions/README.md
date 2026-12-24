# Deciding what to study

Four tools answer four different questions.

- **What next?** (`topic-suggestions`, `/learning/topic-suggestions`): which subjects should I study next? Keeps a shortlist.
- **Break down a topic** (`subtopic-lister`, same page with `?tool=subtopics`): what are the pieces of this topic, in order?
- **80/20 Topics** (`pareto-topics`): I am new to a field. Which few topics matter most?
- **Topic of the Day** (`topic-of-the-day`): what one small thing do I learn and do today?

## Hand-offs
`lib/handoffs.ts` builds the links and `components/TopicHandoffs.tsx` shows them.

- `?tool=subtopics&topic=X` fills the breakdown form.
- `/learning/pareto-topics/new?field=X` fills the 80/20 field.
- `/learning/topic-of-the-day?add=X` opens the add dialog with the name filled in.

A link only fills a form. Nothing is generated or saved until the user presses a button.
Ticked subtopics can be saved to the shortlist with **Add to my topic list**.

`/learning/topic-suggestions/new` and `/learning/next-topic-suggestor` redirect to the list page.
