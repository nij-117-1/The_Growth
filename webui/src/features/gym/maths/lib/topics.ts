/** Maths questions made by code, with typed answers and worked steps. Pure. */
import type { Rng } from "../../think/lib/rng";

export const TOPICS = ["addsub", "multiply", "divide", "fractions", "percent", "change", "ratio", "units", "chance", "data"] as const;
export type Topic = (typeof TOPICS)[number];
export const MATHS_LEVELS = 3;

export const TOPIC_INFO: Record<Topic, { title: string; blurb: string }> = {
  addsub: { title: "Adding and subtracting", blurb: "Totals and change." },
  multiply: { title: "Multiplying", blurb: "Several of the same thing." },
  divide: { title: "Dividing", blurb: "Sharing and price per item." },
  fractions: { title: "Fractions", blurb: "Parts of a whole." },
  percent: { title: "Percentages", blurb: "Tips, shares and parts of 100." },
  change: { title: "Discounts, change and interest", blurb: "Prices going up and down." },
  ratio: { title: "Ratios", blurb: "Recipes and mixes that scale." },
  units: { title: "Units", blurb: "Metres, grams, minutes." },
  chance: { title: "Chance", blurb: "Odds, and what a test result means." },
  data: { title: "Reading data", blurb: "Averages and differences in a small chart." },
};

export interface MathsQuestion {
  topic: Topic;
  level: number;
  prompt: string;
  /** Small chart or list shown under the prompt. */
  data?: string[];
  answer: number;
  /** What to type, for example "%" or "metres". */
  unit: string;
  steps: string[];
}

type Body = Omit<MathsQuestion, "topic" | "level">;
const q = (prompt: string, answer: number, unit: string, steps: string[], data?: string[]): Body => ({ prompt, answer, unit, steps, data });
/** Removes binary rounding noise. */
const tidy = (n: number) => Math.round(n * 10_000) / 10_000;

/** A whole number in the range for this level. */
const between = (rng: Rng, ranges: [number, number][], level: number) => rng.int(ranges[level - 1][0], ranges[level - 1][1]);

const MAKERS: Record<Topic, (rng: Rng, level: number) => Body> = {
  addsub(rng, level) {
    const max = [50, 200, 900][level - 1];
    const a = rng.int(max / 2, max);
    const b = rng.int(5, a - 1);
    return rng.int(0, 1)
      ? q(`Your basket costs ${a} and you add an item costing ${b}. What is the total?`, a + b, "total", [`Add the tens, then the ones.`, `${a} + ${b} = ${a + b}`])
      : q(`You pay ${a} for something costing ${b}. How much change?`, a - b, "change", [`Count up from ${b} to ${a}.`, `${a} − ${b} = ${a - b}`]);
  },
  multiply(rng, level) {
    const a = between(rng, [[2, 9], [12, 49], [21, 99]], level);
    const b = between(rng, [[2, 9], [3, 9], [11, 25]], level);
    const tens = a - (a % 10);
    return q(`${b} tickets cost ${a} each. What do they cost together?`, a * b, "total", [
      tens ? `Split ${a} into ${tens} and ${a % 10}.` : `This is ${a} added ${b} times.`,
      tens ? `${tens} × ${b} = ${tens * b}, and ${a % 10} × ${b} = ${(a % 10) * b}.` : `${a} × ${b} = ${a * b}`,
      `Total: ${a * b}`,
    ]);
  },
  divide(rng, level) {
    const people = between(rng, [[2, 5], [3, 9], [6, 16]], level);
    const each = between(rng, [[3, 9], [8, 30], [15, 60]], level);
    return q(`A bill of ${people * each} is shared equally by ${people} people. What does each pay?`, each, "each", [
      `Ask: ${people} × what = ${people * each}?`,
      `${people * each} ÷ ${people} = ${each}`,
    ]);
  },
  fractions(rng, level) {
    const d = rng.pick(level === 1 ? [2, 3, 4] : [3, 4, 5, 8]);
    const n = level === 1 ? 1 : rng.int(2, d - 1);
    if (level < 3) {
      const whole = d * rng.int(3, 12);
      return q(`What is ${n}/${d} of ${whole}?`, (whole / d) * n, "", [`One part: ${whole} ÷ ${d} = ${whole / d}.`, `${n} parts: ${whole / d} × ${n} = ${(whole / d) * n}.`]);
    }
    const other = d * 2;
    const extra = rng.int(1, 3);
    return q(`You eat ${n}/${d} of a tray, then ${extra}/${other} more. What fraction have you eaten?`, (n * 2 + extra) / other, "fraction, like 3/4", [
      `Use the same size of piece: ${n}/${d} = ${n * 2}/${other}.`,
      `${n * 2}/${other} + ${extra}/${other} = ${n * 2 + extra}/${other}.`,
    ]);
  },
  percent(rng, level) {
    const percent = rng.pick([[10, 50, 25], [20, 5, 15], [35, 12, 45]][level - 1]);
    const base = rng.int(2, 30) * 100;
    if (level === 3 && rng.int(0, 1)) {
      const part = (base * percent) / 100;
      return q(`${part} of ${base} people said yes. What percentage is that?`, percent, "%", [`Divide the part by the whole: ${part} ÷ ${base} = ${percent / 100}.`, `× 100 = ${percent}%.`]);
    }
    return q(`What is ${percent}% of ${base}?`, (base * percent) / 100, "", [`1% of ${base} is ${base / 100}.`, `${percent}% is ${base / 100} × ${percent} = ${(base * percent) / 100}.`]);
  },
  change(rng, level) {
    const price = rng.int(2, 20) * 20;
    const percent = rng.pick([10, 20, 25, 50]);
    const off = (price * percent) / 100;
    if (level === 1) return q(`A coat costs ${price}. It is ${percent}% off. What do you pay?`, price - off, "price", [`${percent}% of ${price} is ${off}.`, `${price} − ${off} = ${price - off}.`]);
    if (level === 2) return q(`A price rose from ${price} to ${price + off}. By what percentage?`, percent, "%", [`The rise is ${price + off} − ${price} = ${off}.`, `Divide by the starting price: ${off} ÷ ${price} = ${percent / 100}, which is ${percent}%.`]);
    const rate = rng.pick([2, 5, 10]);
    const amount = rng.int(2, 20) * 100;
    const years = rng.int(2, 5);
    const interest = (amount * rate * years) / 100;
    return q(`${amount} is saved at ${rate}% simple interest a year. How much interest after ${years} years? (Simple means interest is not added to the amount.)`, interest, "interest", [
      `One year: ${rate}% of ${amount} = ${(amount * rate) / 100}.`,
      `${years} years: ${(amount * rate) / 100} × ${years} = ${interest}.`,
    ]);
  },
  ratio(rng, level) {
    const flour = rng.int(2, level + 2);
    const water = rng.int(1, flour - 1);
    const times = rng.int(2, 3 + level * 3);
    if (level < 3) return q(`A mix uses ${flour} cups of flour to ${water} of water. With ${flour * times} cups of flour, how much water?`, water * times, "cups", [`The flour grew ${times} times (${flour * times} ÷ ${flour}).`, `Water: ${water} × ${times} = ${water * times}.`]);
    const total = (flour + water) * times;
    return q(`Two people split ${total} in the ratio ${flour}:${water}. What is the larger share?`, flour * times, "", [`${flour} + ${water} = ${flour + water} parts.`, `One part: ${total} ÷ ${flour + water} = ${times}.`, `Larger share: ${flour} × ${times} = ${flour * times}.`]);
  },
  units(rng, level) {
    if (level === 1) {
      const n = rng.int(2, 9);
      const [big, small, per] = rng.pick([["metres", "centimetres", 100], ["kilograms", "grams", 1000], ["hours", "minutes", 60]] as const);
      return q(`How many ${small} are in ${n} ${big}?`, n * per, small, [`1 ${big.slice(0, -1)} is ${per} ${small}.`, `${n} × ${per} = ${n * per}.`]);
    }
    if (level === 2) {
      const grams = rng.int(3, 45) * 50;
      return q(`A bag holds ${grams} grams. How many kilograms is that?`, grams / 1000, "kilograms", [`1000 grams is 1 kilogram.`, `${grams} ÷ 1000 = ${grams / 1000}.`]);
    }
    const speed = rng.pick([40, 60, 80, 90]);
    const minutes = rng.pick([20, 40, 80, 100]);
    const km = tidy((speed * minutes) / 60);
    const exact = Math.round(km * 10) / 10;
    return q(`At a steady ${speed} km an hour, how many km do you go in ${minutes} minutes? Give one decimal place.`, exact, "km", [`In hours: ${minutes} ÷ 60.`, `${speed} × ${minutes} ÷ 60 = ${exact}.`]);
  },
  chance(rng, level) {
    if (level === 1) {
      const total = rng.pick([4, 5, 10, 20]);
      const red = rng.int(1, total - 1);
      return q(`A bag has ${total} balls and ${red} are red. What is the chance of picking a red one, as a percentage?`, (red / total) * 100, "%", [`Chance = the ones you want ÷ all of them.`, `${red} ÷ ${total} = ${tidy(red / total)}, which is ${tidy((red / total) * 100)}%.`]);
    }
    if (level === 2) {
      const [p1, p2] = [rng.pick([10, 20, 50]), rng.pick([10, 20, 50])];
      return q(`Two separate things each happen by chance: ${p1}% and ${p2}%. What is the chance of both?`, (p1 * p2) / 100, "%", [`For separate events, multiply: ${p1 / 100} × ${p2 / 100}.`, `That is ${(p1 * p2) / 100}%.`]);
    }
    const ill = rng.pick([10, 20]);
    const hit = ill / 10 * 9;
    const falsely = rng.pick([27, 41, 81]);
    const percent = Math.round((hit / (hit + falsely)) * 100);
    return q(`A made-up test: of 1000 people, ${ill} have a condition. The test is positive for ${hit} of them, and also for ${falsely} people without it. Of everyone with a positive result, what percentage have it? Round to a whole number.`, percent, "%", [
      `All positive results: ${hit} + ${falsely} = ${hit + falsely}.`,
      `Of those, ${hit} have it: ${hit} ÷ ${hit + falsely} = about ${percent}%.`,
      `A positive result is not the same as having it. Ask a clinician about a real result.`,
    ]);
  },
  data(rng, level) {
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
    const mean = rng.int(10, 40);
    const spread = [rng.int(1, 4), rng.int(5, 8)];
    const values = rng.shuffle([mean - spread[1], mean - spread[0], mean, mean + spread[0], mean + spread[1]]);
    const chart = days.map((d, i) => `${d}: ${values[i]}`);
    if (level === 1) return q("Visitors per day. How many more on the busiest day than the quietest?", spread[1] * 2, "visitors", [`Highest ${mean + spread[1]}, lowest ${mean - spread[1]}.`, `Difference: ${spread[1] * 2}.`], chart);
    if (level === 2) return q("Visitors per day. What is the mean (average) per day?", mean, "visitors", [`Add them: ${mean * 5}.`, `Divide by the 5 days: ${mean}.`], chart);
    const big = [...values.slice(0, 4), values[4] + 100];
    const middle = [...big].sort((a, b) => a - b)[2];
    return q("Visitors per day. One day had an event. What is the median (middle value)?", middle, "visitors", [`Put them in order: ${[...big].sort((a, b) => a - b).join(", ")}.`, `The middle one is ${middle}. One unusual day moves the mean far more than the median.`], days.map((d, i) => `${d}: ${big[i]}`));
  },
};

export function makeQuestion(rng: Rng, topic: Topic, level: number): MathsQuestion {
  return { topic, level, ...MAKERS[topic](rng, level) };
}

/** Reads "1,200", "25%", "0.5" or "3/4". Null when it is not a number. */
export function parseAnswer(text: string): number | null {
  // Phone number pads in many places offer "," for the decimal point, so "0,5" is a half while "1,200" stays 1200.
  const clean = text
    .replace(/[\s%]/g, "")
    .replace(/^(-?\d+),(\d{1,2}|\d{4,})$|^(-?0),(\d+)$/, (_, a, b, c, d) => `${a ?? c}.${b ?? d}`)
    .replace(/,/g, "")
    .replace(/−/g, "-");
  const fraction = /^(-?\d+)\/(\d+)$/.exec(clean);
  if (fraction) return Number(fraction[2]) ? Number(fraction[1]) / Number(fraction[2]) : null;
  return /^-?(\d+\.?\d*|\.\d+)$/.test(clean) ? Number(clean) : null;
}

export const isRight = (text: string, answer: number) => {
  const value = parseAnswer(text);
  return value !== null && Math.abs(value - answer) < 0.001;
};
