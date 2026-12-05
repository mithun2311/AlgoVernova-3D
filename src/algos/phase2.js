// Phase 2 (part 1): Reverse Array, Palindrome, Max / Second Max, Prime Check,
// Euclidean GCD, Factorial, Fibonacci, Prefix Sum.
import { createRecorder } from '../engine/recorder.js';
import { InputError } from '../engine/input.js';
import '../engine/kinds2.js';

const L = (lines) => lines.join('\n');
const all = (a) => a.map((_, k) => k);

/* ---------------------------------------------------------------- Reverse Array */
const reverseArray = {
  name: 'Reverse Array',
  kind: 'array',
  group: 'Basics',
  def: '1, 2, 3, 4, 5, 6',
  hint: 'Two pointers start at both ends. Swap the pair they point at, move both inward, and stop when they meet or cross.',
  code: {
    c: L([
      'void reverse(int a[], int n) {',
      '  int i = 0, j = n - 1;',
      '  while (i < j) {',
      '    int t = a[i]; a[i] = a[j]; a[j] = t;',
      '    i++; j--;',
      '  }',
      '}',
    ]),
    java: L([
      'static void reverse(int[] a) {',
      '  int i = 0, j = a.length - 1;',
      '  while (i < j) {',
      '    int t = a[i]; a[i] = a[j]; a[j] = t;',
      '    i++; j--;',
      '  }',
      '}',
    ]),
    py: L([
      'def reverse(a):',
      '    i, j = 0, len(a) - 1',
      '    while i < j:',
      '        a[i], a[j] = a[j], a[i]',
      '        i += 1',
      '        j -= 1',
      '    return a',
    ]),
  },
  marks: {
    init: { c: 2, java: 2, py: 2 },
    check: { c: 3, java: 3, py: 3 },
    swap: { c: 4, java: 4, py: 4 },
    move: { c: 5, java: 5, py: 5 },
    done: { c: 7, java: 7, py: 7 },
  },
  run({ arr }) {
    const a = [...arr];
    const r = createRecorder();
    let i = 0;
    let j = a.length - 1;
    r.push('init', { vars: { i, j }, arr: a, active: i < j ? [i, j] : [], note: 'i starts at the first index and j at the last index.' });
    for (;;) {
      const go = i < j;
      r.push('check', {
        vars: { i, j }, arr: a, active: go ? [i, j] : i === j ? [i] : [],
        note: go ? 'i = ' + i + ' < j = ' + j + ': the pointers have not met, so swap.' : 'i = ' + i + ' is not less than j = ' + j + ': the pointers met, so stop.',
      });
      if (!go) break;
      const t = a[i];
      a[i] = a[j];
      a[j] = t;
      r.push('swap', { vars: { i, j }, arr: a, swap: [i, j], note: 'Swap a[' + i + '] and a[' + j + ']: now ' + a[i] + ' and ' + a[j] + '.' });
      i++;
      j--;
      r.push('move', { vars: { i, j }, arr: a, active: i < j ? [i, j] : i === j ? [i] : [], note: 'Move inward: i = ' + i + ', j = ' + j + '.' });
    }
    r.push('done', { vars: { i, j }, arr: a, sorted: all(a), doneLabel: 'reversed!', note: 'Reversed array: [' + a.join(', ') + '].' });
    return r.steps;
  },
};

/* ---------------------------------------------------------------- Palindrome */
const palindrome = {
  name: 'Palindrome Check',
  kind: 'text',
  group: 'Basics',
  def: 'racecar',
  hint: 'Compare the first and last letters, then the second and second-to-last, and so on. One mismatch proves it is not a palindrome. Case is ignored.',
  code: {
    c: L([
      'int isPalindrome(char s[], int n) {',
      '  int i = 0, j = n - 1;',
      '  while (i < j) {',
      '    if (tolower(s[i]) != tolower(s[j])) return 0;',
      '    i++; j--;',
      '  }',
      '  return 1;',
      '}',
    ]),
    java: L([
      'static boolean isPalindrome(String s) {',
      '  int i = 0, j = s.length() - 1;',
      '  while (i < j) {',
      '    if (Character.toLowerCase(s.charAt(i)) != Character.toLowerCase(s.charAt(j))) return false;',
      '    i++; j--;',
      '  }',
      '  return true;',
      '}',
    ]),
    py: L([
      'def is_palindrome(s):',
      '    i, j = 0, len(s) - 1',
      '    while i < j:',
      '        if s[i].lower() != s[j].lower():',
      '            return False',
      '        i += 1',
      '        j -= 1',
      '    return True',
    ]),
  },
  marks: {
    init: { c: 2, java: 2, py: 2 },
    check: { c: 3, java: 3, py: 3 },
    compare: { c: 4, java: 4, py: 4 },
    mismatch: { c: 4, java: 4, py: 5 },
    move: { c: 5, java: 5, py: 6 },
    yes: { c: 7, java: 7, py: 8 },
  },
  run({ s }) {
    const chars = [...s];
    const codes = chars.map((c) => c.charCodeAt(0));
    const labels = {};
    chars.forEach((c, k) => { labels[k] = c; });
    const r = createRecorder();
    let i = 0;
    let j = chars.length - 1;
    const matched = [];
    const snap = (extra) => ({ arr: codes, labels, sorted: [...matched], ...extra });
    r.push('init', snap({ vars: { i, j }, active: i < j ? [i, j] : [], note: 'Compare the two ends of "' + s + '" and work inward.' }));
    for (;;) {
      const go = i < j;
      r.push('check', snap({
        vars: { i, j }, active: go ? [i, j] : i === j ? [i] : [],
        note: go ? 'i = ' + i + ' < j = ' + j + ': there is still a pair to compare.' : 'i = ' + i + ' is not less than j = ' + j + ': nothing left to compare.',
      }));
      if (!go) break;
      const x = chars[i];
      const y = chars[j];
      const same = x.toLowerCase() === y.toLowerCase();
      r.push('compare', snap({
        vars: { i, j, 's[i]': x, 's[j]': y }, active: [i, j],
        note: "Compare '" + x + "' (index " + i + ") with '" + y + "' (index " + j + '): ' + (same ? 'equal.' : 'different.'),
      }));
      if (!same) {
        r.push('mismatch', snap({
          vars: { i, j, 's[i]': x, 's[j]': y },
          colors: { [i]: 'alert', [j]: 'alert' },
          doneLabel: 'not palindrome',
          note: 'Mismatch, so "' + s + '" is NOT a palindrome. Return false.',
        }));
        return r.steps;
      }
      matched.push(i, j);
      i++;
      j--;
      r.push('move', snap({ vars: { i, j }, active: i < j ? [i, j] : i === j ? [i] : [], note: 'Move inward: i = ' + i + ', j = ' + j + '.' }));
    }
    r.push('yes', { arr: codes, labels, sorted: all(chars), doneLabel: 'palindrome!', vars: { i, j }, note: 'Every pair matched, so "' + s + '" IS a palindrome. Return true.' });
    return r.steps;
  },
};

/* ---------------------------------------------------------------- Max / Second Max */
const maxSecond = {
  name: 'Max and Second Max',
  kind: 'array',
  group: 'Basics',
  def: '4, 9, 2, 7, 9, 5',
  hint: 'One pass keeps two numbers: the largest so far and the largest value strictly smaller than it. A new maximum pushes the old maximum down to second place.',
  code: {
    c: L([
      'void maxTwo(int a[], int n) {',
      '  int max = a[0], second = INT_MIN;   // INT_MIN means "none yet"',
      '  for (int i = 1; i < n; i++) {',
      '    if (a[i] > max) {',
      '      second = max; max = a[i];',
      '    } else if (a[i] < max && a[i] > second) {',
      '      second = a[i];',
      '    }',
      '  }',
      '}',
    ]),
    java: L([
      'static void maxTwo(int[] a) {',
      '  int max = a[0], second = Integer.MIN_VALUE;   // MIN_VALUE means "none yet"',
      '  for (int i = 1; i < a.length; i++) {',
      '    if (a[i] > max) {',
      '      second = max; max = a[i];',
      '    } else if (a[i] < max && a[i] > second) {',
      '      second = a[i];',
      '    }',
      '  }',
      '}',
    ]),
    py: L([
      'def max_two(a):',
      '    mx, second = a[0], None',
      '    for i in range(1, len(a)):',
      '        if a[i] > mx:',
      '            second, mx = mx, a[i]',
      '        elif a[i] < mx and (second is None or a[i] > second):',
      '            second = a[i]',
      '    return mx, second',
    ]),
  },
  marks: {
    init: { c: 2, java: 2, py: 2 },
    compare: { c: 4, java: 4, py: 4 },
    newMax: { c: 5, java: 5, py: 5 },
    checkSecond: { c: 6, java: 6, py: 6 },
    newSecond: { c: 7, java: 7, py: 7 },
    done: { c: 10, java: 10, py: 8 },
  },
  run({ arr }) {
    const a = [...arr];
    const r = createRecorder();
    let mx = a[0];
    let second = null;
    const sec = () => (second === null ? 'none' : String(second));
    const colorMap = (limit) => {
      const c = {};
      for (let k = 0; k <= limit; k++) {
        if (a[k] === mx) c[k] = 'sorted';
        else if (second !== null && a[k] === second) c[k] = 'second';
      }
      return c;
    };
    r.push('init', { vars: { max: mx, second }, arr: a, active: [0], colors: { 0: 'sorted' }, note: 'Start with max = a[0] = ' + mx + ' (green) and no second maximum yet.' });
    for (let i = 1; i < a.length; i++) {
      const v = a[i];
      r.push('compare', { vars: { i, 'a[i]': v, max: mx, second }, arr: a, active: [i], colors: colorMap(i - 1), note: 'Is a[' + i + '] = ' + v + ' greater than max (' + mx + ')?' });
      if (v > mx) {
        second = mx;
        mx = v;
        r.push('newMax', { vars: { i, 'a[i]': v, max: mx, second }, arr: a, active: [i], colors: colorMap(i), note: 'Yes: old max ' + second + ' becomes second (cyan), new max is ' + mx + ' (green).' });
      } else {
        r.push('checkSecond', {
          vars: { i, 'a[i]': v, max: mx, second }, arr: a, active: [i], colors: colorMap(i - 1),
          note: 'No. Is ' + v + ' smaller than max (' + mx + ') and bigger than second (' + sec() + ')?',
        });
        if (v < mx && (second === null || v > second)) {
          second = v;
          r.push('newSecond', { vars: { i, 'a[i]': v, max: mx, second }, arr: a, active: [i], colors: colorMap(i), note: 'Yes: second becomes ' + second + ' (cyan).' });
        }
      }
    }
    const maxIdx = a.map((x, k) => (x === mx ? k : -1)).filter((k) => k >= 0);
    r.push('done', {
      vars: { max: mx, second }, arr: a, sorted: maxIdx, colors: colorMap(a.length - 1),
      doneLabel: second === null ? 'max: ' + mx : 'max: ' + mx + ' · 2nd: ' + second,
      note: second === null ? 'Maximum is ' + mx + ' (green). No second maximum.' : 'Maximum is ' + mx + ' (green) and second maximum is ' + second + ' (cyan).',
    });
    return r.steps;
  },
};

/* ---------------------------------------------------------------- Prime Check */
const primeCheck = {
  name: 'Prime Check',
  kind: 'number',
  group: 'Basics',
  def: '29',
  presets: [
    { label: '29', value: '29' },
    { label: '91', value: '91' },
    { label: '97', value: '97' },
    { label: '2', value: '2' },
    { label: '1', value: '1' },
  ],
  hint: 'Try divisors 2, 3, 4, ... while i * i <= n. If any divides n it is composite. The first bar is n itself; the others are the candidate divisors 2 up to the square root of n.',
  code: {
    c: L([
      'int isPrime(int n) {',
      '  if (n < 2) return 0;',
      '  for (int i = 2; i * i <= n; i++) {',
      '    if (n % i == 0) return 0;',
      '  }',
      '  return 1;',
      '}',
    ]),
    java: L([
      'static boolean isPrime(int n) {',
      '  if (n < 2) return false;',
      '  for (int i = 2; i * i <= n; i++) {',
      '    if (n % i == 0) return false;',
      '  }',
      '  return true;',
      '}',
    ]),
    py: L([
      'def is_prime(n):',
      '    if n < 2:',
      '        return False',
      '    i = 2',
      '    while i * i <= n:',
      '        if n % i == 0:',
      '            return False',
      '        i += 1',
      '    return True',
    ]),
  },
  marks: {
    small: { c: 2, java: 2, py: 2 },
    notPrime: { c: 2, java: 2, py: 3 },
    loop: { c: 3, java: 3, py: 5 },
    test: { c: 4, java: 4, py: 6 },
    composite: { c: 4, java: 4, py: 7 },
    prime: { c: 6, java: 6, py: 9 },
  },
  run({ n }) {
    if (n < 0 || n > 399) throw new InputError('Use a number from 0 to 399 so every candidate divisor fits on screen.');
    const s = Math.floor(Math.sqrt(n));
    const arr = [n];
    for (let d = 2; d <= s; d++) arr.push(d);
    const r = createRecorder();
    const tested = {};
    r.push('small', {
      vars: { n }, arr, active: [0],
      note: n < 2 ? n + ' is less than 2, so it is not prime.' : n + ' is at least 2, so test divisors 2..√' + n + '.',
    });
    if (n < 2) {
      r.push('notPrime', { vars: { n }, arr, colors: { 0: 'alert' }, doneLabel: n + ' is not prime', note: 'Return false: ' + n + ' is not prime.' });
      return r.steps;
    }
    let i = 2;
    for (;;) {
      const go = i * i <= n;
      r.push('loop', {
        vars: { n, i, 'i*i': i * i }, arr, active: go ? [i - 1] : [0], colors: { ...tested },
        note: go ? 'i = ' + i + ': i * i = ' + i * i + ' <= ' + n + ', so test this divisor.' : 'i * i = ' + i * i + ' > ' + n + ': no divisor up to the square root exists.',
      });
      if (!go) break;
      const rem = n % i;
      r.push('test', { vars: { n, i, 'n % i': rem }, arr, active: [0, i - 1], colors: { ...tested }, note: n + ' mod ' + i + ' = ' + rem + (rem === 0 ? ', so ' + i + ' divides ' + n + '.' : ', not zero, so ' + i + ' is not a divisor.') });
      if (rem === 0) {
        r.push('composite', {
          vars: { n, i, 'n % i': rem }, arr,
          colors: { ...tested, 0: 'alert', [i - 1]: 'alert' },
          doneLabel: n + ' = ' + i + '×' + (n / i) + ' (composite)',
          note: n + ' = ' + i + ' x ' + n / i + ', so ' + n + ' is NOT prime (red). Return false.',
        });
        return r.steps;
      }
      tested[i - 1] = 'cons';
      i++;
    }
    r.push('prime', { vars: { n, i }, arr, sorted: [0], colors: { ...tested, 0: 'sorted' }, doneLabel: n + ' is prime!', note: 'No divisor found, so ' + n + ' IS prime (green). Return true.' });
    return r.steps;
  },
};

/* ---------------------------------------------------------------- Euclidean GCD */
const gcd = {
  name: 'Euclidean GCD',
  kind: 'numberPair',
  group: 'Basics',
  def: '48, 18',
  hint: 'gcd(a, b) = gcd(b, a mod b). Repeat until b becomes 0; then a is the answer. The two bars show the current values of a and b.',
  code: {
    c: L([
      'int gcd(int a, int b) {',
      '  while (b != 0) {',
      '    int r = a % b;',
      '    a = b;',
      '    b = r;',
      '  }',
      '  return a;',
      '}',
    ]),
    java: L([
      'static int gcd(int a, int b) {',
      '  while (b != 0) {',
      '    int r = a % b;',
      '    a = b;',
      '    b = r;',
      '  }',
      '  return a;',
      '}',
    ]),
    py: L([
      'def gcd(a, b):',
      '    while b != 0:',
      '        r = a % b',
      '        a, b = b, r',
      '    return a',
    ]),
  },
  marks: {
    loop: { c: 2, java: 2, py: 2 },
    mod: { c: 3, java: 3, py: 3 },
    shiftA: { c: 4, java: 4, py: 4 },
    shiftB: { c: 5, java: 5, py: 4 },
    done: { c: 7, java: 7, py: 5 },
  },
  run({ a: A, b: B }) {
    let a = A;
    let b = B;
    const r = createRecorder();
    for (;;) {
      const go = b !== 0;
      r.push('loop', {
        vars: { a, b }, arr: [a, b], active: [0, 1],
        note: go ? 'b = ' + b + ' is not 0, so keep going.' : 'b is 0, so the answer is a = ' + a + '.',
      });
      if (!go) break;
      const rem = a % b;
      r.push('mod', { vars: { a, b, r: rem }, arr: [a, b], active: [0, 1], note: 'r = ' + a + ' mod ' + b + ' = ' + rem + '.' });
      a = b;
      r.push('shiftA', { vars: { a, b, r: rem }, arr: [a, b], active: [0], note: 'a takes the old b: a = ' + a + '.' });
      b = rem;
      r.push('shiftB', { vars: { a, b, r: rem }, arr: [a, b], active: [1], note: 'b takes the remainder: b = ' + b + '.' });
    }
    r.push('done', { vars: { a, b }, arr: [a, b], sorted: [0], colors: { 0: 'sorted', 1: 'other' }, doneLabel: 'gcd = ' + a, note: 'gcd(' + A + ', ' + B + ') = ' + a + '.' });
    return r.steps;
  },
};

/* ---------------------------------------------------------------- Factorial */
const factorial = {
  name: 'Factorial',
  kind: 'number',
  group: 'Basics',
  def: '5',
  presets: [
    { label: '0', value: '0' },
    { label: '5', value: '5' },
    { label: '10', value: '10' },
    { label: '15', value: '15' },
  ],
  hint: 'n! = 1 x 2 x ... x n. Start with f = 1 and multiply in each i from 2 to n. The bars show the factors 1..n.',
  code: {
    c: L([
      'long factorial(int n) {',
      '  long f = 1;',
      '  for (int i = 2; i <= n; i++) {',
      '    f *= i;',
      '  }',
      '  return f;',
      '}',
    ]),
    java: L([
      'static long factorial(int n) {',
      '  long f = 1;',
      '  for (int i = 2; i <= n; i++) {',
      '    f *= i;',
      '  }',
      '  return f;',
      '}',
    ]),
    py: L([
      'def factorial(n):',
      '    f = 1',
      '    for i in range(2, n + 1):',
      '        f *= i',
      '    return f',
    ]),
  },
  marks: {
    init: { c: 2, java: 2, py: 2 },
    loop: { c: 3, java: 3, py: 3 },
    mul: { c: 4, java: 4, py: 4 },
    done: { c: 6, java: 6, py: 5 },
  },
  run({ n }) {
    if (n < 0 || n > 15) throw new InputError('Use a number from 0 to 15 (factorials grow very fast and negative numbers have none).');
    let curArr = [];
    for (let k = 1; k <= Math.max(n, 1); k++) curArr.push(k);
    const r = createRecorder();
    let f = 1;
    r.push('init', { vars: { n, f }, arr: [...curArr], active: [0], note: 'f starts at 1 (this also covers 0! = 1 and 1! = 1).' });
    for (let i = 2; i <= n; i++) {
      r.push('loop', { vars: { n, i, f }, arr: [...curArr], active: [0, 1], note: 'i = ' + i + ': combine f (' + f + ') x ' + i + '.' });
      const before = f;
      f *= i;
      curArr = [f, ...curArr.slice(2)];
      r.push('mul', { vars: { n, i, f }, arr: [...curArr], active: [0], note: 'Combined! f = ' + before + ' x ' + i + ' = ' + f + '.' });
    }
    r.push('done', { vars: { n, f }, arr: [f], sorted: [0], doneLabel: n + '! = ' + f, note: n + '! = ' + f + '.' });
    return r.steps;
  },
};

/* ---------------------------------------------------------------- Fibonacci */
const fibonacci = {
  name: 'Fibonacci',
  kind: 'number',
  group: 'Basics',
  def: '8',
  presets: [
    { label: '1', value: '1' },
    { label: '8', value: '8' },
    { label: '15', value: '15' },
    { label: '20', value: '20' },
  ],
  hint: 'Keep only the last two Fibonacci numbers a and b. Each round computes c = a + b and slides the pair forward. The bars show the sequence built so far.',
  code: {
    c: L([
      'int fib(int n) {',
      '  int a = 0, b = 1;',
      '  for (int i = 2; i <= n; i++) {',
      '    int c = a + b;',
      '    a = b; b = c;',
      '  }',
      '  return n == 0 ? 0 : b;',
      '}',
    ]),
    java: L([
      'static int fib(int n) {',
      '  int a = 0, b = 1;',
      '  for (int i = 2; i <= n; i++) {',
      '    int c = a + b;',
      '    a = b; b = c;',
      '  }',
      '  return n == 0 ? 0 : b;',
      '}',
    ]),
    py: L([
      'def fib(n):',
      '    a, b = 0, 1',
      '    for _ in range(2, n + 1):',
      '        a, b = b, a + b',
      '    return a if n == 0 else b',
    ]),
  },
  marks: {
    init: { c: 2, java: 2, py: 2 },
    loop: { c: 3, java: 3, py: 3 },
    next: { c: 4, java: 4, py: 4 },
    shift: { c: 5, java: 5, py: 4 },
    done: { c: 7, java: 7, py: 5 },
  },
  run({ n }) {
    if (n < 0 || n > 20) throw new InputError('Use a number from 0 to 20 so the whole sequence fits on screen.');
    const r = createRecorder();
    let a = 0;
    let b = 1;
    const seq = n === 0 ? [0] : [0, 1];
    r.push('init', { vars: { n, a, b }, arr: seq, active: [seq.length - 1], note: 'F(0) = 0 and F(1) = 1, so a = 0 and b = 1.' });
    for (let i = 2; i <= n; i++) {
      r.push('loop', { vars: { n, i, a, b }, arr: seq, active: [seq.length - 1], note: 'i = ' + i + ': compute F(' + i + ').' });
      const c = a + b;
      seq.push(c);
      r.push('next', { vars: { n, i, a, b, c }, arr: seq, active: [seq.length - 2, seq.length - 1], note: 'c = ' + a + ' + ' + b + ' = ' + c + '.' });
      a = b;
      b = c;
      r.push('shift', { vars: { n, i, a, b, c }, arr: seq, active: [seq.length - 1], note: 'Slide forward: a = ' + a + ', b = ' + b + '.' });
    }
    const result = n === 0 ? 0 : b;
    r.push('done', { vars: { n, a, b }, arr: seq, sorted: [seq.length - 1], doneLabel: 'F(' + n + ') = ' + result, note: 'F(' + n + ') = ' + result + '.' });
    return r.steps;
  },
};

/* ---------------------------------------------------------------- Prefix Sum */
const prefixSum = {
  name: 'Prefix Sum',
  kind: 'array',
  group: 'Basics',
  def: '3, 1, 4, 1, 5, 9',
  hint: 'Turn the array into running totals in place: a[i] += a[i-1]. Afterwards, the sum of items l..r is a[r] - a[l-1] (or a[r] when l = 0).',
  code: {
    c: L([
      'void prefixSum(int a[], int n) {',
      '  for (int i = 1; i < n; i++) {',
      '    a[i] += a[i - 1];',
      '  }',
      '}',
    ]),
    java: L([
      'static void prefixSum(int[] a) {',
      '  for (int i = 1; i < a.length; i++) {',
      '    a[i] += a[i - 1];',
      '  }',
      '}',
    ]),
    py: L([
      'def prefix_sum(a):',
      '    for i in range(1, len(a)):',
      '        a[i] += a[i - 1]',
      '    return a',
    ]),
  },
  marks: {
    loop: { c: 2, java: 2, py: 2 },
    add: { c: 3, java: 3, py: 3 },
    done: { c: 5, java: 5, py: 4 },
  },
  run({ arr }) {
    const a = [...arr];
    const r = createRecorder();
    for (let i = 1; i < a.length; i++) {
      r.push('loop', {
        vars: { i, 'a[i]': a[i], 'a[i-1]': a[i - 1] }, arr: a, active: [i - 1, i], sorted: all(a).slice(0, i - 1),
        note: 'i = ' + i + ': add the running total a[' + (i - 1) + '] = ' + a[i - 1] + ' into a[' + i + '] = ' + a[i] + '.',
      });
      a[i] += a[i - 1];
      r.push('add', {
        vars: { i, 'a[i]': a[i], 'a[i-1]': a[i - 1] }, arr: a, active: [i], sorted: all(a).slice(0, i),
        note: 'a[' + i + '] is now ' + a[i] + ', the sum of the first ' + (i + 1) + ' numbers.',
      });
    }
    r.push('done', { vars: { n: a.length }, arr: a, sorted: all(a), doneLabel: 'prefix sums!', note: 'Prefix sums: [' + a.join(', ') + '].' });
    return r.steps;
  },
};

export default [reverseArray, palindrome, maxSecond, primeCheck, gcd, factorial, fibonacci, prefixSum];
