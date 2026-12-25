import type { Ladder } from "../types";
import { LADDERS as body } from "./body";
import { LADDERS as communication } from "./communication";
import { LADDERS as inner } from "./inner";
import { LADDERS as mind } from "./mind";
import { LADDERS as money } from "./money";
import { LADDERS as people } from "./people";
import { LADDERS as practical } from "./practical";
import { LADDERS as safety } from "./safety";

export const ALL_LADDERS: Ladder[] = [...mind, ...communication, ...body, ...safety, ...inner, ...people, ...money, ...practical];
export const findLadder = (id: string) => ALL_LADDERS.find((ladder) => ladder.id === id);
