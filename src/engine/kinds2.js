// Phase 2 input kinds. Imported by phase2.js and phase2b.js (ES modules run this file once).
//   text              -> { s }
//   numberPair        -> { a, b }
//   arrayK            -> { arr, k }
//   stackOps/queueOps -> { ops: [{ op, val? }] }
//   sortedArrayTarget -> { arr (ascending), target }
import { registerInputKind, getInputKind, InputError, parseIntList, parseInteger, randomList } from './input.js';

// The Random button of the shared 'number' kind (Phase 1) can give up to 30, but Factorial accepts
// at most 15. This re-registers 'number' with the same parser and presets and a safer random range.
const baseNumber = getInputKind('number');
registerInputKind('number', { ...baseNumber, random: () => String(1 + Math.floor(Math.random() * 15)) });

registerInputKind('text', {
  label: 'Text',
  placeholder: 'racecar',
  help: 'Letters and digits only, 1 to 12 characters. Upper and lower case are treated as equal.',
  parse: (text) => {
    const s = String(text == null ? '' : text).trim();
    if (!s) throw new InputError('The text is empty. Type a word such as racecar.');
    const bad = s.match(/[^A-Za-z0-9]/);
    if (bad) throw new InputError('Use letters and digits only. The character "' + bad[0] + '" is not allowed.');
    if (s.length > 12) throw new InputError('Use at most 12 characters so every letter fits on screen (you typed ' + s.length + ').');
    return { s };
  },
  random: () => ['level', 'rotor', 'banana', 'noon', 'Madam', 'python'][Math.floor(Math.random() * 6)],
  presets: [
    { label: 'racecar', value: 'racecar' },
    { label: 'Level', value: 'Level' },
    { label: 'banana', value: 'banana' },
    { label: 'abba', value: 'abba' },
  ],
});

registerInputKind('numberPair', {
  label: 'Two numbers',
  placeholder: '48, 18',
  help: 'Two whole numbers from 1 to 9999, separated by a comma. Example: 48, 18',
  parse: (text) => {
    const parts = String(text == null ? '' : text).trim().split(/[\s,|;]+/).filter(Boolean);
    if (parts.length !== 2) throw new InputError('Enter exactly two numbers separated by a comma, for example 48, 18.');
    const [a, b] = parts.map((p, i) => parseInteger(p, { lo: 1, hi: 9999, label: i === 0 ? 'first number' : 'second number' }));
    return { a, b };
  },
  random: () => 1 + Math.floor(Math.random() * 200) + ', ' + (1 + Math.floor(Math.random() * 200)),
  presets: [
    { label: '48, 18', value: '48, 18' },
    { label: 'Coprime', value: '17, 5' },
    { label: '100, 75', value: '100, 75' },
  ],
});

registerInputKind('arrayK', {
  label: 'Array and window size k',
  placeholder: '2, 1, 5, 1, 3, 2 | 3',
  help: 'The array, then a bar (|), then the window size k (1 up to the array length). Example: 2, 1, 5, 1, 3, 2 | 3',
  parse: (text) => {
    const parts = String(text == null ? '' : text).split(/[|;]/);
    if (parts.length !== 2) throw new InputError('Use the format "array | k", for example 2, 1, 5, 1, 3, 2 | 3.');
    const arr = parseIntList(parts[0]);
    const k = parseInteger(parts[1], { lo: 1, hi: 999, label: 'window size k' });
    if (k > arr.length) throw new InputError('The window size k = ' + k + ' is larger than the array (' + arr.length + ' numbers).');
    return { arr, k };
  },
  random: () => {
    const len = 6 + Math.floor(Math.random() * 3);
    return randomList(len, 1, 9) + ' | ' + (2 + Math.floor(Math.random() * 3));
  },
  presets: [
    { label: 'k = 3', value: '2, 1, 5, 1, 3, 2 | 3' },
    { label: 'k = 1', value: '4, 8, 1, 6 | 1' },
    { label: 'k = n', value: '3, 5, 2 | 3' },
  ],
});

function opsKind(name, valueVerb, removeVerb, defaultHelp, presets, randomText) {
  registerInputKind(name, {
    label: 'Operations',
    placeholder: presets[0].value,
    help: defaultHelp,
    parse: (text) => {
      const raw = String(text == null ? '' : text).trim();
      if (!raw) throw new InputError('No operations given. Example: ' + presets[0].value);
      const items = raw.split(/[,;]/).map((x) => x.trim());
      if (items.some((x) => x === '')) throw new InputError('There is an empty operation. Check for a doubled or trailing comma.');
      if (items.length > 15) throw new InputError('Use at most 15 operations (you typed ' + items.length + ').');
      const ops = items.map((item, i) => {
        const m = item.match(/^([A-Za-z]+)(?:\s+([-+]?\d+))?$/);
        if (!m) throw new InputError('Operation ' + (i + 1) + ' ("' + item + '") is not understood. Use ' + valueVerb + ' <number>, ' + removeVerb + ' or peek.');
        const op = m[1].toLowerCase();
        if (![valueVerb, removeVerb, 'peek'].includes(op)) {
          throw new InputError('Operation ' + (i + 1) + ' ("' + m[1] + '") is unknown. Allowed: ' + valueVerb + ' <number>, ' + removeVerb + ', peek.');
        }
        if (op === valueVerb) {
          if (m[2] === undefined) throw new InputError('Operation ' + (i + 1) + ': ' + valueVerb + ' needs a number, for example "' + valueVerb + ' 5".');
          const val = parseInt(m[2], 10);
          if (val < -999 || val > 999) throw new InputError('Operation ' + (i + 1) + ': the value ' + val + ' must be between -999 and 999.');
          return { op, val };
        }
        if (m[2] !== undefined) throw new InputError('Operation ' + (i + 1) + ': ' + op + ' does not take a number.');
        return { op };
      });
      return { ops };
    },
    random: randomText,
    presets,
  });
}

opsKind(
  'stackOps', 'push', 'pop',
  'Comma-separated operations: push <number>, pop, peek (at most 15). The stack has 8 slots.',
  [
    { label: 'Basic', value: 'push 5, push 3, pop, push 8, peek' },
    { label: 'Overflow', value: 'push 1, push 2, push 3, push 4, push 5, push 6, push 7, push 8, push 9' },
    { label: 'Underflow', value: 'pop, push 4, pop, pop' },
  ],
  () => 'push ' + (1 + Math.floor(Math.random() * 20)) + ', push ' + (1 + Math.floor(Math.random() * 20)) + ', pop, push ' + (1 + Math.floor(Math.random() * 20)) + ', peek, pop'
);

opsKind(
  'queueOps', 'enqueue', 'dequeue',
  'Comma-separated operations: enqueue <number>, dequeue, peek (at most 15). The queue has 8 slots.',
  [
    { label: 'Basic', value: 'enqueue 4, enqueue 7, dequeue, enqueue 1, peek, dequeue' },
    { label: 'Empty dequeue', value: 'dequeue, enqueue 2, dequeue' },
    { label: 'Fills up', value: 'enqueue 1, enqueue 2, enqueue 3, enqueue 4, enqueue 5, enqueue 6, enqueue 7, enqueue 8, dequeue, enqueue 9' },
  ],
  () => 'enqueue ' + (1 + Math.floor(Math.random() * 20)) + ', enqueue ' + (1 + Math.floor(Math.random() * 20)) + ', dequeue, enqueue ' + (1 + Math.floor(Math.random() * 20)) + ', peek'
);

registerInputKind('sortedArrayTarget', {
  label: 'Sorted array and target',
  placeholder: '2, 5, 8, 12, 16, 23 | 12',
  help: 'A sorted array (smallest to largest), a bar (|), then the target. Example: 2, 5, 8, 12, 16, 23 | 12',
  parse: (text) => {
    const parsed = getInputKind('arrayTarget').parse(text);
    for (let i = 1; i < parsed.arr.length; i++) {
      if (parsed.arr[i - 1] > parsed.arr[i]) {
        throw new InputError(
          'This algorithm needs the array sorted from smallest to largest, but ' + parsed.arr[i - 1] +
          ' (item ' + i + ') is followed by ' + parsed.arr[i] + ' (item ' + (i + 1) + ').'
        );
      }
    }
    return parsed;
  },
  random: () => {
    const arr = randomList(8, 1, 60).split(', ').map(Number).sort((x, y) => x - y);
    return arr.join(', ') + ' | ' + arr[Math.floor(Math.random() * arr.length)];
  },
  presets: [
    { label: 'Found', value: '2, 5, 8, 12, 16, 23, 38, 56 | 23' },
    { label: 'Missing', value: '2, 5, 8, 12, 16, 23, 38, 56 | 20' },
    { label: 'First item', value: '2, 5, 8, 12, 16, 23, 38, 56 | 2' },
  ],
});
