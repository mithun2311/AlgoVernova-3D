// Phase 3 (part 1): Selection Sort, Insertion Sort.
import { createRecorder } from '../engine/recorder.js';

const L = (lines) => lines.join('\n');
const pre = (k) => {
  const out = [];
  for (let x = 0; x < k; x++) out.push(x);
  return out;
};

/* ---------------------------------------------------------------- Selection Sort */
const selectionSort = {
  name: 'Selection Sort',
  kind: 'array',
  group: 'Sorting',
  def: '64, 25, 12, 22, 11',
  hint: 'Each pass scans the unsorted part for the smallest value and swaps it into the next position of the sorted prefix. It always does the same number of comparisons, but at most n - 1 swaps.',
  code: {
    c: L([
      'void selectionSort(int a[], int n) {',
      '  for (int i = 0; i < n - 1; i++) {',
      '    int min = i;',
      '    for (int j = i + 1; j < n; j++) {',
      '      if (a[j] < a[min]) min = j;',
      '    }',
      '    if (min != i) { int t = a[i]; a[i] = a[min]; a[min] = t; }',
      '  }',
      '}',
    ]),
    java: L([
      'static void selectionSort(int[] a) {',
      '  for (int i = 0; i < a.length - 1; i++) {',
      '    int min = i;',
      '    for (int j = i + 1; j < a.length; j++) {',
      '      if (a[j] < a[min]) min = j;',
      '    }',
      '    if (min != i) { int t = a[i]; a[i] = a[min]; a[min] = t; }',
      '  }',
      '}',
    ]),
    py: L([
      'def selection_sort(a):',
      '    n = len(a)',
      '    for i in range(n - 1):',
      '        m = i',
      '        for j in range(i + 1, n):',
      '            if a[j] < a[m]:',
      '                m = j',
      '        if m != i:',
      '            a[i], a[m] = a[m], a[i]',
      '    return a',
    ]),
  },
  marks: {
    outer: { c: 2, java: 2, py: 3 },
    setMin: { c: 3, java: 3, py: 4 },
    compare: { c: 5, java: 5, py: 6 },
    newMin: { c: 5, java: 5, py: 7 },
    checkSwap: { c: 7, java: 7, py: 8 },
    swap: { c: 7, java: 7, py: 9 },
    done: { c: 9, java: 9, py: 10 },
  },
  run({ arr }) {
    const a = [...arr];
    const n = a.length;
    const r = createRecorder();
    for (let i = 0; i < n - 1; i++) {
      r.push('outer', { vars: { i }, arr: a, sorted: pre(i), note: 'Pass ' + (i + 1) + ': find the smallest value in positions ' + i + ' to ' + (n - 1) + '.' });
      let min = i;
      r.push('setMin', { vars: { i, min }, arr: a, active: [i], sorted: pre(i), note: 'Assume the smallest is at index ' + i + ' (value ' + a[i] + ').' });
      for (let j = i + 1; j < n; j++) {
        const less = a[j] < a[min];
        r.push('compare', {
          vars: { i, j, min, 'a[j]': a[j], 'a[min]': a[min] }, arr: a, active: [j, min], sorted: pre(i),
          note: 'Is a[' + j + '] = ' + a[j] + ' smaller than a[' + min + '] = ' + a[min] + '? ' + (less ? 'Yes.' : 'No.'),
        });
        if (less) {
          min = j;
          r.push('newMin', { vars: { i, j, min, 'a[j]': a[j], 'a[min]': a[min] }, arr: a, active: [min], sorted: pre(i), note: 'New minimum: index ' + min + ' (value ' + a[min] + ').' });
        }
      }
      const need = min !== i;
      r.push('checkSwap', {
        vars: { i, min }, arr: a, active: need ? [i, min] : [i], sorted: pre(i),
        note: need ? 'min = ' + min + ' differs from i = ' + i + ', so swap.' : 'The smallest value is already at index ' + i + ': no swap needed.',
      });
      if (need) {
        const t = a[i];
        a[i] = a[min];
        a[min] = t;
        r.push('swap', { vars: { i, min }, arr: a, swap: [i, min], sorted: pre(i), note: 'Swapped: ' + a[i] + ' is now at index ' + i + ' and ' + a[min] + ' at index ' + min + '.' });
      }
    }
    r.push('done', { vars: { n }, arr: a, sorted: pre(n), note: 'Sorted array: [' + a.join(', ') + '].' });
    return r.steps;
  },
};

/* ---------------------------------------------------------------- Insertion Sort */
const insertionSort = {
  name: 'Insertion Sort',
  kind: 'array',
  group: 'Sorting',
  def: '12, 11, 13, 5, 6',
  hint: 'Take the next value (the key), shift every larger value on its left one place to the right, then drop the key into the gap. Very fast on nearly sorted input.',
  code: {
    c: L([
      'void insertionSort(int a[], int n) {',
      '  for (int i = 1; i < n; i++) {',
      '    int key = a[i];',
      '    int j = i - 1;',
      '    while (j >= 0 && a[j] > key) {',
      '      a[j + 1] = a[j];',
      '      j--;',
      '    }',
      '    a[j + 1] = key;',
      '  }',
      '}',
    ]),
    java: L([
      'static void insertionSort(int[] a) {',
      '  for (int i = 1; i < a.length; i++) {',
      '    int key = a[i];',
      '    int j = i - 1;',
      '    while (j >= 0 && a[j] > key) {',
      '      a[j + 1] = a[j];',
      '      j--;',
      '    }',
      '    a[j + 1] = key;',
      '  }',
      '}',
    ]),
    py: L([
      'def insertion_sort(a):',
      '    for i in range(1, len(a)):',
      '        key = a[i]',
      '        j = i - 1',
      '        while j >= 0 and a[j] > key:',
      '            a[j + 1] = a[j]',
      '            j -= 1',
      '        a[j + 1] = key',
      '    return a',
    ]),
  },
  marks: {
    outer: { c: 2, java: 2, py: 2 },
    pick: { c: 3, java: 3, py: 3 },
    setJ: { c: 4, java: 4, py: 4 },
    check: { c: 5, java: 5, py: 5 },
    shift: { c: 6, java: 6, py: 6 },
    dec: { c: 7, java: 7, py: 7 },
    insert: { c: 9, java: 9, py: 8 },
    done: { c: 11, java: 11, py: 9 },
  },
  run({ arr }) {
    const a = [...arr];
    const n = a.length;
    const r = createRecorder();
    for (let i = 1; i < n; i++) {
      r.push('outer', { vars: { i }, arr: a, sorted: pre(i), note: 'Insert a[' + i + '] into the sorted part on its left (indices 0 to ' + (i - 1) + ').' });
      const key = a[i];
      r.push('pick', { vars: { i, key }, arr: a, active: [i], sorted: pre(i), note: 'key = ' + key + '. Lift it out and look for its place.' });
      let j = i - 1;
      r.push('setJ', { vars: { i, key, j }, arr: a, active: [i], sorted: pre(i), note: 'Start comparing with the value just left of the key: j = ' + j + '.' });
      for (;;) {
        const go = j >= 0 && a[j] > key;
        r.push('check', {
          vars: { i, key, j, 'a[j]': j >= 0 ? a[j] : null }, arr: a, active: j >= 0 ? [j, j + 1] : [j + 1], sorted: pre(i),
          note: j < 0 ? 'j = -1: we ran off the left end, so the key goes at index 0.' : 'Is a[' + j + '] = ' + a[j] + ' greater than key ' + key + '? ' + (go ? 'Yes, shift it right.' : 'No, the key belongs just after it.'),
        });
        if (!go) break;
        a[j + 1] = a[j];
        r.push('shift', { vars: { i, key, j }, arr: a, swap: [j, j + 1], sorted: pre(i), note: 'Shift a[' + j + '] = ' + a[j] + ' one place right (into index ' + (j + 1) + ').' });
        j--;
        r.push('dec', { vars: { i, key, j }, arr: a, active: j >= 0 ? [j, j + 1] : [j + 1], sorted: pre(i), note: 'Move left: j = ' + j + '.' });
      }
      a[j + 1] = key;
      r.push('insert', { vars: { i, key, j }, arr: a, active: [j + 1], sorted: pre(i + 1), note: 'Drop the key ' + key + ' into index ' + (j + 1) + '. The left part is sorted up to index ' + i + '.' });
    }
    r.push('done', { vars: { n }, arr: a, sorted: pre(n), note: 'Sorted array: [' + a.join(', ') + '].' });
    return r.steps;
  },
};

export default [selectionSort, insertionSort];
