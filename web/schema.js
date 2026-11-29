export const code = (...lines) => lines.join("\n");

export function check(label, expected = null, inputs = [], assertions = []) {
  return { label, expected, inputs, assertions };
}

export function lesson(id, title, minutes, goal, theory, example, task, starter, checks, hints, solution, quiz) {
  return { id, title, minutes, goal, theory, example, task, starter, checks, hints, solution, quiz };
}
