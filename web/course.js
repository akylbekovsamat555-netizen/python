import { basics } from "./basics.js?v=3";
import { intermediate } from "./intermediate.js?v=3";
import { projects } from "./projects.js";
import { advanced } from "./advanced.js?v=3";
import { frontend } from "./frontend.js?v=3";
import { guides, projectPlans } from "./guide.js";
import { exercises } from "./exercises.js";

export const modules = [...basics, ...intermediate, ...projects, ...advanced, ...frontend]
  .map((module) => ({ track: "python", ...module }));
export const lessons = modules.flatMap((module, moduleIndex) =>
  module.lessons.map((lesson, index) => ({
    ...lesson,
    module,
    moduleIndex,
    index,
    guide: guides[lesson.id],
    plan: projectPlans[lesson.id],
    extra: exercises[lesson.id] && { ...exercises[lesson.id], id: lesson.id + ":extra" },
  })),
);
export const lessonById = new Map(lessons.map((lesson) => [lesson.id, lesson]));
