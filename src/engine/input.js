// Input kinds: each kind knows how to parse and validate text typed by the user.
// Later phases add kinds with registerInputKind() from their own files.
//
// Parsed shapes:
//   array       -> { arr: number[] }
//   number      -> { n: number }
//   arrayTarget -> { arr: number[], target: number }

export class InputError extends Error {
  constructor(message) {
    super(message);
    this.name = 'InputError';
  }
}

const kinds = new Map();

export function registerInputKind(name, def) {
  kinds.set(name, def);
}

export function getInputKind(name) {
  const k = kinds.get(name);
  if (!k) throw new Error('Unknown input kind "' + name + '"');
  return k;
}

export function parseInput(kindName, text) {
  return getInputKind(kindName).parse(text);
}

export function parseIntList(text, opts = {}) {
  const { min = 1, max = 20, lo = -999, hi = 999, label = 'array' } = opts;
  const raw = String(text == null ? '' : text).trim();
  if (!raw) {
    throw new InputError('The ' + label + ' is empty. Type whole numbers separated by commas, for example 5, 3, 8.');
  }
  const parts = raw.split(/[\s,]+/).filter(Boolean);
  const out = [];
  parts.forEach((p, i) => {
    if (!/^[-+]?\d+$/.test(p)) {
      throw new InputError('Item ' + (i + 1) + ' ("' + p + '") is not a whole number. Use digits only, separated by commas.');
    }
    const v = parseInt(p, 10);
    if (v < lo || v > hi) {
      throw new InputError('Item ' + (i + 1) + ' (' + v + ') is outside the allowed range ' + lo + ' to ' + hi + '.');
    }
    out.push(v);
  });
  if (out.length < min) {
    throw new InputError('Enter at least ' + min + ' number' + (min > 1 ? 's' : '') + ' (you entered ' + out.length + ').');
  }
  if (out.length > max) {
    throw new InputError('Enter at most ' + max + ' numbers so the animation stays readable (you entered ' + out.length + ').');
  }
  return out;
}

export function parseInteger(text, opts = {}) {
  const { lo = -1000000, hi = 1000000, label = 'number' } = opts;
  const raw = String(text == null ? '' : text).trim();
  if (!raw) throw new InputError('The ' + label + ' is empty. Type a whole number such as 12.');
  if (!/^[-+]?\d+$/.test(raw)) throw new InputError('"' + raw + '" is not a whole number.');
  const v = parseInt(raw, 10);
  if (v < lo || v > hi) throw new InputError('The ' + label + ' ' + v + ' is outside the allowed range ' + lo + ' to ' + hi + '.');
  return v;
}

export function randomList(len = 7, lo = 1, hi = 50) {
  const out = [];
  for (let i = 0; i < len; i++) out.push(lo + Math.floor(Math.random() * (hi - lo + 1)));
  return out.join(', ');
}

registerInputKind('array', {
  label: 'Array',
  placeholder: '5, 1, 4, 2, 8',
  help: 'Whole numbers separated by commas (1 to 20 numbers, each from -999 to 999).',
  parse: (text) => ({ arr: parseIntList(text) }),
  random: () => randomList(7),
  presets: [
    { label: 'Classic', value: '5, 1, 4, 2, 8' },
    { label: 'Already sorted', value: '1, 2, 3, 4, 5, 6' },
    { label: 'Reversed', value: '9, 7, 5, 3, 1' },
    { label: 'Duplicates', value: '4, 2, 4, 1, 2, 4' },
    { label: 'Nearly sorted', value: '1, 2, 4, 3, 5, 6' },
  ],
});

registerInputKind('number', {
  label: 'Number',
  placeholder: '12',
  help: 'A single whole number.',
  parse: (text) => ({ n: parseInteger(text) }),
  random: () => String(1 + Math.floor(Math.random() * 30)),
  presets: [
    { label: '6', value: '6' },
    { label: '17', value: '17' },
    { label: '36', value: '36' },
  ],
});

registerInputKind('arrayTarget', {
  label: 'Array and target',
  placeholder: '2, 5, 9, 14 | 9',
  help: 'Write the array, then a bar (|) or semicolon, then the target. Example: 2, 5, 9, 14 | 9',
  parse: (text) => {
    const raw = String(text == null ? '' : text);
    const parts = raw.split(/[|;]/);
    if (parts.length !== 2) {
      throw new InputError('Use the format "array | target", for example 2, 5, 9, 14 | 9.');
    }
    return {
      arr: parseIntList(parts[0]),
      target: parseInteger(parts[1], { lo: -999, hi: 999, label: 'target' }),
    };
  },
  random: () => {
    const arr = randomList(7).split(', ').map(Number);
    return arr.join(', ') + ' | ' + arr[Math.floor(Math.random() * arr.length)];
  },
  presets: [
    { label: 'Found', value: '2, 5, 9, 14, 20 | 9' },
    { label: 'Missing', value: '2, 5, 9, 14, 20 | 7' },
  ],
});

registerInputKind('matrix', {
  label: 'Matrix',
  placeholder: '1, 2, 3; 4, 5, 6',
  help: 'Separate rows with semicolons and numbers with commas. Use up to 8 rows and 8 columns of integers from -999 to 999.',
  parse(text) {
    const rows = text.split(';');
    if (rows.length > 8) throw new InputError('Use up to eight rows.');
    const matrix = rows.map(row => parseIntList(row, { max: 8 }));
    if (matrix.some(row => row.length !== matrix[0].length)) throw new InputError('Each row must have the same number of columns.');
    return { matrix };
  },
  random: () => Array.from({ length: 3 }, () => randomList(4, -9, 25)).join('; '),
  presets: [
    { label: '3 × 4', value: '1,2,3,4; 5,6,7,8; 9,10,11,12' },
    { label: 'Square', value: '2,4,8; 3,5,7; 9,6,1' },
    { label: 'One column', value: '5; 0; -2; 8' },
  ],
});

registerInputKind('none', {
  label: 'No input',
  placeholder: '',
  parse: () => ({}),
});
