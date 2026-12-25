/** Colour conversion, difference and practice rounds. Pure. */

export interface Hsl {
  h: number;
  s: number;
  l: number;
}

/** HSL (degrees, percent, percent) to RGB 0-255. */
export function hslToRgb({ h, s, l }: Hsl): [number, number, number] {
  const sat = s / 100;
  const light = l / 100;
  const amount = sat * Math.min(light, 1 - light);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (light - amount * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return [channel(0), channel(8), channel(4)];
}

export const css = ({ h, s, l }: Hsl) => `hsl(${h} ${s}% ${l}%)`;

function lab(colour: Hsl): [number, number, number] {
  const [r, g, b] = hslToRgb(colour).map((value) => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/** 100 for the same colour, lower as they look more different (CIE76 distance). */
export function matchScore(target: Hsl, guess: Hsl): number {
  const a = lab(target);
  const b = lab(guess);
  const distance = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  return Math.max(0, Math.round(100 - distance * 1.5));
}

const between = (random: () => number, low: number, high: number) => Math.round(low + random() * (high - low));

export const randomColour = (random: () => number): Hsl => ({
  h: between(random, 0, 359),
  s: between(random, 25, 90),
  l: between(random, 30, 70),
});

/** A base colour and four hues to choose from; one sits opposite on the colour wheel. */
export function complementRound(random: () => number) {
  const base: Hsl = { h: between(random, 0, 359), s: 70, l: 50 };
  const answer = Math.floor(random() * 4);
  const wrong = [60, -60, 110];
  const options = wrong.map((shift) => ({ ...base, h: (base.h + 180 + shift + 360) % 360 }));
  options.splice(answer, 0, { ...base, h: (base.h + 180) % 360 });
  return { base, options, answer };
}
