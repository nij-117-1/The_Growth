/** Random stick-figure poses for gesture drawing, in a 240 x 260 box. Pure. */

export type Point = [number, number];

/** Each limb is a chain of points; the head is a circle. */
export interface Pose {
  head: Point;
  limbs: Point[][];
}

/** Angle in degrees from straight down, positive toward the right of the picture. */
const step = ([x, y]: Point, length: number, angle: number): Point => {
  const radians = (angle * Math.PI) / 180;
  return [x + length * Math.sin(radians), y + length * Math.cos(radians)];
};

export function randomPose(random: () => number): Pose {
  const pick = (low: number, high: number) => low + random() * (high - low);
  const hip: Point = [120, 140];
  const lean = pick(-25, 25);
  const neck = step(hip, 60, 180 - lean);
  const head = step(neck, 22, 180 - lean - pick(-20, 20));
  const tilt = pick(-6, 6);
  const shoulders: Point[] = [[neck[0] - 20, neck[1] + 6 - tilt], [neck[0] + 20, neck[1] + 6 + tilt]];
  const hips: Point[] = [[hip[0] - 12, hip[1] + tilt / 2], [hip[0] + 12, hip[1] - tilt / 2]];
  const limbs: Point[][] = [[neck, hip], [shoulders[0], neck, shoulders[1]], [hips[0], hip, hips[1]]];
  [-1, 1].forEach((side, i) => {
    const upper = side * pick(5, 150);
    const elbow = step(shoulders[i], 34, upper);
    limbs.push([shoulders[i], elbow, step(elbow, 32, upper + side * pick(-40, 100))]);
    const thigh = side * pick(-10, 55);
    const knee = step(hips[i], 48, thigh);
    limbs.push([hips[i], knee, step(knee, 46, thigh - side * pick(0, 70))]);
  });
  return { head, limbs };
}

export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
