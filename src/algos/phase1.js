import { createRecorder } from '../engine/recorder.js';

const C = [
  'void bubbleSort(int a[], int n) {',
  '  for (int i = 0; i < n - 1; i++) {',
  '    int swapped = 0;',
  '    for (int j = 0; j < n - i - 1; j++) {',
  '      if (a[j] > a[j + 1]) {',
  '        int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t;',
  '        swapped = 1;',
  '      }',
  '    }',
  '    if (!swapped) break;',
  '  }',
  '}',
].join('\n');

const JAVA = [
  'static void bubbleSort(int[] a) {',
  '  int n = a.length;',
  '  for (int i = 0; i < n - 1; i++) {',
  '    boolean swapped = false;',
  '    for (int j = 0; j < n - i - 1; j++) {',
  '      if (a[j] > a[j + 1]) {',
  '        int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t;',
  '        swapped = true;',
  '      }',
  '    }',
  '    if (!swapped) break;',
  '  }',
  '}',
].join('\n');

const PY = [
  'def bubble_sort(a):',
  '    n = len(a)',
  '    for i in range(n - 1):',
  '        swapped = False',
  '        for j in range(n - i - 1):',
  '            if a[j] > a[j + 1]:',
  '                a[j], a[j + 1] = a[j + 1], a[j]',
  '                swapped = True',
  '        if not swapped:',
  '            break',
  '    return a',
].join('\n');

export const bubbleSort = {
  name: 'Bubble Sort (early exit)',
  kind: 'array',
  group: 'Sorting',
  def: '5, 1, 4, 2, 8',
  hint: 'Compare neighbours and swap them when out of order. After each pass the largest unsorted value sits at the end. If a whole pass makes no swap, the array is sorted and the loop stops early.',
  code: { c: C, java: JAVA, py: PY },
  marks: {
    outer: { c: 2, java: 3, py: 3 },
    reset: { c: 3, java: 4, py: 4 },
    compare: { c: 5, java: 6, py: 6 },
    swap: { c: 6, java: 7, py: 7 },
    flag: { c: 7, java: 8, py: 8 },
    early: { c: 10, java: 11, py: 10 },
    done: { c: 12, java: 13, py: 11 },
  },
  run({ arr }) {
    const a = [...arr];
    const n = a.length;
    const r = createRecorder();
    const all = a.map((_, k) => k);
    const tail = (i) => {
      const t = [];
      for (let k = n - i; k < n; k++) t.push(k);
      return t;
    };

    for (let i = 0; i < n - 1; i++) {
      r.push('outer', {
        vars: { i, n },
        arr: a,
        sorted: tail(i),
        note: 'Pass ' + (i + 1) + ': bubble the largest unsorted value up to index ' + (n - i - 1) + '.',
      });
      let swapped = false;
      r.push('reset', {
        vars: { i, n, swapped },
        arr: a,
        sorted: tail(i),
        note: 'Clear the swapped flag before this pass.',
      });
      for (let j = 0; j < n - i - 1; j++) {
        const outOfOrder = a[j] > a[j + 1];
        r.push('compare', {
          vars: { i, j, swapped, 'a[j]': a[j], 'a[j+1]': a[j + 1] },
          arr: a,
          active: [j, j + 1],
          sorted: tail(i),
          note:
            'Compare a[' + j + '] = ' + a[j] + ' with a[' + (j + 1) + '] = ' + a[j + 1] + ': ' +
            (outOfOrder ? 'out of order, so swap them.' : 'already in order, no swap.'),
        });
        if (outOfOrder) {
          const t = a[j];
          a[j] = a[j + 1];
          a[j + 1] = t;
          r.push('swap', {
            vars: { i, j, swapped, 'a[j]': a[j], 'a[j+1]': a[j + 1] },
            arr: a,
            swap: [j, j + 1],
            sorted: tail(i),
            note: 'Swapped: a[' + j + '] is now ' + a[j] + ' and a[' + (j + 1) + '] is now ' + a[j + 1] + '.',
          });
          swapped = true;
          r.push('flag', {
            vars: { i, j, swapped, 'a[j]': a[j], 'a[j+1]': a[j + 1] },
            arr: a,
            active: [j, j + 1],
            sorted: tail(i),
            note: 'Remember that this pass made a swap.',
          });
        }
      }
      if (!swapped) {
        r.push('early', {
          vars: { i, n, swapped },
          arr: a,
          sorted: all,
          note: 'No swaps in pass ' + (i + 1) + ': the array is already sorted, so stop early.',
        });
        break;
      }
    }
    r.push('done', {
      vars: { n },
      arr: a,
      sorted: all,
      note: 'Sorted array: [' + a.join(', ') + '].',
    });
    return r.steps;
  },
};

export default [bubbleSort];
