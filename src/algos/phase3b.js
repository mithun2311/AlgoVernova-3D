// Phase 3 (part 2): Merge Sort and Quick Sort, both with a recursion call-stack view.
import { createRecorder } from '../engine/recorder.js';

const L = (lines) => lines.join('\n');
const all = (a) => a.map((_, k) => k);
// lo..hi with the two ends first, so the spider's web spans the range
const rng = (lo, hi) => {
  if (lo === hi) return [lo];
  const out = [lo, hi];
  for (let x = lo + 1; x < hi; x++) out.push(x);
  return out;
};

/* ---------------------------------------------------------------- Merge Sort */
const mergeSort = {
  name: 'Merge Sort',
  kind: 'array',
  group: 'Divide and conquer',
  def: '38, 27, 43, 3, 9, 82, 10',
  hint: 'Split the range in half, sort each half recursively, then merge the two sorted halves through a temporary list. Watch the call stack grow on the way down and shrink on the way up.',
  code: {
    c: L([
      'void merge(int a[], int lo, int mid, int hi) {',
      '  int tmp[hi - lo + 1], i = lo, j = mid + 1, k = 0;',
      '  while (i <= mid && j <= hi)',
      '    tmp[k++] = (a[i] <= a[j]) ? a[i++] : a[j++];',
      '  while (i <= mid) tmp[k++] = a[i++];',
      '  while (j <= hi) tmp[k++] = a[j++];',
      '  for (k = 0; k < hi - lo + 1; k++) a[lo + k] = tmp[k];',
      '}',
      'void mergeSort(int a[], int lo, int hi) {',
      '  if (lo >= hi) return;',
      '  int mid = (lo + hi) / 2;',
      '  mergeSort(a, lo, mid);',
      '  mergeSort(a, mid + 1, hi);',
      '  merge(a, lo, mid, hi);',
      '}',
    ]),
    java: L([
      'static void merge(int[] a, int lo, int mid, int hi) {',
      '  int[] tmp = new int[hi - lo + 1]; int i = lo, j = mid + 1, k = 0;',
      '  while (i <= mid && j <= hi)',
      '    tmp[k++] = (a[i] <= a[j]) ? a[i++] : a[j++];',
      '  while (i <= mid) tmp[k++] = a[i++];',
      '  while (j <= hi) tmp[k++] = a[j++];',
      '  for (k = 0; k < tmp.length; k++) a[lo + k] = tmp[k];',
      '}',
      'static void mergeSort(int[] a, int lo, int hi) {',
      '  if (lo >= hi) return;',
      '  int mid = (lo + hi) / 2;',
      '  mergeSort(a, lo, mid);',
      '  mergeSort(a, mid + 1, hi);',
      '  merge(a, lo, mid, hi);',
      '}',
    ]),
    py: L([
      'def merge(a, lo, mid, hi):',
      '    tmp, i, j = [], lo, mid + 1',
      '    while i <= mid and j <= hi:',
      '        if a[i] <= a[j]:',
      '            tmp.append(a[i]); i += 1',
      '        else:',
      '            tmp.append(a[j]); j += 1',
      '    tmp.extend(a[i:mid + 1])',
      '    tmp.extend(a[j:hi + 1])',
      '    a[lo:hi + 1] = tmp',
      '',
      'def merge_sort(a, lo, hi):',
      '    if lo >= hi:',
      '        return',
      '    mid = (lo + hi) // 2',
      '    merge_sort(a, lo, mid)',
      '    merge_sort(a, mid + 1, hi)',
      '    merge(a, lo, mid, hi)',
    ]),
  },
  marks: {
    base: { c: 10, java: 10, py: 13 },
    mid: { c: 11, java: 11, py: 15 },
    goLeft: { c: 12, java: 12, py: 16 },
    goRight: { c: 13, java: 13, py: 17 },
    mergeCall: { c: 14, java: 14, py: 18 },
    mergeInit: { c: 2, java: 2, py: 2 },
    compare: { c: 4, java: 4, py: 4 },
    takeLeft: { c: 4, java: 4, py: 5 },
    takeRight: { c: 4, java: 4, py: 7 },
    drainLeft: { c: 5, java: 5, py: 8 },
    drainRight: { c: 6, java: 6, py: 9 },
    copy: { c: 7, java: 7, py: 10 },
    done: { c: 15, java: 15, py: 18 },
  },
  run({ arr }) {
    const a = [...arr];
    const n = a.length;
    const r = createRecorder();
    const stack = [];
    const S = (extra) => ({ arr: a, stack: [...stack], ...extra });

    function merge(lo, mid, hi) {
      stack.push('merge(' + lo + ', ' + mid + ', ' + hi + ')');
      const left = a.slice(lo, mid + 1);
      const right = a.slice(mid + 1, hi + 1);
      const tmp = [];
      let i = lo;
      let j = mid + 1;
      r.push('mergeInit', S({
        vars: { lo, mid, hi, i, j, left, right, tmp: [...tmp] }, active: rng(lo, hi),
        note: 'Merge the sorted halves [' + left.join(', ') + '] and [' + right.join(', ') + '] into a temporary list.',
      }));
      while (i <= mid && j <= hi) {
        const takeL = a[i] <= a[j];
        r.push('compare', {
          ...S({ vars: { lo, mid, hi, i, j, 'a[i]': a[i], 'a[j]': a[j], tmp: [...tmp] }, active: [i, j] }),
          note: 'Is a[' + i + '] = ' + a[i] + ' <= a[' + j + '] = ' + a[j] + '? ' + (takeL ? 'Yes: take the left value.' : 'No: take the right value.'),
        });
        if (takeL) {
          tmp.push(a[i]);
          i++;
          r.push('takeLeft', S({ vars: { lo, mid, hi, i, j, tmp: [...tmp] }, active: [i - 1], note: 'Copy ' + a[i - 1] + ' into tmp and advance i to ' + i + '.' }));
        } else {
          tmp.push(a[j]);
          j++;
          r.push('takeRight', S({ vars: { lo, mid, hi, i, j, tmp: [...tmp] }, active: [j - 1], note: 'Copy ' + a[j - 1] + ' into tmp and advance j to ' + j + '.' }));
        }
      }
      while (i <= mid) {
        tmp.push(a[i]);
        i++;
        r.push('drainLeft', S({ vars: { lo, mid, hi, i, j, tmp: [...tmp] }, active: [i - 1], note: 'Right half is used up: copy leftover ' + a[i - 1] + ' from the left half.' }));
      }
      while (j <= hi) {
        tmp.push(a[j]);
        j++;
        r.push('drainRight', S({ vars: { lo, mid, hi, i, j, tmp: [...tmp] }, active: [j - 1], note: 'Left half is used up: copy leftover ' + a[j - 1] + ' from the right half.' }));
      }
      for (let k = 0; k < tmp.length; k++) a[lo + k] = tmp[k];
      r.push('copy', S({ vars: { lo, mid, hi, tmp: [...tmp] }, active: rng(lo, hi), note: 'Copy the merged list back: a[' + lo + '..' + hi + '] = [' + tmp.join(', ') + '].' }));
      stack.pop();
    }

    function ms(lo, hi) {
      stack.push('mergeSort(' + lo + ', ' + hi + ')');
      const base = lo >= hi;
      r.push('base', S({
        vars: { lo, hi }, active: lo === hi ? [lo] : [],
        note: base ? 'lo = ' + lo + ' >= hi = ' + hi + ': a single value is already sorted, so return.' : 'lo = ' + lo + ' < hi = ' + hi + ': split this range in half.',
      }));
      if (base) {
        stack.pop();
        return;
      }
      const mid = Math.floor((lo + hi) / 2);
      r.push('mid', S({ vars: { lo, hi, mid }, active: rng(lo, hi), note: 'mid = (' + lo + ' + ' + hi + ') / 2 = ' + mid + '.' }));
      r.push('goLeft', S({ vars: { lo, hi, mid }, active: rng(lo, mid), note: 'Recursively sort the left half, indices ' + lo + ' to ' + mid + '.' }));
      ms(lo, mid);
      r.push('goRight', S({ vars: { lo, hi, mid }, active: rng(mid + 1, hi), note: 'Left half done. Now recursively sort the right half, indices ' + (mid + 1) + ' to ' + hi + '.' }));
      ms(mid + 1, hi);
      r.push('mergeCall', S({ vars: { lo, hi, mid }, active: rng(lo, hi), note: 'Both halves are sorted. Merge them.' }));
      merge(lo, mid, hi);
      stack.pop();
    }

    ms(0, n - 1);
    r.push('done', { arr: a, stack: [], vars: { n }, sorted: all(a), note: 'Sorted array: [' + a.join(', ') + '].' });
    return r.steps;
  },
};

/* ---------------------------------------------------------------- Quick Sort */
const quickSort = {
  name: 'Quick Sort',
  kind: 'array',
  group: 'Divide and conquer',
  def: '10, 7, 8, 9, 1, 5',
  hint: 'Pick the last value as pivot and partition: values smaller than the pivot go to the left zone, then the pivot drops between the zones in its final place. Recurse on both sides. A sorted input is the worst case: try the "Already sorted" preset and watch the stack get deep.',
  code: {
    c: L([
      'int partition(int a[], int lo, int hi) {',
      '  int pivot = a[hi], i = lo - 1;',
      '  for (int j = lo; j < hi; j++) {',
      '    if (a[j] < pivot) {',
      '      i++;',
      '      int t = a[i]; a[i] = a[j]; a[j] = t;',
      '    }',
      '  }',
      '  int t = a[i + 1]; a[i + 1] = a[hi]; a[hi] = t;',
      '  return i + 1;',
      '}',
      'void quickSort(int a[], int lo, int hi) {',
      '  if (lo >= hi) return;',
      '  int p = partition(a, lo, hi);',
      '  quickSort(a, lo, p - 1);',
      '  quickSort(a, p + 1, hi);',
      '}',
    ]),
    java: L([
      'static int partition(int[] a, int lo, int hi) {',
      '  int pivot = a[hi], i = lo - 1;',
      '  for (int j = lo; j < hi; j++) {',
      '    if (a[j] < pivot) {',
      '      i++;',
      '      int t = a[i]; a[i] = a[j]; a[j] = t;',
      '    }',
      '  }',
      '  int t = a[i + 1]; a[i + 1] = a[hi]; a[hi] = t;',
      '  return i + 1;',
      '}',
      'static void quickSort(int[] a, int lo, int hi) {',
      '  if (lo >= hi) return;',
      '  int p = partition(a, lo, hi);',
      '  quickSort(a, lo, p - 1);',
      '  quickSort(a, p + 1, hi);',
      '}',
    ]),
    py: L([
      'def partition(a, lo, hi):',
      '    pivot, i = a[hi], lo - 1',
      '    for j in range(lo, hi):',
      '        if a[j] < pivot:',
      '            i += 1',
      '            a[i], a[j] = a[j], a[i]',
      '    a[i + 1], a[hi] = a[hi], a[i + 1]',
      '    return i + 1',
      '',
      'def quick_sort(a, lo, hi):',
      '    if lo >= hi:',
      '        return',
      '    p = partition(a, lo, hi)',
      '    quick_sort(a, lo, p - 1)',
      '    quick_sort(a, p + 1, hi)',
    ]),
  },
  marks: {
    base: { c: 13, java: 13, py: 11 },
    partCall: { c: 14, java: 14, py: 13 },
    pivot: { c: 2, java: 2, py: 2 },
    compare: { c: 4, java: 4, py: 4 },
    grow: { c: 5, java: 5, py: 5 },
    swapSmall: { c: 6, java: 6, py: 6 },
    place: { c: 9, java: 9, py: 7 },
    partDone: { c: 10, java: 10, py: 8 },
    goLeft: { c: 15, java: 15, py: 14 },
    goRight: { c: 16, java: 16, py: 15 },
    done: { c: 17, java: 17, py: 15 },
  },
  run({ arr }) {
    const a = [...arr];
    const n = a.length;
    const r = createRecorder();
    const stack = [];
    const fin = []; // indices that are in their final sorted place
    const S = (extra) => ({ arr: a, stack: [...stack], sorted: [...fin], ...extra });

    function partition(lo, hi) {
      stack.push('partition(' + lo + ', ' + hi + ')');
      const pivot = a[hi];
      let i = lo - 1;
      r.push('pivot', S({ vars: { lo, hi, pivot, i }, active: [hi], note: 'Choose the last value, ' + pivot + ', as the pivot. i = ' + i + ' marks the end of the "smaller" zone.' }));
      for (let j = lo; j < hi; j++) {
        const small = a[j] < pivot;
        r.push('compare', S({
          vars: { lo, hi, pivot, i, j, 'a[j]': a[j] }, active: [j, hi],
          note: 'Is a[' + j + '] = ' + a[j] + ' < pivot ' + pivot + '? ' + (small ? 'Yes: it joins the smaller zone.' : 'No: it stays in the bigger zone.'),
        }));
        if (small) {
          i++;
          r.push('grow', S({ vars: { lo, hi, pivot, i, j, 'a[j]': a[j] }, active: [i], note: 'The smaller zone grows: i = ' + i + '.' }));
          const t = a[i];
          a[i] = a[j];
          a[j] = t;
          r.push('swapSmall', S({
            vars: { lo, hi, pivot, i, j }, swap: i === j ? [i] : [i, j],
            note: i === j ? 'a[' + i + '] is already in the right slot, nothing moves.' : 'Swap a[' + i + '] and a[' + j + ']: ' + a[i] + ' moves into the smaller zone.',
          }));
        }
      }
      const t = a[i + 1];
      a[i + 1] = a[hi];
      a[hi] = t;
      fin.push(i + 1);
      r.push('place', S({
        vars: { lo, hi, pivot, i }, swap: i + 1 === hi ? [hi] : [i + 1, hi],
        note: 'Put the pivot ' + pivot + ' between the zones, at index ' + (i + 1) + '. It will never move again.',
      }));
      r.push('partDone', S({ vars: { lo, hi, p: i + 1 }, active: [i + 1], note: 'partition returns p = ' + (i + 1) + '.' }));
      stack.pop();
      return i + 1;
    }

    function qs(lo, hi) {
      stack.push('quickSort(' + lo + ', ' + hi + ')');
      const base = lo >= hi;
      if (base && lo === hi && !fin.includes(lo)) fin.push(lo);
      r.push('base', S({
        vars: { lo, hi }, active: [],
        note: base ? (lo > hi ? 'lo = ' + lo + ' > hi = ' + hi + ': an empty range, return.' : 'lo = hi = ' + lo + ': a single value is already in place, return.') : 'lo = ' + lo + ' < hi = ' + hi + ': this range needs partitioning.',
      }));
      if (base) {
        stack.pop();
        return;
      }
      r.push('partCall', S({ vars: { lo, hi }, active: rng(lo, hi), note: 'Partition indices ' + lo + ' to ' + hi + ' around the last value.' }));
      const p = partition(lo, hi);
      r.push('goLeft', S({ vars: { lo, hi, p }, active: p - 1 >= lo ? rng(lo, p - 1) : [], note: 'Sort the part left of the pivot: indices ' + lo + ' to ' + (p - 1) + '.' }));
      qs(lo, p - 1);
      r.push('goRight', S({ vars: { lo, hi, p }, active: p + 1 <= hi ? rng(p + 1, hi) : [], note: 'Now sort the part right of the pivot: indices ' + (p + 1) + ' to ' + hi + '.' }));
      qs(p + 1, hi);
      stack.pop();
    }

    qs(0, n - 1);
    r.push('done', { arr: a, stack: [], vars: { n }, sorted: all(a), note: 'Sorted array: [' + a.join(', ') + '].' });
    return r.steps;
  },
};

export default [mergeSort, quickSort];
