export const LANGS = [
  { id: 'c', label: 'C' },
  { id: 'java', label: 'Java' },
  { id: 'py', label: 'Python' },
];

// Line number (1-based) to highlight for this step in this language, or null.
export function lineFor(algo, step, lang) {
  if (step && Number.isInteger(step.line)) return step.line;
  const m = algo && algo.marks && algo.marks[step.mark];
  return m && Number.isInteger(m[lang]) ? m[lang] : null;
}
