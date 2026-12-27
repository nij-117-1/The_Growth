// src/features/gym/catalog.ts
/** Every exercise of every app. Client-safe. Each app owns its own exercises.ts. */
import type { Exercise, GymApp } from "./types";
import { createExercises } from "./create/exercises";
import { studioExercises } from "./studio/exercises";
import { thinkExercises } from "./think/exercises";
import { feelExercises } from "./feel/exercises";

export const EXERCISES: Exercise[] = [...createExercises, ...studioExercises, ...thinkExercises, ...feelExercises];

export const findExercise = (id: string) => EXERCISES.find((exercise) => exercise.id === id);
export const exercisesFor = (app: GymApp) => EXERCISES.filter((exercise) => exercise.app === app);

export const APP_INFO: Record<GymApp, { title: string; tagline: string; href: string }> = {
  create: { title: "Create", tagline: "Get better at having ideas and making things.", href: "/gym/create" },
  studio: { title: "Studio", tagline: "Practise a craft: art, music, writing or any field.", href: "/gym/studio" },
  think: { title: "Think", tagline: "Train logic, patterns, focus and judgement.", href: "/gym/think" },
  feel: { title: "Feel", tagline: "Understand feelings and handle people well.", href: "/wellbeing/feel" },
};
