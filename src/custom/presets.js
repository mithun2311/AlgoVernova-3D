// Built-in starter templates for Custom Code mode across C, Java, and Python.

import matrices from '../algos/phase9_matrices.js';

export const CUSTOM_TEMPLATES = [
  {
    id: 'reverse-number',
    label: 'Reverse Number',
    inputKind: 'number',
    defaultInput: '64',
    code: {
      c: `int reverseNumber(int n) {
  int reversed = 0;
  while (n != 0) {
    int digit = n % 10;
    reversed = reversed * 10 + digit;
    n = n / 10;
  }
  return reversed;
}`,
      java: `static int reverseNumber(int n) {
  int reversed = 0;
  while (n != 0) {
    int digit = n % 10;
    reversed = reversed * 10 + digit;
    n = n / 10;
  }
  return reversed;
}`,
      py: `def reverse_number(n):
    sign = -1 if n < 0 else 1
    n = abs(n)
    reversed_number = 0
    while n != 0:
        digit = n % 10
        reversed_number = reversed_number * 10 + digit
        n //= 10
    return sign * reversed_number`,
    },
  },
  {
    id: 'sum-digits',
    label: 'Sum of Digits',
    inputKind: 'number',
    defaultInput: '407',
    code: {
      c: `int sumDigits(int n) {
  n = abs(n);
  int total = 0;
  while (n > 0) {
    total += n % 10;
    n /= 10;
  }
  return total;
}`,
      java: `static int sumDigits(int n) {
  n = Math.abs(n);
  int total = 0;
  while (n > 0) {
    total += n % 10;
    n /= 10;
  }
  return total;
}`,
      py: `def sum_digits(n):
    n = abs(n)
    total = 0
    while n > 0:
        total += n % 10
        n //= 10
    return total`,
    },
  },
  {
    id: 'bubble',
    label: 'Bubble Sort (Swaps & Loops)',
    inputKind: 'array',
    defaultInput: '5, 1, 4, 2, 8',
    code: {
      c: [
        'void bubbleSort(int a[], int n) {',
        '  for (int i = 0; i < n - 1; i++) {',
        '    for (int j = 0; j < n - i - 1; j++) {',
        '      if (a[j] > a[j + 1]) {',
        '        int t = a[j];',
        '        a[j] = a[j + 1];',
        '        a[j + 1] = t;',
        '      }',
        '    }',
        '  }',
        '}',
      ].join('\n'),
      java: [
        'static void bubbleSort(int[] a) {',
        '  int n = a.length;',
        '  for (int i = 0; i < n - 1; i++) {',
        '    for (int j = 0; j < n - i - 1; j++) {',
        '      if (a[j] > a[j + 1]) {',
        '        int t = a[j];',
        '        a[j] = a[j + 1];',
        '        a[j + 1] = t;',
        '      }',
        '    }',
        '  }',
        '}',
      ].join('\n'),
      py: [
        'def bubble_sort(a):',
        '    n = len(a)',
        '    for i in range(n - 1):',
        '        for j in range(n - i - 1):',
        '            if a[j] > a[j + 1]:',
        '                a[j], a[j + 1] = a[j + 1], a[j]',
        '    return a',
      ].join('\n'),
    },
  },
  {
    id: 'selection',
    label: 'Selection Sort (Min Index)',
    inputKind: 'array',
    defaultInput: '64, 25, 12, 22, 11',
    code: {
      c: [
        'void selectionSort(int a[], int n) {',
        '  for (int i = 0; i < n - 1; i++) {',
        '    int minIdx = i;',
        '    for (int j = i + 1; j < n; j++) {',
        '      if (a[j] < a[minIdx]) minIdx = j;',
        '    }',
        '    int t = a[i];',
        '    a[i] = a[minIdx];',
        '    a[minIdx] = t;',
        '  }',
        '}',
      ].join('\n'),
      java: [
        'static void selectionSort(int[] a) {',
        '  int n = a.length;',
        '  for (int i = 0; i < n - 1; i++) {',
        '    int minIdx = i;',
        '    for (int j = i + 1; j < n; j++) {',
        '      if (a[j] < a[minIdx]) minIdx = j;',
        '    }',
        '    int t = a[i];',
        '    a[i] = a[minIdx];',
        '    a[minIdx] = t;',
        '  }',
        '}',
      ].join('\n'),
      py: [
        'def selection_sort(a):',
        '    n = len(a)',
        '    for i in range(n - 1):',
        '        min_idx = i',
        '        for j in range(i + 1, n):',
        '            if a[j] < a[min_idx]:',
        '                min_idx = j',
        '        a[i], a[min_idx] = a[min_idx], a[i]',
        '    return a',
      ].join('\n'),
    },
  },
  {
    id: 'insertion',
    label: 'Insertion Sort (Shift & Place)',
    inputKind: 'array',
    defaultInput: '9, 5, 1, 4, 3',
    code: {
      c: [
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
      ].join('\n'),
      java: [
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
      ].join('\n'),
      py: [
        'def insertion_sort(a):',
        '    for i in range(1, len(a)):',
        '        key = a[i]',
        '        j = i - 1',
        '        while j >= 0 and a[j] > key:',
        '            a[j + 1] = a[j]',
        '            j -= 1',
        '        a[j + 1] = key',
        '    return a',
      ].join('\n'),
    },
  },
  {
    id: 'linear',
    label: 'Linear Search (Array + Target)',
    inputKind: 'arrayTarget',
    defaultInput: '14, 7, 23, 9, 42, 5 | 23',
    code: {
      c: [
        'int linearSearch(int a[], int n, int target) {',
        '  for (int i = 0; i < n; i++) {',
        '    if (a[i] == target) return i;',
        '  }',
        '  return -1;',
        '}',
      ].join('\n'),
      java: [
        'static int linearSearch(int[] a, int target) {',
        '  for (int i = 0; i < a.length; i++) {',
        '    if (a[i] == target) return i;',
        '  }',
        '  return -1;',
        '}',
      ].join('\n'),
      py: [
        'def linear_search(a, target):',
        '    for i in range(len(a)):',
        '        if a[i] == target:',
        '            return i',
        '    return -1',
      ].join('\n'),
    },
  },
  {
    id: 'binary',
    label: 'Binary Search (Array + Target)',
    inputKind: 'arrayTarget',
    defaultInput: '2, 5, 8, 12, 16, 23 | 16',
    code: {
      c: [
        'int binarySearch(int a[], int n, int target) {',
        '  int lo = 0, hi = n - 1;',
        '  while (lo <= hi) {',
        '    int mid = (lo + hi) / 2;',
        '    if (a[mid] == target) return mid;',
        '    if (a[mid] < target) lo = mid + 1;',
        '    else hi = mid - 1;',
        '  }',
        '  return -1;',
        '}',
      ].join('\n'),
      java: [
        'static int binarySearch(int[] a, int target) {',
        '  int lo = 0, hi = a.length - 1;',
        '  while (lo <= hi) {',
        '    int mid = (lo + hi) / 2;',
        '    if (a[mid] == target) return mid;',
        '    if (a[mid] < target) lo = mid + 1;',
        '    else hi = mid - 1;',
        '  }',
        '  return -1;',
        '}',
      ].join('\n'),
      py: [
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
      ].join('\n'),
    },
  },
  {
    id: 'reverse',
    label: 'Reverse Array (Two Pointers)',
    inputKind: 'array',
    defaultInput: '10, 20, 30, 40, 50',
    code: {
      c: [
        'void reverseArray(int a[], int n) {',
        '  int l = 0, r = n - 1;',
        '  while (l < r) {',
        '    int t = a[l];',
        '    a[l] = a[r];',
        '    a[r] = t;',
        '    l++;',
        '    r--;',
        '  }',
        '}',
      ].join('\n'),
      java: [
        'static void reverseArray(int[] a) {',
        '  int l = 0, r = a.length - 1;',
        '  while (l < r) {',
        '    int t = a[l];',
        '    a[l] = a[r];',
        '    a[r] = t;',
        '    l++;',
        '    r--;',
        '  }',
        '}',
      ].join('\n'),
      py: [
        'def reverse_array(a):',
        '    l, r = 0, len(a) - 1',
        '    while l < r:',
        '        a[l], a[r] = a[r], a[l]',
        '        l += 1',
        '        r -= 1',
        '    return a',
      ].join('\n'),
    },
  },
  {
    id: 'recursion',
    label: 'Recursive Array Sum (Call Stack)',
    inputKind: 'array',
    defaultInput: '4, 7, 2, 9, 5',
    code: {
      c: [
        'int sumRange(int a[], int idx, int n) {',
        '  if (idx >= n) return 0;',
        '  int rest = sumRange(a, idx + 1, n);',
        '  return a[idx] + rest;',
        '}',
        '',
        'int main(int a[], int n) {',
        '  return sumRange(a, 0, n);',
        '}',
      ].join('\n'),
      java: [
        'static int sumRange(int[] a, int idx) {',
        '  if (idx >= a.length) return 0;',
        '  int rest = sumRange(a, idx + 1);',
        '  return a[idx] + rest;',
        '}',
        '',
        'static int main(int[] a) {',
        '  return sumRange(a, 0);',
        '}',
      ].join('\n'),
      py: [
        'def sum_range(a, idx):',
        '    if idx >= len(a):',
        '        return 0',
        '    rest = sum_range(a, idx + 1)',
        '    return a[idx] + rest',
        '',
        'def main(a):',
        '    return sum_range(a, 0)',
      ].join('\n'),
    },
  },
  {
    id: 'bfs',
    label: 'Breadth-First Search (Queue)',
    inputKind: 'graph',
    defaultInput: '6 | 0-1, 0-2, 1-3, 1-4, 2-4, 3-5, 4-5 | 0',
    code: {
      c: `int bfs(int g[8][8], int n, int start) {
  int vis[8] = {0};
  int queue[8] = {0};
  int head = 0;
  int tail = 1;
  queue[0] = start;
  vis[start] = 1;
  while (head < tail) {
    int u = queue[head];
    head++;
    for (int v = 0; v < n; v++) {
      if (g[u][v] != 0 && vis[v] == 0) {
        vis[v] = 1;
        queue[tail] = v;
        tail++;
      }
    }
  }
  return tail;
}`,
      java: `static int bfs(int[][] g, int n, int start) {
  int[] vis = new int[n];
  int[] queue = new int[n];
  int head = 0;
  int tail = 1;
  queue[0] = start;
  vis[start] = 1;
  while (head < tail) {
    int u = queue[head];
    head++;
    for (int v = 0; v < n; v++) {
      if (g[u][v] != 0 && vis[v] == 0) {
        vis[v] = 1;
        queue[tail] = v;
        tail++;
      }
    }
  }
  return tail;
}`,
      py: `def bfs(g, n, start):
    vis = [0] * n
    queue = [0] * n
    head = 0
    tail = 1
    queue[0] = start
    vis[start] = 1
    while head < tail:
        u = queue[head]
        head += 1
        for v in range(n):
            if g[u][v] != 0 and vis[v] == 0:
                vis[v] = 1
                queue[tail] = v
                tail += 1
    return tail`,
    },
  },
  {
    id: 'dfs',
    label: 'Depth-First Search (Recursion)',
    inputKind: 'graph',
    defaultInput: '6 | 0-1, 0-2, 1-3, 1-4, 2-4, 3-5, 4-5 | 0',
    code: {
      c: `int dfs(int g[8][8], int n, int u, int vis[]) {
  vis[u] = 1;
  int count = 1;
  for (int v = 0; v < n; v++) {
    if (g[u][v] != 0 && vis[v] == 0) {
      count += dfs(g, n, v, vis);
    }
  }
  return count;
}

int traverse(int g[8][8], int n, int start) {
  int vis[8] = {0};
  return dfs(g, n, start, vis);
}`,
      java: `static int dfs(int[][] g, int n, int u, int[] vis) {
  vis[u] = 1;
  int count = 1;
  for (int v = 0; v < n; v++) {
    if (g[u][v] != 0 && vis[v] == 0) {
      count += dfs(g, n, v, vis);
    }
  }
  return count;
}

static int traverse(int[][] g, int n, int start) {
  int[] vis = new int[n];
  return dfs(g, n, start, vis);
}`,
      py: `def dfs(g, n, u, vis):
    vis[u] = 1
    count = 1
    for v in range(n):
        if g[u][v] != 0 and vis[v] == 0:
            count += dfs(g, n, v, vis)
    return count

def traverse(g, n, start):
    vis = [0] * n
    return dfs(g, n, start, vis)`,
    },
  },
  {
    id: 'graph',
    label: 'Graph Neighbor Scan (Graph + Matrix)',
    inputKind: 'graph',
    defaultInput: '5 | 0-1, 0-2, 1-3, 2-4, 3-4 | 0',
    code: {
      c: [
        'int scanNeighbors(int g[10][10], int n, int start) {',
        '  int vis[10] = {0};',
        '  int edgesSeen = 0;',
        '  vis[start] = 1;',
        '  for (int v = 0; v < n; v++) {',
        '    if (g[start][v] != 0) {',
        '      vis[v] = 1;',
        '      edgesSeen++;',
        '    }',
        '  }',
        '  return edgesSeen;',
        '}',
      ].join('\n'),
      java: [
        'static int scanNeighbors(int[][] g, int n, int start) {',
        '  boolean[] vis = new boolean[n];',
        '  int edgesSeen = 0;',
        '  vis[start] = true;',
        '  for (int v = 0; v < n; v++) {',
        '    if (g[start][v] != 0) {',
        '      vis[v] = true;',
        '      edgesSeen++;',
        '    }',
        '  }',
        '  return edgesSeen;',
        '}',
      ].join('\n'),
      py: [
        'def scan_neighbors(g, n, start):',
        '    vis = [0] * n',
        '    edges_seen = 0',
        '    vis[start] = 1',
        '    for v in range(n):',
        '        if g[start][v] != 0:',
        '            vis[v] = 1',
        '            edges_seen += 1',
        '    return edges_seen',
      ].join('\n'),
    },
  },
  ...matrices.map(a => ({
    id: a.id, label: a.name, inputKind: a.kind, defaultInput: a.def, code: a.code,
  })),
];

export const CUSTOM_INPUT_KINDS = [
  { id: 'none', label: 'No input' },
  { id: 'array', label: 'Array' },
  { id: 'arrayTarget', label: 'Array + Target' },
  { id: 'number', label: 'Single Number' },
  { id: 'graph', label: 'Graph' },
  { id: 'matrix', label: 'Matrix' },
];
