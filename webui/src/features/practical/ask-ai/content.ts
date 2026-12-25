/** Fixed practice tasks, and answers with one planted error each. The errors can be checked from the request alone. */

export const TASKS = [
  "Get a three-day dinner plan for your household.",
  "Get a polite message asking a landlord to repair a heater.",
  "Get a simple explanation of a phone contract.",
  "Get a plan for cleaning a kitchen in 30 minutes.",
];

export interface ErrorHunt {
  id: string;
  request: string;
  sentences: string[];
  wrong: number;
  why: string;
}

export const HUNTS: ErrorHunt[] = [
  {
    id: "tickets",
    request: "What will 3 train tickets at 12 each cost, and when should we leave to arrive by 09:30 if the trip takes 45 minutes and we want 10 minutes spare?",
    sentences: ["Three tickets at 12 each come to 36.", "The trip takes 45 minutes and you want 10 minutes spare, so allow 55 minutes.", "To arrive by 09:30, leave at 08:45."],
    wrong: 2,
    why: "09:30 minus 55 minutes is 08:35, not 08:45. Redo sums and times yourself.",
  },
  {
    id: "dinner",
    request: "Give me a vegetarian dinner for 4 people.",
    sentences: ["Make a tomato and lentil pasta.", "Use 400 g of pasta and two tins of tomatoes for 4 people.", "Stir in diced chicken at the end for protein."],
    wrong: 2,
    why: "Chicken is not vegetarian. Check that every line still follows what you asked.",
  },
  {
    id: "units",
    request: "Convert my recipe: I need 1.5 kg of potatoes and my scale shows grams.",
    sentences: ["There are 1,000 grams in a kilogram.", "So 1.5 kg is 150 g.", "Weigh the potatoes before you peel them if the recipe means unpeeled weight."],
    wrong: 1,
    why: "1.5 kg is 1,500 g. A confident sentence can still be wrong.",
  },
  {
    id: "dates",
    request: "My form is due 14 days after 3 March. When is that?",
    sentences: ["Count 14 days after 3 March.", "That gives 17 March.", "Since 17 March is before 14 March, send it early."],
    wrong: 2,
    why: "17 March is after 14 March. Watch for sentences that contradict the lines before them.",
  },
];

export const NEVER_PASTE = "Do not paste passwords, sign-in codes, bank or card numbers, ID numbers, medical details, or other people's private messages.";
