// Phase 2 (part 2): Stack, Queue, Sliding Window, Linear Search, Binary Search, Two Pointers.
import { createRecorder } from '../engine/recorder.js';
import '../engine/kinds2.js';

const L = (lines) => lines.join('\n');
const CAP = 8;
const uniq = (list) => [...new Set(list)];

/* ---------------------------------------------------------------- Stack */
const stack = {
  name: 'Stack (push / pop / peek)',
  kind: 'stackOps',
  group: 'Data structures',
  def: 'push 5, push 3, pop, push 8, peek',
  hint: 'Last in, first out. An array of 8 slots plus an index "top". Push moves top up and stores; pop reads the top and moves it down. Unused slots are shown as 0.',
  code: {
    c: L([
      '#define CAP 8',
      'int stack[CAP]; int top = -1;',
      'void push(int x) {',
      '  if (top == CAP - 1) { printf("overflow"); return; }',
      '  stack[++top] = x;',
      '}',
      'int pop() {',
      '  if (top == -1) { printf("underflow"); return -1; }',
      '  return stack[top--];',
      '}',
      'int peek() {',
      '  if (top == -1) return -1;',
      '  return stack[top];',
      '}',
    ]),
    java: L([
      'static final int CAP = 8;',
      'static int[] stack = new int[CAP]; static int top = -1;',
      'static void push(int x) {',
      '  if (top == CAP - 1) { System.out.println("overflow"); return; }',
      '  stack[++top] = x;',
      '}',
      'static int pop() {',
      '  if (top == -1) { System.out.println("underflow"); return -1; }',
      '  return stack[top--];',
      '}',
      'static int peek() {',
      '  if (top == -1) return -1;',
      '  return stack[top];',
      '}',
    ]),
    py: L([
      'CAP = 8',
      'stack = []',
      'def push(x):',
      '    if len(stack) == CAP:',
      '        print("overflow"); return',
      '    stack.append(x)',
      'def pop():',
      '    if not stack:',
      '        print("underflow"); return None',
      '    return stack.pop()',
      'def peek():',
      '    if not stack:',
      '        return None',
      '    return stack[-1]',
    ]),
  },
  marks: {
    start: { c: 2, java: 2, py: 2 },
    pushFull: { c: 4, java: 4, py: 4 },
    push: { c: 5, java: 5, py: 6 },
    popEmpty: { c: 8, java: 8, py: 8 },
    pop: { c: 9, java: 9, py: 10 },
    peekEmpty: { c: 12, java: 12, py: 12 },
    peek: { c: 13, java: 13, py: 14 },
  },
  run({ ops }) {
    const slots = new Array(CAP).fill(0);
    let top = -1;
    const r = createRecorder();
    const v = (extra) => ({ top, size: top + 1, ...extra });
    const act = () => (top >= 0 ? [top] : []);
    r.push('start', { vars: v({}), arr: slots, note: 'Empty stack: top = -1. All 8 slots are unused (shown as 0).' });
    ops.forEach(({ op, val }, k) => {
      const tag = 'Op ' + (k + 1) + ' (' + op + (val !== undefined ? ' ' + val : '') + '): ';
      if (op === 'push') {
        const full = top === CAP - 1;
        r.push('pushFull', { vars: v({ x: val }), arr: slots, active: act(), note: tag + 'is the stack full (top == ' + (CAP - 1) + ')? ' + (full ? 'Yes: overflow, the push is rejected.' : 'No.') });
        if (!full) {
          top++;
          slots[top] = val;
          r.push('push', { vars: v({ x: val }), arr: slots, active: [top], note: 'top moves to ' + top + ' and ' + val + ' is stored there.' });
        }
      } else if (op === 'pop') {
        const empty = top === -1;
        r.push('popEmpty', { vars: v({}), arr: slots, active: act(), note: tag + 'is the stack empty (top == -1)? ' + (empty ? 'Yes: underflow, nothing to pop.' : 'No.') });
        if (!empty) {
          const popped = slots[top];
          slots[top] = 0;
          top--;
          r.push('pop', { vars: v({ popped }), arr: slots, active: act(), note: 'Removed ' + popped + ' from the top. top is now ' + top + '.' });
        }
      } else {
        const empty = top === -1;
        r.push('peekEmpty', { vars: v({}), arr: slots, active: act(), note: tag + 'is the stack empty? ' + (empty ? 'Yes: nothing to peek at.' : 'No.') });
        if (!empty) {
          r.push('peek', { vars: v({ top_value: slots[top] }), arr: slots, active: [top], note: 'The top item is ' + slots[top] + '. Nothing is removed.' });
        }
      }
    });
    return r.steps;
  },
};

/* ---------------------------------------------------------------- Queue */
const queue = {
  name: 'Queue (enqueue / dequeue / peek)',
  kind: 'queueOps',
  group: 'Data structures',
  def: 'enqueue 4, enqueue 7, dequeue, enqueue 1, peek, dequeue',
  hint: 'First in, first out. A plain 8-slot array with two indices: rear grows on enqueue, front grows on dequeue. Slots left of front are already served (shown as 0), so this simple queue can fill up even when it looks empty.',
  code: {
    c: L([
      '#define CAP 8',
      'int q[CAP]; int front = 0, rear = -1;',
      'void enqueue(int x) {',
      '  if (rear == CAP - 1) { printf("full"); return; }',
      '  q[++rear] = x;',
      '}',
      'int dequeue() {',
      '  if (front > rear) { printf("empty"); return -1; }',
      '  return q[front++];',
      '}',
      'int peek() {',
      '  if (front > rear) return -1;',
      '  return q[front];',
      '}',
    ]),
    java: L([
      'static final int CAP = 8;',
      'static int[] q = new int[CAP]; static int front = 0, rear = -1;',
      'static void enqueue(int x) {',
      '  if (rear == CAP - 1) { System.out.println("full"); return; }',
      '  q[++rear] = x;',
      '}',
      'static int dequeue() {',
      '  if (front > rear) { System.out.println("empty"); return -1; }',
      '  return q[front++];',
      '}',
      'static int peek() {',
      '  if (front > rear) return -1;',
      '  return q[front];',
      '}',
    ]),
    py: L([
      'CAP = 8',
      'q = [0] * CAP; front, rear = 0, -1',
      'def enqueue(x):',
      '    global rear',
      '    if rear == CAP - 1:',
      '        print("full"); return',
      '    rear += 1; q[rear] = x',
      'def dequeue():',
      '    global front',
      '    if front > rear:',
      '        print("empty"); return None',
      '    front += 1; return q[front - 1]',
      'def peek():',
      '    if front > rear:',
      '        return None',
      '    return q[front]',
    ]),
  },
  marks: {
    start: { c: 2, java: 2, py: 2 },
    enqFull: { c: 4, java: 4, py: 5 },
    enq: { c: 5, java: 5, py: 7 },
    deqEmpty: { c: 8, java: 8, py: 10 },
    deq: { c: 9, java: 9, py: 12 },
    peekEmpty: { c: 12, java: 12, py: 14 },
    peek: { c: 13, java: 13, py: 16 },
  },
  run({ ops }) {
    const slots = new Array(CAP).fill(0);
    let front = 0;
    let rear = -1;
    const r = createRecorder();
    const v = (extra) => ({ front, rear, size: rear - front + 1, ...extra });
    const act = () => (front <= rear ? [front, rear] : []);
    r.push('start', { vars: v({}), arr: slots, note: 'Empty queue: front = 0, rear = -1. All 8 slots are unused (shown as 0).' });
    ops.forEach(({ op, val }, k) => {
      const tag = 'Op ' + (k + 1) + ' (' + op + (val !== undefined ? ' ' + val : '') + '): ';
      if (op === 'enqueue') {
        const full = rear === CAP - 1;
        r.push('enqFull', { vars: v({ x: val }), arr: slots, active: act(), note: tag + 'is rear at the last slot (rear == ' + (CAP - 1) + ')? ' + (full ? 'Yes: the queue is full, the item is rejected.' : 'No.') });
        if (!full) {
          rear++;
          slots[rear] = val;
          r.push('enq', { vars: v({ x: val }), arr: slots, active: [rear], note: 'rear moves to ' + rear + ' and ' + val + ' is stored there.' });
        }
      } else if (op === 'dequeue') {
        const empty = front > rear;
        r.push('deqEmpty', { vars: v({}), arr: slots, active: act(), note: tag + 'is front past rear? ' + (empty ? 'Yes: the queue is empty, nothing to remove.' : 'No.') });
        if (!empty) {
          const out = slots[front];
          slots[front] = 0;
          front++;
          r.push('deq', { vars: v({ removed: out }), arr: slots, active: front <= rear ? [front] : [], note: 'Removed ' + out + ' from the front. front is now ' + front + '.' });
        }
      } else {
        const empty = front > rear;
        r.push('peekEmpty', { vars: v({}), arr: slots, active: act(), note: tag + 'is the queue empty? ' + (empty ? 'Yes: nothing to peek at.' : 'No.') });
        if (!empty) {
          r.push('peek', { vars: v({ front_value: slots[front] }), arr: slots, active: [front], note: 'The front item is ' + slots[front] + '. Nothing is removed.' });
        }
      }
    });
    return r.steps;
  },
};

/* ---------------------------------------------------------------- Sliding Window */
const slidingWindow = {
  name: 'Sliding Window (max sum of k)',
  kind: 'arrayK',
  group: 'Arrays and searching',
  def: '2, 1, 5, 1, 3, 2 | 3',
  hint: 'Sum the first k numbers once, then slide: add the number entering on the right and subtract the one leaving on the left. Each slide costs O(1).',
  code: {
    c: L([
      'int maxWindowSum(int a[], int n, int k) {',
      '  int sum = 0;',
      '  for (int i = 0; i < k; i++) sum += a[i];',
      '  int best = sum;',
      '  for (int i = k; i < n; i++) {',
      '    sum += a[i] - a[i - k];',
      '    if (sum > best) best = sum;',
      '  }',
      '  return best;',
      '}',
    ]),
    java: L([
      'static int maxWindowSum(int[] a, int k) {',
      '  int sum = 0;',
      '  for (int i = 0; i < k; i++) sum += a[i];',
      '  int best = sum;',
      '  for (int i = k; i < a.length; i++) {',
      '    sum += a[i] - a[i - k];',
      '    if (sum > best) best = sum;',
      '  }',
      '  return best;',
      '}',
    ]),
    py: L([
      'def max_window_sum(a, k):',
      '    s = sum(a[:k])',
      '    best = s',
      '    for i in range(k, len(a)):',
      '        s += a[i] - a[i - k]',
      '        if s > best:',
      '            best = s',
      '    return best',
    ]),
  },
  marks: {
    first: { c: 3, java: 3, py: 2 },
    best: { c: 4, java: 4, py: 3 },
    slide: { c: 6, java: 6, py: 5 },
    compare: { c: 7, java: 7, py: 6 },
    update: { c: 7, java: 7, py: 7 },
    done: { c: 9, java: 9, py: 8 },
  },
  run({ arr, k }) {
    const a = [...arr];
    const n = a.length;
    const r = createRecorder();
    // window indices with the two ends first, so the spider's web spans the window
    const win = (l, rr) => {
      const w = l === rr ? [l] : [l, rr];
      for (let x = l + 1; x < rr; x++) w.push(x);
      return w;
    };
    let sum = 0;
    for (let i = 0; i < k; i++) sum += a[i];
    r.push('first', { vars: { k, sum }, arr: a, active: win(0, k - 1), note: 'Sum the first ' + k + ' numbers once: ' + sum + '.' });
    let best = sum;
    let bestL = 0;
    r.push('best', { vars: { k, sum, best }, arr: a, active: win(0, k - 1), note: 'The best window so far is the first one: best = ' + best + '.' });
    for (let i = k; i < n; i++) {
      const inn = a[i];
      const out = a[i - k];
      sum += inn - out;
      r.push('slide', {
        vars: { i, 'a[i]': inn, 'a[i-k]': out, sum, best }, arr: a, active: win(i - k + 1, i),
        note: 'Slide right: add a[' + i + '] = ' + inn + ', remove a[' + (i - k) + '] = ' + out + '. sum = ' + sum + '.',
      });
      const better = sum > best;
      r.push('compare', { vars: { i, sum, best }, arr: a, active: win(i - k + 1, i), note: 'Is ' + sum + ' > best (' + best + ')? ' + (better ? 'Yes.' : 'No.') });
      if (better) {
        best = sum;
        bestL = i - k + 1;
        r.push('update', { vars: { i, sum, best }, arr: a, active: win(i - k + 1, i), note: 'New best window: best = ' + best + '.' });
      }
    }
    const bestIdx = [];
    for (let x = bestL; x < bestL + k; x++) bestIdx.push(x);
    r.push('done', { vars: { k, best }, arr: a, sorted: bestIdx, note: 'Maximum sum of ' + k + ' consecutive numbers is ' + best + ' (indices ' + bestL + ' to ' + (bestL + k - 1) + ').' });
    return r.steps;
  },
};

/* ---------------------------------------------------------------- Linear Search */
const linearSearch = {
  name: 'Linear Search',
  kind: 'arrayTarget',
  group: 'Arrays and searching',
  def: '7, 3, 9, 4, 1 | 4',
  hint: 'Check the items one by one from the left. Works on any array; in the worst case every item is checked.',
  code: {
    c: L([
      'int linearSearch(int a[], int n, int target) {',
      '  for (int i = 0; i < n; i++) {',
      '    if (a[i] == target) return i;',
      '  }',
      '  return -1;',
      '}',
    ]),
    java: L([
      'static int linearSearch(int[] a, int target) {',
      '  for (int i = 0; i < a.length; i++) {',
      '    if (a[i] == target) return i;',
      '  }',
      '  return -1;',
      '}',
    ]),
    py: L([
      'def linear_search(a, target):',
      '    for i in range(len(a)):',
      '        if a[i] == target:',
      '            return i',
      '    return -1',
    ]),
  },
  marks: {
    compare: { c: 3, java: 3, py: 3 },
    found: { c: 3, java: 3, py: 4 },
    notFound: { c: 5, java: 5, py: 5 },
  },
  run({ arr, target }) {
    const a = [...arr];
    const r = createRecorder();
    for (let i = 0; i < a.length; i++) {
      const eq = a[i] === target;
      r.push('compare', { vars: { i, 'a[i]': a[i], target }, arr: a, active: [i], note: 'Is a[' + i + '] = ' + a[i] + ' equal to ' + target + '? ' + (eq ? 'Yes.' : 'No, move on.') });
      if (eq) {
        r.push('found', { vars: { i, target }, arr: a, sorted: [i], note: 'Found ' + target + ' at index ' + i + '. Return ' + i + '.' });
        return r.steps;
      }
    }
    r.push('notFound', { vars: { target }, arr: a, note: 'Checked every item: ' + target + ' is not in the array. Return -1.' });
    return r.steps;
  },
};

/* ---------------------------------------------------------------- Binary Search */
const binarySearch = {
  name: 'Binary Search',
  kind: 'sortedArrayTarget',
  group: 'Arrays and searching',
  def: '2, 5, 8, 12, 16, 23, 38, 56 | 23',
  hint: 'On a SORTED array, look at the middle item and throw away the half that cannot contain the target. The web between lo and hi shows the part still in play.',
  code: {
    c: L([
      'int binarySearch(int a[], int n, int target) {',
      '  int lo = 0, hi = n - 1;',
      '  while (lo <= hi) {',
      '    int mid = lo + (hi - lo) / 2;',
      '    if (a[mid] == target) return mid;',
      '    if (a[mid] < target) lo = mid + 1;',
      '    else hi = mid - 1;',
      '  }',
      '  return -1;',
      '}',
    ]),
    java: L([
      'static int binarySearch(int[] a, int target) {',
      '  int lo = 0, hi = a.length - 1;',
      '  while (lo <= hi) {',
      '    int mid = lo + (hi - lo) / 2;',
      '    if (a[mid] == target) return mid;',
      '    if (a[mid] < target) lo = mid + 1;',
      '    else hi = mid - 1;',
      '  }',
      '  return -1;',
      '}',
    ]),
    py: L([
      'def binary_search(a, target):',
      '    lo, hi = 0, len(a) - 1',
      '    while lo <= hi:',
      '        mid = (lo + hi) // 2',
      '        if a[mid] == target:',
      '            return mid',
      '        if a[mid] < target:',
      '            lo = mid + 1',
      '        else:',
      '            hi = mid - 1',
      '    return -1',
    ]),
  },
  marks: {
    init: { c: 2, java: 2, py: 2 },
    mid: { c: 4, java: 4, py: 4 },
    compare: { c: 5, java: 5, py: 5 },
    found: { c: 5, java: 5, py: 6 },
    goRight: { c: 6, java: 6, py: 8 },
    goLeft: { c: 7, java: 7, py: 10 },
    notFound: { c: 9, java: 9, py: 11 },
  },
  run({ arr, target }) {
    const a = [...arr];
    let lo = 0;
    let hi = a.length - 1;
    const r = createRecorder();
    r.push('init', { vars: { lo, hi, target }, arr: a, active: uniq([lo, hi]), note: 'The whole array is in play: lo = ' + lo + ', hi = ' + hi + '.' });
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      r.push('mid', { vars: { lo, hi, mid, target }, arr: a, active: uniq([lo, hi, mid]), note: 'mid = (' + lo + ' + ' + hi + ') / 2 = ' + mid + '.' });
      const val = a[mid];
      r.push('compare', {
        vars: { lo, hi, mid, 'a[mid]': val, target }, arr: a, active: uniq([lo, hi, mid]),
        note: 'a[' + mid + '] = ' + val + (val === target ? ' equals ' : val < target ? ' is less than ' : ' is greater than ') + target + '.',
      });
      if (val === target) {
        r.push('found', { vars: { lo, hi, mid, target }, arr: a, sorted: [mid], note: 'Found ' + target + ' at index ' + mid + '. Return ' + mid + '.' });
        return r.steps;
      }
      if (val < target) {
        lo = mid + 1;
        r.push('goRight', { vars: { lo, hi, mid, target }, arr: a, active: lo <= hi ? uniq([lo, hi]) : [], note: 'Too small: discard the left half. lo = mid + 1 = ' + lo + '.' });
      } else {
        hi = mid - 1;
        r.push('goLeft', { vars: { lo, hi, mid, target }, arr: a, active: lo <= hi ? uniq([lo, hi]) : [], note: 'Too big: discard the right half. hi = mid - 1 = ' + hi + '.' });
      }
    }
    r.push('notFound', { vars: { lo, hi, target }, arr: a, note: 'lo > hi: nothing is left to search, so ' + target + ' is not in the array. Return -1.' });
    return r.steps;
  },
};

/* ---------------------------------------------------------------- Two Pointers */
const twoPointers = {
  name: 'Two Pointers (pair with sum)',
  kind: 'sortedArrayTarget',
  group: 'Arrays and searching',
  def: '1, 3, 4, 6, 8, 11 | 10',
  hint: 'On a SORTED array, find two items that add up to the target. If the sum is too small move the left pointer right; if too big move the right pointer left.',
  code: {
    c: L([
      'int twoSum(int a[], int n, int target) {',
      '  int l = 0, r = n - 1;',
      '  while (l < r) {',
      '    int s = a[l] + a[r];',
      '    if (s == target) return 1;',
      '    if (s < target) l++;',
      '    else r--;',
      '  }',
      '  return 0;',
      '}',
    ]),
    java: L([
      'static boolean twoSum(int[] a, int target) {',
      '  int l = 0, r = a.length - 1;',
      '  while (l < r) {',
      '    int s = a[l] + a[r];',
      '    if (s == target) return true;',
      '    if (s < target) l++;',
      '    else r--;',
      '  }',
      '  return false;',
      '}',
    ]),
    py: L([
      'def two_sum(a, target):',
      '    l, r = 0, len(a) - 1',
      '    while l < r:',
      '        s = a[l] + a[r]',
      '        if s == target:',
      '            return True',
      '        if s < target:',
      '            l += 1',
      '        else:',
      '            r -= 1',
      '    return False',
    ]),
  },
  marks: {
    init: { c: 2, java: 2, py: 2 },
    sum: { c: 4, java: 4, py: 4 },
    found: { c: 5, java: 5, py: 6 },
    moveL: { c: 6, java: 6, py: 8 },
    moveR: { c: 7, java: 7, py: 10 },
    notFound: { c: 9, java: 9, py: 11 },
  },
  run({ arr, target }) {
    const a = [...arr];
    let l = 0;
    let rr = a.length - 1;
    const r = createRecorder();
    r.push('init', { vars: { l, r: rr, target }, arr: a, active: l < rr ? [l, rr] : [], note: 'Pointers start at both ends: l = ' + l + ', r = ' + rr + '.' });
    while (l < rr) {
      const s = a[l] + a[rr];
      r.push('sum', { vars: { l, r: rr, s, target }, arr: a, active: [l, rr], note: 's = a[' + l + '] + a[' + rr + '] = ' + a[l] + ' + ' + a[rr] + ' = ' + s + ' (target ' + target + ').' });
      if (s === target) {
        r.push('found', { vars: { l, r: rr, s, target }, arr: a, sorted: [l, rr], note: 'Found a pair: ' + a[l] + ' + ' + a[rr] + ' = ' + target + '. Return true.' });
        return r.steps;
      }
      if (s < target) {
        l++;
        r.push('moveL', { vars: { l, r: rr, s, target }, arr: a, active: l < rr ? [l, rr] : [], note: s + ' is too small, so move the left pointer right: l = ' + l + '.' });
      } else {
        rr--;
        r.push('moveR', { vars: { l, r: rr, s, target }, arr: a, active: l < rr ? [l, rr] : [], note: s + ' is too big, so move the right pointer left: r = ' + rr + '.' });
      }
    }
    r.push('notFound', { vars: { l, r: rr, target }, arr: a, note: 'The pointers met without finding a pair. Return false.' });
    return r.steps;
  },
};

export default [stack, queue, slidingWindow, linearSearch, binarySearch, twoPointers];
