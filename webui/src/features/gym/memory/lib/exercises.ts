/** The exercises: names, tips and study sizes. Pure. */
export const ACTIVITIES = ["words", "numbers", "names", "list", "palace"] as const;
export type Activity = (typeof ACTIVITIES)[number];
export type DrillActivity = Exclude<Activity, "palace">;

/** Each entry also has an `example`: a worked picture for the technique, shown before the first round. */
export const EXERCISES: Record<Activity, { title: string; blurb: string; tip: string; example: string; href: string }> = {
  words: {
    title: "Words",
    blurb: "Study a word list, then type back as many as you can, in any order.",
    tip: "Link the words into one silly story. The stranger the pictures, the easier they are to find again.",
    example: "apple, drum, owl: an apple beats a drum on an owl's head.",
    href: "/remember/memory/words",
  },
  numbers: {
    title: "Numbers",
    blurb: "Study a string of digits, then type it in order.",
    tip: "Chunking: read the digits in groups of two or three, and give each group a meaning, such as a year or a price.",
    example: "4927: read 49 and 27, then picture a 49-year-old with size 27 shoes.",
    href: "/remember/memory/numbers",
  },
  names: {
    title: "Names and faces",
    blurb: "Meet some people, then name each one from their picture.",
    tip: "Say the name, pick the standout feature, and picture something that joins the two.",
    example: "a man with a bushy moustache called Ravi: picture Ravi twirling his moustache like a propeller.",
    href: "/remember/memory/names",
  },
  list: {
    title: "Shopping list",
    blurb: "Study a list, then type it back in the same order.",
    tip: "Chain the items: picture the first one doing something to the second, the second to the third, and so on.",
    example: "eggs, bread, milk: eggs crack open on the bread, and the bread soaks up the milk.",
    href: "/remember/memory/list",
  },
  palace: {
    title: "Memory palace",
    blurb: "Save a route you know well, place items along it, then walk it again to recall them.",
    tip: "Use a place you can walk in your head. See each item large and moving at its spot, always in the same route order.",
    example: "front door, hall table, kitchen sink: a red apple sits on the door handle.",
    href: "/remember/memory/palace",
  },
};

export const DRILL_ACTIVITIES: DrillActivity[] = ["words", "numbers", "names", "list"];

export const isDrillActivity = (value: string): value is DrillActivity => (DRILL_ACTIVITIES as string[]).includes(value);
