import { listing } from './listing.js';
import { createRecorder } from '../engine/recorder.js';

export default [{
  name: 'Shell Sort',
  kind: 'array',
  group: 'Sorting',
  def: '9, 2, 7, 1, 5, 3, 8, 4',
  hint: 'Use insertion sort on elements spaced by a gap. Halve the gap after each pass until the final gap of one.',
  meta: {
    time: 'O(n²) worst case',
    space: 'O(1)',
    concept: 'Each pass sorts every subsequence of indices with the same remainder modulo the gap. The last pass sorts the entire array.',
  },
  ...listing([
    [null,"void shell_sort(int a[], int n) {","static void shellSort(int[] a) {","def shell_sort(a):"],
    [null,null,"  int n = a.length;","    n = len(a)"],
    ["gap","  for (int gap = n / 2; gap > 0; gap /= 2) {","  for (int gap = n / 2; gap > 0; gap /= 2) {","    gap = n // 2\n    while gap > 0:"],
    [null,"    for (int i = gap; i < n; i++) {","    for (int i = gap; i < n; i++) {","        for i in range(gap, n):"],
    [null,"      int j = i;","      int j = i;","            j = i"],
    ["compare","      while (j >= gap && a[j - gap] > a[j]) {","      while (j >= gap && a[j - gap] > a[j]) {","            while j >= gap and a[j - gap] > a[j]:"],
    ["swap","        int t = a[j]; a[j] = a[j - gap]; a[j - gap] = t;","        int t = a[j]; a[j] = a[j - gap]; a[j - gap] = t;","                a[j], a[j-gap] = a[j-gap], a[j]"],
    [null,"        j -= gap;\n      }\n    }\n  }","        j -= gap;\n      }\n    }\n  }","                j -= gap\n        gap //= 2"],
    ["done","}","}","    return a"],
  ]),
  run({ arr }) {
    const a = [...arr];
    const { push, steps } = createRecorder();
    for (let gap = Math.floor(a.length / 2); gap > 0; gap = Math.floor(gap / 2)) {
      push('gap', { arr: a, vars: { gap }, note: 'Insertion-sort elements that are ' + gap + ' positions apart.' });
      for (let i = gap; i < a.length; i++) {
        for (let j = i; j >= gap; j -= gap) {
          const left = j - gap;
          const state = { arr: a, active: [left, j], vars: { gap, i, j } };
          push('compare', { ...state, note: 'Compare ' + a[left] + ' and ' + a[j] + '.' });
          if (a[left] <= a[j]) break;
          [a[left], a[j]] = [a[j], a[left]];
          push('swap', { ...state, swap: [left, j], note: 'Swap the two values to put them in order.' });
        }
      }
    }
    push('done', { arr: a, sorted: a.map((_, i) => i), note: 'The array is sorted.' });
    return steps;
  },
}];
