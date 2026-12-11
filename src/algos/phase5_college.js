import { createRecorder } from '../engine/recorder.js';
import { InputError } from '../engine/input.js';
import '../engine/kinds2.js';

// Helper to verify line numbers stay clean and consistent.
const L = (c, java, py) => ({ c, java, py });

const swapNoTemp = {
  name: 'Swap Two Numbers (no temp)',
  group: 'Basics',
  kind: 'numberPair',
  def: '25, 42',
  hint: 'Swap two numbers a and b in-place using arithmetic (or XOR) without allocating a third temporary variable.',
  presets: [
    { label: '25, 42', value: '25, 42' },
    { label: '10, 99', value: '10, 99' },
  ],
  code: {
    c: [
      'void swapNoTemp(int a, int b) {',
      '    a = a + b;',
      '    b = a - b;',
      '    a = a - b;',
      '}',
    ].join('\n'),
    java: [
      'void swapNoTemp(int a, int b) {',
      '    a = a + b;',
      '    b = a - b;',
      '    a = a - b;',
      '}',
    ].join('\n'),
    py: [
      'def swap_no_temp(a, b):',
      '    a = a + b',
      '    b = a - b',
      '    a = a - b',
      '    return a, b',
    ].join('\n'),
  },
  marks: {
    init: L(1, 1, 1),
    add: L(2, 2, 2),
    subB: L(3, 3, 3),
    subA: L(4, 4, 4),
    done: L(5, 5, 5),
  },
  run({ a, b }) {
    const rec = createRecorder();
    let x = a;
    let y = b;
    rec.push('init', { arr: [x, y], active: [0, 1], vars: { a: x, b: y }, note: `Start with a = ${x}, b = ${y}.` });
    x = x + y;
    rec.push('add', { arr: [x, y], active: [0], vars: { a: x, b: y }, note: `a = a + b = ${x}. Now a holds the sum.` });
    y = x - y;
    rec.push('subB', { arr: [x, y], swap: [0, 1], vars: { a: x, b: y }, note: `b = a - b = ${y}. b now has original a!` });
    x = x - y;
    rec.push('subA', { arr: [x, y], swap: [0, 1], vars: { a: x, b: y }, note: `a = a - b = ${x}. a now has original b!` });
    rec.push('done', { arr: [x, y], sorted: [0, 1], doneLabel: 'swapped!', vars: { a: x, b: y }, note: `Swapped! a = ${x}, b = ${y}.` });
    return rec.steps;
  },
};

const sumDigitsReverse = {
  name: 'Sum of Digits & Reverse Number',
  group: 'Basics',
  kind: 'number',
  def: '4729',
  hint: 'Extract each digit from right to left using n % 10, add it to sum, build rev = rev * 10 + digit, then drop the last digit with n / 10.',
  presets: [
    { label: '4729', value: '4729' },
    { label: '1205', value: '1205' },
  ],
  code: {
    c: [
      'void digitStats(int n) {',
      '    int sum = 0, rev = 0;',
      '    while (n > 0) {',
      '        int d = n % 10;',
      '        sum += d;',
      '        rev = rev * 10 + d;',
      '        n /= 10;',
      '    }',
      '}',
    ].join('\n'),
    java: [
      'void digitStats(int n) {',
      '    int sum = 0, rev = 0;',
      '    while (n > 0) {',
      '        int d = n % 10;',
      '        sum += d;',
      '        rev = rev * 10 + d;',
      '        n /= 10;',
      '    }',
      '}',
    ].join('\n'),
    py: [
      'def digit_stats(n):',
      '    total, rev = 0, 0',
      '    while n > 0:',
      '        d = n % 10',
      '        total += d',
      '        rev = rev * 10 + d',
      '        n //= 10',
      '    return total, rev',
    ].join('\n'),
  },
  marks: {
    init: L(2, 2, 2),
    loop: L(3, 3, 3),
    mod: L(4, 4, 4),
    add: L(5, 5, 5),
    rev: L(6, 6, 6),
    div: L(7, 7, 7),
    done: L(9, 9, 8),
  },
  run({ n }) {
    if (n < 0) throw new InputError('Enter a non-negative integer for Sum of Digits.');
    const rec = createRecorder();
    let rem = String(n).split('').map(Number);
    let cur = n;
    let sum = 0;
    let rev = 0;
    rec.push('init', { arr: [...rem], vars: { n: cur, sum, rev }, note: `Start with n = ${cur}, sum = 0, rev = 0.` });
    while (cur > 0) {
      const lastIdx = rem.length - 1;
      rec.push('loop', { arr: [...rem], active: [lastIdx], vars: { n: cur, sum, rev }, note: `n = ${cur} > 0, inspect last digit ${rem[lastIdx]}.` });
      const d = cur % 10;
      rec.push('mod', { arr: [...rem], active: [lastIdx], vars: { n: cur, d, sum, rev }, note: `Extract last digit d = ${cur} % 10 = ${d}.` });
      sum += d;
      rec.push('add', { arr: [...rem], active: [lastIdx], colors: { [lastIdx]: 'cons' }, vars: { n: cur, d, sum, rev }, note: `sum += ${d} -> sum = ${sum}.` });
      rev = rev * 10 + d;
      rec.push('rev', { arr: [...rem], active: [lastIdx], colors: { [lastIdx]: 'vowel' }, vars: { n: cur, d, sum, rev }, note: `rev = rev * 10 + ${d} -> rev = ${rev}.` });
      cur = Math.floor(cur / 10);
      rem = rem.slice(0, -1);
      rec.push('div', { arr: rem.length ? [...rem] : [sum, rev], labels: rem.length ? {} : { 0: 'Σ:' + sum, 1: '↺:' + rev }, colors: rem.length ? {} : { 0: 'cons', 1: 'vowel' }, vars: { n: cur, sum, rev }, note: `Drop last digit: n = ${cur}.` });
    }
    rec.push('done', { arr: [sum, rev], labels: { 0: 'Σ:' + sum, 1: '↺:' + rev }, colors: { 0: 'cons', 1: 'vowel' }, sorted: [0, 1], doneLabel: `sum=${sum} · rev=${rev}`, vars: { n: cur, sum, rev }, note: `Done! Sum of digits = ${sum} (cyan), Reversed = ${rev} (pink).` });
    return rec.steps;
  },
};

const armstrongCheck = {
  name: 'Armstrong Number Check',
  group: 'Basics',
  kind: 'number',
  def: '153',
  hint: 'An Armstrong number equals the sum of its digits each raised to the power of the digit count (e.g. 1³ + 5³ + 3³ = 153).',
  presets: [
    { label: '153 (Yes)', value: '153' },
    { label: '370 (Yes)', value: '370' },
    { label: '123 (No)', value: '123' },
  ],
  code: {
    c: [
      'int isArmstrong(int n) {',
      '    int temp = n, sum = 0, d = 0;',
      '    for (int t = n; t > 0; t /= 10) d++;',
      '    while (temp > 0) {',
      '        int r = temp % 10;',
      '        sum += (int)pow(r, d);',
      '        temp /= 10;',
      '    }',
      '    return sum == n;',
      '}',
    ].join('\n'),
    java: [
      'boolean isArmstrong(int n) {',
      '    int temp = n, sum = 0;',
      '    int d = String.valueOf(n).length();',
      '    while (temp > 0) {',
      '        int r = temp % 10;',
      '        sum += Math.pow(r, d);',
      '        temp /= 10;',
      '    }',
      '    return sum == n;',
      '}',
    ].join('\n'),
    py: [
      'def is_armstrong(n):',
      '    d = len(str(n))',
      '    temp, total = n, 0',
      '    while temp > 0:',
      '        r = temp % 10',
      '        total += r ** d',
      '        temp //= 10',
      '    return total == n',
    ].join('\n'),
  },
  marks: {
    init: L(2, 2, 3),
    count: L(3, 3, 2),
    loop: L(4, 4, 4),
    pow: L(6, 6, 6),
    div: L(7, 7, 7),
    ret: L(9, 9, 8),
  },
  run({ n }) {
    if (n < 0) throw new InputError('Enter a non-negative integer for Armstrong Check.');
    const rec = createRecorder();
    const digits = String(n).split('').map(Number);
    const d = digits.length;
    let temp = n;
    let sum = 0;
    let pos = d - 1;
    const doneColors = {};
    rec.push('init', { arr: digits, vars: { n, temp, sum }, note: `Check if ${n} is an Armstrong number.` });
    rec.push('count', { arr: digits, active: digits.map((_, i) => i), vars: { n, d, sum }, note: `Number of digits d = ${d}.` });
    while (temp > 0) {
      rec.push('loop', { arr: digits, active: [pos], colors: { ...doneColors }, vars: { temp, sum, d }, note: `Process digit ${digits[pos]}.` });
      const r = temp % 10;
      const p = Math.pow(r, d);
      sum += p;
      rec.push('pow', { arr: digits, active: [pos], colors: { ...doneColors, [pos]: 'vowel' }, vars: { r, power: p, sum }, note: `${r}^${d} = ${p}, sum = ${sum}.` });
      temp = Math.floor(temp / 10);
      doneColors[pos] = 'cons';
      rec.push('div', { arr: digits, colors: { ...doneColors }, vars: { temp, sum }, note: `Remaining temp = ${temp}.` });
      pos--;
    }
    const ok = sum === n;
    const finalColors = Object.fromEntries(digits.map((_, k) => [k, ok ? 'sorted' : 'alert']));
    rec.push('ret', {
      arr: digits, sorted: ok ? digits.map((_, k) => k) : [], colors: finalColors,
      doneLabel: ok ? `${n} is Armstrong!` : `${sum} ≠ ${n} (No)`,
      vars: { sum, n, isArmstrong: ok },
      note: ok ? `${sum} == ${n}: Armstrong number (green)!` : `${sum} != ${n}: Not an Armstrong number (red).`,
    });
    return rec.steps;
  },
};

const fastPower = {
  name: 'Power (Fast Exponentiation)',
  group: 'Basics',
  kind: 'numberPair',
  def: '2, 10',
  hint: 'Compute a^b in O(log b) steps. Multiply the result by the base when the exponent is odd, then halve the exponent and square the base if another iteration is needed.',
  presets: [
    { label: '2^10', value: '2, 10' },
    { label: '3^5', value: '3, 5' },
  ],
  code: {
    c: [
      'long long power(long long base, int exp) {',
      '    long long res = 1;',
      '    while (exp > 0) {',
      '        if (exp % 2 == 1) res *= base;',
      '        exp /= 2;',
      '        if (exp > 0) base *= base;',
      '    }',
      '    return res;',
      '}',
    ].join('\n'),
    java: [
      'long power(long base, int exp) {',
      '    long res = 1;',
      '    while (exp > 0) {',
      '        if (exp % 2 == 1) res *= base;',
      '        exp /= 2;',
      '        if (exp > 0) base *= base;',
      '    }',
      '    return res;',
      '}',
    ].join('\n'),
    py: [
      'def power(base, exp):',
      '    res = 1',
      '    while exp > 0:',
      '        if exp % 2 == 1:',
      '            res *= base',
      '        exp //= 2',
      '        if exp > 0: base *= base',
      '    return res',
    ].join('\n'),
  },
  marks: {
    init: L(2, 2, 2),
    loop: L(3, 3, 3),
    odd: L(4, 4, 5),
    sq: L(6, 6, 7),
    half: L(5, 5, 6),
    ret: L(8, 8, 8),
  },
  run({ a, b }) {
    if (b > 30) throw new InputError('Keep exponent <= 30 so numbers stay readable.');
    if (BigInt(a) ** BigInt(b) > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new InputError('Choose a smaller base or exponent so the trace can show the exact result.');
    }
    const rec = createRecorder();
    let base = a;
    let exp = b;
    let res = 1;
    const snap = (extra) => ({
      arr: [base, exp, res],
      labels: { 0: 'b:' + base, 1: 'e:' + exp, 2: 'r:' + res },
      colors: { 0: 'cons', 1: 'other', 2: 'vowel', ...(extra.colors || {}) },
      ...extra,
    });
    rec.push('init', snap({ vars: { base, exp, res }, note: `Compute ${a}^${b}: blocks show base (${base}), exp (${exp}), res (${res}).` }));
    while (exp > 0) {
      rec.push('loop', snap({ active: [1], vars: { base, exp, res }, note: `exp = ${exp} > 0.` }));
      if (exp % 2 === 1) {
        res *= base;
        rec.push('odd', snap({ active: [0, 2], colors: { 0: 'cons', 1: 'other', 2: 'sorted' }, vars: { base, exp, res }, note: `exp is odd -> res *= ${base} = ${res}.` }));
      }
      exp = Math.floor(exp / 2);
      rec.push('half', snap({ active: [1], vars: { base, exp, res }, note: `Halve exponent -> exp = ${exp}.` }));
      if (exp > 0) {
        base *= base;
        rec.push('sq', snap({ active: [0], vars: { base, exp, res }, note: `Square base -> base = ${base}.` }));
      }
    }
    rec.push('ret', { arr: [res], sorted: [0], doneLabel: `${a}^${b} = ${res}`, vars: { res }, note: `Result: ${a}^${b} = ${res}.` });
    return rec.steps;
  },
};

const countVowels = {
  name: 'Count Vowels & Consonants',
  group: 'Basics',
  kind: 'text',
  def: 'algoverse',
  hint: 'Scan each character of the string once and increment either the vowel counter or consonant counter.',
  presets: [
    { label: 'algoverse', value: 'algoverse' },
    { label: 'education', value: 'education' },
  ],
  code: {
    c: [
      'void countVC(char s[]) {',
      '    int v = 0, c = 0;',
      '    for (int i = 0; s[i]; i++) {',
      '        char ch = tolower(s[i]);',
      '        if (strchr("aeiou", ch)) v++;',
      '        else if (isalpha(ch)) c++;',
      '    }',
      '}',
    ].join('\n'),
    java: [
      'void countVC(String s) {',
      '    int v = 0, c = 0;',
      '    for (int i = 0; i < s.length(); i++) {',
      '        char ch = Character.toLowerCase(s.charAt(i));',
      '        if ("aeiou".indexOf(ch) >= 0) v++;',
      '        else if (Character.isLetter(ch)) c++;',
      '    }',
      '}',
    ].join('\n'),
    py: [
      'def count_vc(s):',
      '    v, c = 0, 0',
      '    for ch in s.lower():',
      '        if ch in "aeiou":',
      '            v += 1',
      '        elif ch.isalpha():',
      '            c += 1',
      '    return v, c',
    ].join('\n'),
  },
  marks: {
    init: L(2, 2, 2),
    loop: L(3, 3, 3),
    vowel: L(5, 5, 5),
    cons: L(6, 6, 7),
    done: L(8, 8, 8),
  },
  run({ s }) {
    const rec = createRecorder();
    const chars = s.split('');
    const labels = Object.fromEntries(chars.map((ch, i) => [i, ch]));
    const arr = chars.map((ch) => ('aeiouAEIOU'.includes(ch) ? 2 : 1));
    let v = 0;
    let c = 0;
    const colors = {};
    rec.push('init', { arr, labels, colors: { ...colors }, vars: { v, c }, note: `Count vowels (pink) and consonants (cyan) in "${s}".` });
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i].toLowerCase();
      rec.push('loop', { arr, labels, active: [i], colors: { ...colors }, vars: { i, ch, v, c }, note: `Inspect '${chars[i]}' at index ${i}.` });
      if ('aeiou'.includes(ch)) {
        v++;
        colors[i] = 'vowel';
        rec.push('vowel', { arr, labels, active: [i], colors: { ...colors }, vars: { i, ch, v, c }, note: `'${chars[i]}' is a vowel -> v = ${v}.` });
      } else if (/[a-z]/.test(ch)) {
        c++;
        colors[i] = 'cons';
        rec.push('cons', { arr, labels, active: [i], colors: { ...colors }, vars: { i, ch, v, c }, note: `'${chars[i]}' is a consonant -> c = ${c}.` });
      } else {
        colors[i] = 'other';
      }
    }
    rec.push('done', { arr, labels, colors: { ...colors }, sorted: chars.map((_, i) => i), doneLabel: `vowels: ${v} · cons: ${c}`, vars: { v, c }, note: `Done! Vowels = ${v} (pink), Consonants = ${c} (cyan).` });
    return rec.steps;
  },
};

const kadaneMaxSubarray = {
  name: "Kadane's Algorithm (Max Subarray)",
  group: 'Arrays and searching',
  kind: 'array',
  def: '-2, 1, -3, 4, -1, 2, 1, -5, 4',
  hint: 'At each element, decide whether to extend the current subarray (cur + a[i]) or start a new one at a[i].',
  presets: [
    { label: 'Classic', value: '-2, 1, -3, 4, -1, 2, 1, -5, 4' },
    { label: 'All Neg', value: '-5, -2, -8, -1' },
  ],
  code: {
    c: [
      'int maxSubarray(int a[], int n) {',
      '    int cur = a[0], best = a[0];',
      '    for (int i = 1; i < n; i++) {',
      '        cur = a[i] > cur + a[i] ? a[i] : cur + a[i];',
      '        if (cur > best) best = cur;',
      '    }',
      '    return best;',
      '}',
    ].join('\n'),
    java: [
      'int maxSubarray(int[] a) {',
      '    int cur = a[0], best = a[0];',
      '    for (int i = 1; i < a.length; i++) {',
      '        cur = Math.max(a[i], cur + a[i]);',
      '        best = Math.max(best, cur);',
      '    }',
      '    return best;',
      '}',
    ].join('\n'),
    py: [
      'def max_subarray(a):',
      '    cur = best = a[0]',
      '    for i in range(1, len(a)):',
      '        cur = max(a[i], cur + a[i])',
      '        best = max(best, cur)',
      '    return best',
    ].join('\n'),
  },
  marks: {
    init: L(2, 2, 2),
    loop: L(3, 3, 3),
    cur: L(4, 4, 4),
    best: L(5, 5, 5),
    ret: L(7, 7, 6),
  },
  run({ arr }) {
    const rec = createRecorder();
    let cur = arr[0];
    let best = arr[0];
    let bestStart = 0;
    let bestEnd = 0;
    let curStart = 0;
    rec.push('init', { arr, active: [0], vars: { cur, best }, note: `Initialize cur = best = a[0] = ${arr[0]}.` });
    for (let i = 1; i < arr.length; i++) {
      rec.push('loop', { arr, active: [i], vars: { i, cur, best }, note: `Visit a[${i}] = ${arr[i]}.` });
      if (arr[i] > cur + arr[i]) {
        cur = arr[i];
        curStart = i;
      } else {
        cur = cur + arr[i];
      }
      rec.push('cur', { arr, active: [i], vars: { i, cur, best }, note: `cur = max(a[${i}], cur + a[${i}]) = ${cur}.` });
      if (cur > best) {
        best = cur;
        bestStart = curStart;
        bestEnd = i;
      }
      const span = [];
      for (let k = bestStart; k <= bestEnd; k++) span.push(k);
      rec.push('best', { arr, sorted: span, active: [i], vars: { i, cur, best }, note: `best = ${best} (subarray [${bestStart}..${bestEnd}]).` });
    }
    const span = [];
    for (let k = bestStart; k <= bestEnd; k++) span.push(k);
    rec.push('ret', { arr, sorted: span, doneLabel: `max sum = ${best}`, vars: { best }, note: `Maximum subarray sum = ${best}.` });
    return rec.steps;
  },
};

const moveZeros = {
  name: 'Move Zeros to End',
  group: 'Arrays and searching',
  kind: 'array',
  def: '0, 3, 0, 1, 12, 0, 5',
  hint: 'Maintain a slow pointer pos for the next non-zero slot; whenever fast finds a non-zero element, swap it with pos.',
  presets: [
    { label: '0, 3, 0, 1, 12, 0, 5', value: '0, 3, 0, 1, 12, 0, 5' },
    { label: '0, 0, 4, 2', value: '0, 0, 4, 2' },
  ],
  code: {
    c: [
      'void moveZeros(int a[], int n) {',
      '    int pos = 0;',
      '    for (int i = 0; i < n; i++) {',
      '        if (a[i] != 0) {',
      '            int t = a[pos]; a[pos] = a[i]; a[i] = t;',
      '            pos++;',
      '        }',
      '    }',
      '}',
    ].join('\n'),
    java: [
      'void moveZeros(int[] a) {',
      '    int pos = 0;',
      '    for (int i = 0; i < a.length; i++) {',
      '        if (a[i] != 0) {',
      '            int t = a[pos]; a[pos] = a[i]; a[i] = t;',
      '            pos++;',
      '        }',
      '    }',
      '}',
    ].join('\n'),
    py: [
      'def move_zeros(a):',
      '    pos = 0',
      '    for i in range(len(a)):',
      '        if a[i] != 0:',
      '            a[pos], a[i] = a[i], a[pos]',
      '            pos += 1',
    ].join('\n'),
  },
  marks: {
    init: L(2, 2, 2),
    loop: L(3, 3, 3),
    swap: L(5, 5, 5),
    done: L(9, 9, 6),
  },
  run({ arr }) {
    const rec = createRecorder();
    const a = [...arr];
    let pos = 0;
    rec.push('init', { arr: a, vars: { pos }, note: 'Start with slow pointer pos = 0.' });
    for (let i = 0; i < a.length; i++) {
      rec.push('loop', { arr: a, active: [pos, i], vars: { pos, i, val: a[i] }, note: `Check a[${i}] = ${a[i]}.` });
      if (a[i] !== 0) {
        [a[pos], a[i]] = [a[i], a[pos]];
        rec.push('swap', { arr: a, swap: [pos, i], vars: { pos, i }, note: `Non-zero! Swap a[${pos}] and a[${i}], increment pos.` });
        pos++;
      }
    }
    rec.push('done', { arr: a, colors: Object.fromEntries(a.map((v, i) => [i, v === 0 ? 'other' : 'sorted'])), sorted: a.map((_, i) => i), doneLabel: 'zeros moved!', vars: { pos }, note: 'Non-zeros (green) grouped before zeros (slate)!' });
    return rec.steps;
  },
};

const rotateArrayK = {
  name: 'Rotate Array by K',
  group: 'Arrays and searching',
  kind: 'arrayK',
  def: '1, 2, 3, 4, 5, 6, 7 | 3',
  hint: 'Rotate right by k in O(1) space using 3 reversals: reverse all, reverse first k, reverse remaining n-k.',
  presets: [
    { label: 'k = 3', value: '1, 2, 3, 4, 5, 6, 7 | 3' },
    { label: 'k = 2', value: '10, 20, 30, 40, 50 | 2' },
  ],
  code: {
    c: [
      'void rev(int a[], int l, int r) {',
      '    while (l < r) { int t = a[l]; a[l++] = a[r]; a[r--] = t; }',
      '}',
      'void rotate(int a[], int n, int k) {',
      '    k %= n;',
      '    rev(a, 0, n - 1);',
      '    rev(a, 0, k - 1);',
      '    rev(a, k, n - 1);',
      '}',
    ].join('\n'),
    java: [
      'void rev(int[] a, int l, int r) {',
      '    while (l < r) { int t = a[l]; a[l++] = a[r]; a[r--] = t; }',
      '}',
      'void rotate(int[] a, int k) {',
      '    k %= a.length;',
      '    rev(a, 0, a.length - 1);',
      '    rev(a, 0, k - 1);',
      '    rev(a, k, a.length - 1);',
      '}',
    ].join('\n'),
    py: [
      'def rev(a, l, r):',
      '    while l < r:',
      '        a[l], a[r] = a[r], a[l]',
      '        l += 1; r -= 1',
      'def rotate(a, k):',
      '    k %= len(a)',
      '    rev(a, 0, len(a) - 1)',
      '    rev(a, 0, k - 1)',
      '    rev(a, k, len(a) - 1)',
    ].join('\n'),
  },
  marks: {
    mod: L(5, 5, 6),
    r1: L(6, 6, 7),
    r2: L(7, 7, 8),
    r3: L(8, 8, 9),
    swap: L(2, 2, 3),
    done: L(9, 9, 9),
  },
  run({ arr, k }) {
    const rec = createRecorder();
    const a = [...arr];
    const n = a.length;
    const kk = k % n;
    rec.push('mod', { arr: a, vars: { n, k: kk }, note: `Effective rotation k = ${k} % ${n} = ${kk}.` });
    const doRev = (l0, r0, markName, desc) => {
      rec.push(markName, { arr: a, active: [l0, r0], vars: { l: l0, r: r0 }, note: desc });
      let l = l0, r = r0;
      while (l < r) {
        [a[l], a[r]] = [a[r], a[l]];
        rec.push('swap', { arr: a, swap: [l, r], vars: { l, r }, note: `Swap a[${l}] and a[${r}].` });
        l++;
        r--;
      }
    };
    doRev(0, n - 1, 'r1', 'Step 1: Reverse entire array.');
    if (kk > 1) doRev(0, kk - 1, 'r2', `Step 2: Reverse first ${kk} elements.`);
    if (n - kk > 1) doRev(kk, n - 1, 'r3', `Step 3: Reverse remaining ${n - kk} elements.`);
    rec.push('done', { arr: a, sorted: a.map((_, i) => i), doneLabel: `rotated by ${kk}!`, vars: { k: kk }, note: `Rotated right by ${kk}!` });
    return rec.steps;
  },
};

const removeDuplicates = {
  name: 'Remove Duplicates (Sorted)',
  group: 'Arrays and searching',
  kind: 'array',
  def: '1, 1, 2, 2, 2, 3, 4, 4, 5',
  hint: 'Use a slow write pointer w and fast read pointer r; whenever a[r] != a[w], advance w and copy a[r] into a[w].',
  presets: [
    { label: 'Sorted w/ dupes', value: '1, 1, 2, 2, 2, 3, 4, 4, 5' },
    { label: 'All same', value: '7, 7, 7, 7' },
  ],
  code: {
    c: [
      'int removeDupes(int a[], int n) {',
      '    int w = 0;',
      '    for (int r = 1; r < n; r++) {',
      '        if (a[r] != a[w]) {',
      '            w++;',
      '            a[w] = a[r];',
      '        }',
      '    }',
      '    return w + 1;',
      '}',
    ].join('\n'),
    java: [
      'int removeDupes(int[] a) {',
      '    int w = 0;',
      '    for (int r = 1; r < a.length; r++) {',
      '        if (a[r] != a[w]) {',
      '            w++;',
      '            a[w] = a[r];',
      '        }',
      '    }',
      '    return w + 1;',
      '}',
    ].join('\n'),
    py: [
      'def remove_dupes(a):',
      '    w = 0',
      '    for r in range(1, len(a)):',
      '        if a[r] != a[w]:',
      '            w += 1',
      '            a[w] = a[r]',
      '    return w + 1',
    ].join('\n'),
  },
  marks: {
    init: L(2, 2, 2),
    loop: L(3, 3, 3),
    copy: L(6, 6, 6),
    ret: L(9, 9, 7),
  },
  run({ arr }) {
    const rec = createRecorder();
    const a = [...arr].sort((x, y) => x - y);
    let w = 0;
    rec.push('init', { arr: a, active: [0], vars: { w }, note: 'Sorted input; start write pointer w = 0.' });
    for (let r = 1; r < a.length; r++) {
      rec.push('loop', { arr: a, active: [w, r], vars: { w, r }, note: `Compare a[${r}]=${a[r]} with a[${w}]=${a[w]}.` });
      if (a[r] !== a[w]) {
        w++;
        a[w] = a[r];
        rec.push('copy', { arr: a, swap: [w, r], vars: { w, r }, note: `New unique value ${a[r]} -> write to a[${w}].` });
      }
    }
    const uniqueIdx = Array.from({ length: w + 1 }, (_, i) => i);
    rec.push('ret', { arr: a, sorted: uniqueIdx, colors: Object.fromEntries(a.map((_, i) => [i, i <= w ? 'sorted' : 'other'])), doneLabel: `${w + 1} unique`, vars: { uniqueCount: w + 1 }, note: `Unique count = ${w + 1} (green, indices 0..${w}).` });
    return rec.steps;
  },
};

const countingSort = {
  name: 'Counting Sort',
  group: 'Sorting',
  kind: 'array',
  def: '4, 2, 2, 8, 3, 3, 1',
  hint: 'Count how many times each value appears, then reconstruct the sorted array in O(n + k) without comparisons.',
  presets: [
    { label: '4, 2, 2, 8, 3, 3, 1', value: '4, 2, 2, 8, 3, 3, 1' },
    { label: '5, 1, 5, 0, 2', value: '5, 1, 5, 0, 2' },
  ],
  code: {
    c: [
      'void countingSort(int a[], int n, int maxVal) {',
      '    int count[maxVal + 1];',
      '    for (int i = 0; i < n; i++) count[a[i]]++;',
      '    int idx = 0;',
      '    for (int v = 0; v <= maxVal; v++)',
      '        while (count[v]-- > 0) a[idx++] = v;',
      '}',
    ].join('\n'),
    java: [
      'void countingSort(int[] a, int maxVal) {',
      '    int[] count = new int[maxVal + 1];',
      '    for (int x : a) count[x]++;',
      '    int idx = 0;',
      '    for (int v = 0; v <= maxVal; v++)',
      '        while (count[v]-- > 0) a[idx++] = v;',
      '}',
    ].join('\n'),
    py: [
      'def counting_sort(a, max_val):',
      '    count = [0] * (max_val + 1)',
      '    for x in a:',
      '        count[x] += 1',
      '    idx = 0',
      '    for v in range(max_val + 1):',
      '        while count[v] > 0:',
      '            a[idx] = v; idx += 1; count[v] -= 1',
    ].join('\n'),
  },
  marks: {
    count: L(3, 3, 4),
    place: L(6, 6, 8),
    done: L(7, 7, 8),
  },
  run({ arr }) {
    if (arr.some((x) => x < 0 || x > 30)) {
      throw new InputError('Counting Sort keeps values between 0 and 30 for clear frequency tracking.');
    }
    const rec = createRecorder();
    const a = [...arr];
    const maxV = Math.max(...a);
    const count = Array(maxV + 1).fill(0);
    for (let i = 0; i < a.length; i++) {
      count[a[i]]++;
      rec.push('count', { arr: a, active: [i], vars: { i, val: a[i], [`count[${a[i]}]`]: count[a[i]] }, note: `Count a[${i}] = ${a[i]} -> frequency is ${count[a[i]]}.` });
    }
    let idx = 0;
    const doneIdx = [];
    for (let v = 0; v <= maxV; v++) {
      while (count[v] > 0) {
        a[idx] = v;
        doneIdx.push(idx);
        count[v]--;
        rec.push('place', { arr: a, swap: [idx], sorted: [...doneIdx], vars: { v, idx, remaining: count[v] }, note: `Write value ${v} at index ${idx}.` });
        idx++;
      }
    }
    rec.push('done', { arr: a, sorted: a.map((_, i) => i), vars: { n: a.length }, note: 'Counting Sort complete!' });
    return rec.steps;
  },
};

const singlyLinkedList = {
  name: 'Singly Linked List (Insert & Traverse)',
  group: 'Data structures',
  kind: 'array',
  def: '10, 25, 40, 55, 70',
  hint: 'Each node stores data and a next pointer. Traverse from head following next pointers until NULL.',
  presets: [
    { label: '5 Nodes', value: '10, 25, 40, 55, 70' },
    { label: '4 Nodes', value: '3, 9, 12, 18' },
  ],
  code: {
    c: [
      'void traverse(struct Node* head) {',
      '    struct Node* cur = head;',
      '    while (cur != NULL) {',
      '        printf("%d ", cur->data);',
      '        cur = cur->next;',
      '    }',
      '}',
    ].join('\n'),
    java: [
      'void traverse(Node head) {',
      '    Node cur = head;',
      '    while (cur != null) {',
      '        System.out.print(cur.data + " ");',
      '        cur = cur.next;',
      '    }',
      '}',
    ].join('\n'),
    py: [
      'def traverse(head):',
      '    cur = head',
      '    while cur is not None:',
      '        print(cur.data)',
      '        cur = cur.next',
    ].join('\n'),
  },
  marks: {
    init: L(2, 2, 2),
    loop: L(3, 3, 3),
    visit: L(4, 4, 4),
    next: L(5, 5, 5),
    done: L(7, 7, 5),
  },
  run({ arr }) {
    const rec = createRecorder();
    const list = arr.slice(0, 8);
    const n = list.length;
    const W = 640, H = 360;
    const nodes = list.map((v, i) => ({
      id: String(i),
      label: String(v),
      x: 70 + (i * (W - 140)) / Math.max(1, n - 1),
      y: H / 2,
    }));
    const edges = [];
    for (let i = 0; i < n - 1; i++) edges.push({ u: String(i), v: String(i + 1) });
    const graph = { nodes, edges, directed: true, width: W, height: H };
    const visited = [];
    const treeEdges = [];

    rec.push('init', { graph, active: ['0'], vars: { cur: list[0] }, note: `cur = head (${list[0]}).` });
    for (let i = 0; i < n; i++) {
      rec.push('loop', { graph, active: [String(i)], visited: [...visited], treeEdges: [...treeEdges], vars: { cur: list[i], index: i }, note: `cur != NULL (${list[i]}).` });
      visited.push(String(i));
      rec.push('visit', { graph, active: [String(i)], visited: [...visited], treeEdges: [...treeEdges], vars: { printed: list[i] }, note: `Visit/print node data: ${list[i]}.` });
      if (i < n - 1) {
        treeEdges.push([String(i), String(i + 1)]);
        rec.push('next', { graph, active: [String(i + 1)], visited: [...visited], edges: [[String(i), String(i + 1)]], treeEdges: [...treeEdges], vars: { next: list[i + 1] }, note: `Advance cur = cur.next -> ${list[i + 1]}.` });
      }
    }
    rec.push('done', { graph, visited: [...visited], treeEdges: [...treeEdges], vars: { cur: 'NULL' }, note: 'cur == NULL. Linked list traversal complete!' });
    return rec.steps;
  },
};

const bstSearch = {
  name: 'Binary Search Tree (Insert & Search)',
  group: 'Data structures',
  kind: 'arrayTarget',
  def: '50, 30, 70, 20, 40, 60, 80 | 40',
  hint: 'In a BST, left child < parent < right child. Compare target with current node to go left or right.',
  presets: [
    { label: 'Find 40', value: '50, 30, 70, 20, 40, 60, 80 | 40' },
    { label: 'Missing 65', value: '50, 30, 70, 20, 40, 60, 80 | 65' },
  ],
  code: {
    c: [
      'struct Node* search(struct Node* root, int key) {',
      '    while (root != NULL) {',
      '        if (key == root->val) return root;',
      '        root = key < root->val ? root->left : root->right;',
      '    }',
      '    return NULL;',
      '}',
    ].join('\n'),
    java: [
      'Node search(Node root, int key) {',
      '    while (root != null) {',
      '        if (key == root.val) return root;',
      '        root = key < root.val ? root.left : root.right;',
      '    }',
      '    return null;',
      '}',
    ].join('\n'),
    py: [
      'def search(root, key):',
      '    while root is not None:',
      '        if key == root.val:',
      '            return root',
      '        root = root.left if key < root.val else root.right',
      '    return None',
    ].join('\n'),
  },
  marks: {
    loop: L(2, 2, 2),
    found: L(3, 3, 4),
    branch: L(4, 4, 5),
    miss: L(6, 6, 6),
  },
  run({ arr, target }) {
    const rec = createRecorder();
    const vals = arr.slice(0, 11);
    const nodes = [];
    const edges = [];
    let root = null;

    function insert(node, val, depth, x, spread) {
      if (!node) {
        const id = String(nodes.length);
        const created = { id, val, left: null, right: null, x, y: 55 + depth * 75 };
        nodes.push({ id, label: String(val), x: created.x, y: created.y });
        return created;
      }
      if (val < node.val) {
        const hadLeft = !!node.left;
        node.left = insert(node.left, val, depth + 1, x - spread, spread * 0.55);
        if (!hadLeft) edges.push({ u: node.id, v: node.left.id });
      } else if (val > node.val) {
        const hadRight = !!node.right;
        node.right = insert(node.right, val, depth + 1, x + spread, spread * 0.55);
        if (!hadRight) edges.push({ u: node.id, v: node.right.id });
      }
      return node;
    }

    vals.forEach((v) => {
      root = insert(root, v, 0, 320, 140);
    });

    const graph = { nodes, edges, directed: true, width: 640, height: 360 };
    const visited = [];
    const treeEdges = [];
    let cur = root;

    while (cur) {
      visited.push(cur.id);
      rec.push('loop', { graph, active: [cur.id], visited: [...visited], treeEdges: [...treeEdges], vars: { node: cur.val, key: target }, note: `At node ${cur.val}, searching for ${target}.` });
      if (target === cur.val) {
        rec.push('found', { graph, active: [cur.id], visited: [...visited], treeEdges: [...treeEdges], vars: { found: cur.val }, note: `Found ${target}!` });
        return rec.steps;
      }
      const next = target < cur.val ? cur.left : cur.right;
      const dirLabel = target < cur.val ? 'left' : 'right';
      if (next) {
        treeEdges.push([cur.id, next.id]);
        rec.push('branch', { graph, active: [cur.id], edges: [[cur.id, next.id]], visited: [...visited], treeEdges: [...treeEdges], vars: { node: cur.val, key: target, go: dirLabel }, note: `${target} ${target < cur.val ? '<' : '>'} ${cur.val} -> go ${dirLabel} to ${next.val}.` });
      } else {
        rec.push('branch', { graph, active: [cur.id], visited: [...visited], treeEdges: [...treeEdges], vars: { node: cur.val, key: target, go: dirLabel }, note: `${target} ${target < cur.val ? '<' : '>'} ${cur.val} -> ${dirLabel} child is NULL.` });
      }
      cur = next;
    }
    rec.push('miss', { graph, visited: [...visited], treeEdges: [...treeEdges], vars: { found: false }, note: `Key ${target} is not in the BST.` });
    return rec.steps;
  },
};

export default [
  swapNoTemp,
  sumDigitsReverse,
  armstrongCheck,
  fastPower,
  countVowels,
  kadaneMaxSubarray,
  moveZeros,
  rotateArrayK,
  removeDuplicates,
  countingSort,
  singlyLinkedList,
  bstSearch,
];
