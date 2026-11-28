import { basics } from "./basics.js";
import { intermediate } from "./intermediate.js";
import { projects } from "./projects.js";
import { advanced } from "./advanced.js";
import { frontend } from "./frontend.js";

export const modules = [...basics, ...intermediate, ...projects, ...advanced, ...frontend]
  .map((module) => ({ track: "python", ...module }));
export const lessons = modules.flatMap((module, moduleIndex) =>
  module.lessons.map((lesson, index) => ({ ...lesson, module, moduleIndex, index })),
);
export const lessonById = new Map(lessons.map((lesson) => [lesson.id, lesson]));
