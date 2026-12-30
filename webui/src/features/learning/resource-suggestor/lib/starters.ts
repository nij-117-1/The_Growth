// src/features/learning/resource-suggestor/lib/starters.ts
/**
 * Example starts for the Resource Suggestor form. Choosing one only fills the fields. It never runs
 * the suggestor, so no text is sent to the model until the person presses the button.
 * Every example must pass ResourceSuggestorFormSchema (see starters.test.ts).
 */

export interface ResourceStarter {
  id: string;
  /** Short chip text: "from" and "to" of the learning path. */
  label: string;
  background_subject: string;
  target_topic: string;
  /** One of the values in formatOptions (lib/options.ts). */
  preferred_format: string;
}

export const RESOURCE_STARTERS: readonly ResourceStarter[] = [
  {
    id: "spreadsheets-to-python",
    label: "Spreadsheets to Python",
    background_subject: "Spreadsheet formulas and basic arithmetic",
    target_topic: "Python for data analysis",
    preferred_format: "online courses",
  },
  {
    id: "stats-to-causal",
    label: "Statistics to causal inference",
    background_subject: "Statistics basics",
    target_topic: "Causal inference",
    preferred_format: "books",
  },
  {
    id: "python-to-deep-learning",
    label: "Python to deep learning",
    background_subject: "Python programming and basic statistics",
    target_topic: "Deep learning",
    preferred_format: "video tutorials",
  },
];
