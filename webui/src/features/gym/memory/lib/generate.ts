/** Makes study material from a seeded generator. Pure. */
import type { Rng } from "../../think/lib/rng";

const split = (text: string) => text.split(" ");

export const WORDS = split(
  "anchor apple arrow basket beach bell bicycle blanket bottle bridge broom bucket butter button cabin camel candle carpet castle chair cheese cherry clock cloud coin compass copper cradle crown curtain desert diamond doctor donkey dragon drum eagle engine feather fence ferry flag flute forest fountain garden ghost giraffe glove guitar hammer harbor hat helmet honey island jacket jelly jungle kettle key kite ladder lantern lemon letter lion lizard magnet mango map mirror monkey moon mountain needle nest ocean onion orange owl paddle palace parrot pencil penguin piano pillow pirate planet pocket pumpkin rabbit radio rainbow river robot rocket saddle sailor scissors shadow shovel silver spider spoon statue suitcase swan table telescope tiger tomato tower tractor train trumpet tunnel turtle umbrella valley violin volcano wagon wallet whale wheel window wizard zebra",
);

export const GROCERIES = split(
  "milk eggs bread butter cheese apples bananas carrots onions potatoes tomatoes rice pasta flour sugar salt pepper coffee tea juice yogurt chicken fish beans lentils garlic ginger lemons oranges grapes spinach lettuce cucumber mushrooms honey jam cereal oats soap shampoo toothpaste sponges batteries candles napkins foil vinegar mustard",
);

const NAMES = split(
  "Amara Ben Carla Deepak Elena Farid Grace Hiro Ines Jonas Kavya Liam Mei Nadia Omar Priya Quentin Rosa Sanjay Tara Umar Vera Wei Ximena Yusuf Zoe Arjun Bianca Chidi Dana",
);

export const FEATURES = [
  { id: "glasses", text: "wears round glasses" },
  { id: "moustache", text: "has a wide moustache" },
  { id: "beard", text: "has a full beard" },
  { id: "tophat", text: "wears a tall hat" },
  { id: "curls", text: "has curly hair" },
  { id: "earrings", text: "wears large hoop earrings" },
  { id: "bowtie", text: "wears a bow tie" },
  { id: "freckles", text: "has freckles" },
  { id: "plaster", text: "has a plaster on one cheek" },
  { id: "longhair", text: "has long straight hair" },
  { id: "headphones", text: "wears headphones" },
  { id: "eyepatch", text: "wears an eye patch" },
] as const;

export type FeatureId = (typeof FEATURES)[number]["id"];

export interface Person {
  name: string;
  feature: FeatureId;
  description: string;
}

export const pickWords = (rng: Rng, count: number, from: readonly string[] = WORDS) => rng.shuffle(from).slice(0, count);

export function makeDigits(rng: Rng, length: number): string {
  return Array.from({ length }, () => rng.int(0, 9)).join("");
}

/** Distinct names, each with a different feature, so every face can be told apart. */
export function makePeople(rng: Rng, count: number): Person[] {
  const features = rng.shuffle(FEATURES).slice(0, count);
  const names = rng.shuffle(NAMES);
  return features.map((feature, i) => ({ name: names[i], feature: feature.id, description: feature.text }));
}
