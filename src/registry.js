// Algorithm registry. Every file src/algos/phaseN.js default-exports an ARRAY of algorithms,
// and this file picks them all up automatically. Adding a phase never requires editing this file.
//
// Algorithm format:
//   { name, kind, def, hint, code:{c,java,py}, marks, run(input), group?, presets? }
//   kind   -> input kind registered in engine/input.js ('array', 'number', 'arrayTarget', ...)
//   def    -> default input text
//   marks  -> { stepName: { c: line, java: line, py: line } }   (1-based line numbers)
//   run    -> parsed input in, array of steps out (see engine/recorder.js)
import { getInputKind } from './engine/input.js';

const REQUIRED = ['name', 'kind', 'def', 'hint', 'code', 'marks', 'run'];
const LANG_IDS = ['c', 'java', 'py'];

export function validateAlgorithm(a) {
  const problems = [];
  REQUIRED.forEach((k) => {
    if (a[k] === undefined) problems.push('missing "' + k + '"');
  });
  if (a.code) {
    LANG_IDS.forEach((l) => {
      if (typeof a.code[l] !== 'string') problems.push('code.' + l + ' must be a string');
    });
  }
  if (a.code && a.marks) {
    Object.entries(a.marks).forEach(([mark, lines]) => {
      LANG_IDS.forEach((l) => {
        const total = typeof a.code[l] === 'string' ? a.code[l].split('\n').length : 0;
        const n = lines[l];
        if (!Number.isInteger(n) || n < 1 || n > total) {
          problems.push('marks.' + mark + '.' + l + ' = ' + n + ' is outside 1..' + total);
        }
      });
    });
  }
  return problems;
}

const modules = import.meta.glob('./algos/phase*.js', { eager: true });
const all = [];
Object.keys(modules)
  .sort()
  .forEach((path) => {
    const list = modules[path].default;
    if (Array.isArray(list)) all.push(...list);
    else console.warn('[registry] ' + path + ' has no default array export');
  });

export const algorithms = all;

export function findAlgorithm(name) {
  return all.find((a) => a.name === name) || null;
}

// Development self-check: structure, mark line ranges, and every recorded step uses a known mark.
if (import.meta.env && import.meta.env.DEV) {
  const seen = new Set();
  all.forEach((a) => {
    if (seen.has(a.name)) console.warn('[registry] duplicate algorithm name: ' + a.name);
    seen.add(a.name);
    const problems = validateAlgorithm(a);
    if (problems.length === 0) {
      try {
        const steps = a.run(getInputKind(a.kind).parse(a.def));
        steps.forEach((s, i) => {
          if (!a.marks[s.mark]) problems.push('step ' + (i + 1) + ' uses unknown mark "' + s.mark + '"');
        });
      } catch (e) {
        problems.push('default input failed: ' + e.message);
      }
    }
    if (problems.length) console.warn('[registry] ' + a.name + ': ' + [...new Set(problems)].join('; '));
  });
}
