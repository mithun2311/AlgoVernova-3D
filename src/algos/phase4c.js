// Phase 4 (part 3): Kruskal (union-find) and 0/1 Knapsack (DP table).
import { createRecorder } from '../engine/recorder.js';
import { buildGraph, nodeLabels, mat } from '../engine/graphs.js';
import '../engine/kinds4.js';

const L = (lines) => lines.join('\n');

/* ---------------------------------------------------------------- Kruskal */
const kruskal = {
  name: 'Kruskal (minimum spanning tree)',
  kind: 'graphW',
  group: 'Graphs',
  def: '5 | 0-1:4, 0-2:1, 2-1:2, 1-3:1, 2-3:5, 3-4:3 | 0',
  hint: 'Sort all edges by weight. Walk through them cheapest first and keep an edge only if it joins two different components (checked with union-find); otherwise it would close a cycle. Green edges are kept. The label under each node names its component (the root of its set). The start node in the input is ignored.',
  code: {
    c: L([
      'int find(int p[], int x) { return p[x] == x ? x : (p[x] = find(p, p[x])); }',
      'int kruskal(int E[][3], int m, int n) {',
      '  int p[N], total = 0;',
      '  for (int i = 0; i < n; i++) p[i] = i;',
      '  qsort(E, m, sizeof E[0], cmpByWeight);',
      '  for (int e = 0; e < m; e++) {',
      '    int a = find(p, E[e][0]), b = find(p, E[e][1]);',
      '    if (a != b) {',
      '      p[a] = b; total += E[e][2];',
      '    }',
      '  }',
      '  return total;',
      '}',
    ]),
    java: L([
      'static int find(int[] p, int x) { return p[x] == x ? x : (p[x] = find(p, p[x])); }',
      'static int kruskal(int[][] E, int n) {',
      '  int[] p = new int[n]; int total = 0;',
      '  for (int i = 0; i < n; i++) p[i] = i;',
      '  Arrays.sort(E, (x, y) -> x[2] - y[2]);',
      '  for (int[] e : E) {',
      '    int a = find(p, e[0]), b = find(p, e[1]);',
      '    if (a != b) {',
      '      p[a] = b; total += e[2];',
      '    }',
      '  }',
      '  return total;',
      '}',
    ]),
    py: L([
      'def find(p, x):',
      '    if p[x] != x:',
      '        p[x] = find(p, p[x])',
      '    return p[x]',
      '',
      'def kruskal(edges, n):',
      '    p = list(range(n))',
      '    total = 0',
      '    for u, v, w in sorted(edges, key=lambda e: e[2]):',
      '        a, b = find(p, u), find(p, v)',
      '        if a != b:',
      '            p[a] = b',
      '            total += w',
      '    return total',
    ]),
  },
  marks: {
    init: { c: 4, java: 4, py: 7 },
    sort: { c: 5, java: 5, py: 9 },
    edge: { c: 7, java: 7, py: 10 },
    reject: { c: 8, java: 8, py: 11 },
    union: { c: 9, java: 9, py: 12 },
    done: { c: 12, java: 12, py: 14 },
  },
  run({ n, edges }) {
    const g = buildGraph(n, edges, false);
    const p = Array.from({ length: n }, (_, i) => i);
    const root = (x) => { let y = x; while (p[y] !== y) y = p[y]; return y; };
    const find = (x) => {
      if (p[x] !== x) p[x] = find(p[x]);
      return p[x];
    };
    const sorted = edges.map((e, idx) => ({ ...e, idx })).sort((x, y) => x.w - y.w || x.idx - y.idx);
    const tree = [];
    let total = 0;
    const r = createRecorder();
    const S = (extra) => {
      const labels = {};
      for (let i = 0; i < n; i++) labels[i] = 'set ' + root(i);
      return {
        graph: g, treeEdges: tree.map((e) => [...e]), labels,
        matrix: mat('Union-find table', nodeLabels(n), ['p[ ] (parent)', 'root (set)'], [[...p], p.map((_, i) => root(i))], { corner: 'node' }),
        ...extra,
      };
    };
    r.push('init', S({ vars: { total, p: [...p] }, active: [], note: 'Every node starts in its own set: p[i] = i.' }));
    r.push('sort', S({ vars: { total, order: sorted.map((e) => e.u + '-' + e.v + '(' + e.w + ')').join(' ') }, active: [], note: 'Edges sorted by weight: ' + sorted.map((e) => e.u + '-' + e.v + ' (' + e.w + ')').join(', ') + '.' }));
    sorted.forEach(({ u, v, w }, e) => {
      const a = find(u);
      const b = find(v);
      r.push('edge', S({
        vars: { e, u, v, w, a, b, total }, active: [u, v], edges: [[u, v]],
        note: 'Edge ' + u + '-' + v + ' (weight ' + w + '): find(' + u + ') = ' + a + ', find(' + v + ') = ' + b + '.',
      }));
      if (a === b) {
        r.push('reject', S({ vars: { e, u, v, w, a, b, total }, active: [u, v], edges: [[u, v]], note: 'a = b = ' + a + ': both ends are already connected, so this edge would make a cycle. Skip it.' }));
      } else {
        p[a] = b;
        total += w;
        tree.push([u, v]);
        r.push('union', S({ vars: { e, u, v, w, a, b, total }, active: [u, v], edges: [[u, v]], note: 'Different sets: keep the edge. p[' + a + '] = ' + b + ', total = ' + total + '.' }));
      }
    });
    r.push('done', S({
      vars: { total }, active: [],
      note: (tree.length === n - 1 ? 'Minimum spanning tree weight = ' : 'The graph is disconnected, so this is a spanning forest. Weight = ') + total + ' using edges ' + (tree.map((e) => e[0] + '-' + e[1]).join(', ') || 'none') + '.',
    }));
    return r.steps;
  },
};

/* ---------------------------------------------------------------- 0/1 Knapsack */
const knapsack = {
  name: '0/1 Knapsack (DP table)',
  kind: 'knapsack',
  group: 'Dynamic programming',
  def: '1, 3, 4, 5 | 1, 4, 5, 7 | 7',
  hint: 'dp[i][w] = best value using the first i items with capacity w. Item i either does not fit (copy dp[i-1][w]) or we take the better of skipping it or taking it (value + dp[i-1][w - weight]). Amber is the cell being filled, dashed blue are the cells it reads. The bars show the row being filled; the spider links w with w - weight.',
  code: {
    c: L([
      'int knapsack(int wt[], int val[], int n, int W) {',
      '  int dp[n + 1][W + 1];',
      '  for (int i = 0; i <= n; i++) {',
      '    for (int w = 0; w <= W; w++) {',
      '      if (i == 0 || w == 0) dp[i][w] = 0;',
      '      else if (wt[i - 1] <= w) {',
      '        dp[i][w] = max(dp[i - 1][w], val[i - 1] + dp[i - 1][w - wt[i - 1]]);',
      '      } else {',
      '        dp[i][w] = dp[i - 1][w];',
      '      }',
      '    }',
      '  }',
      '  return dp[n][W];',
      '}',
    ]),
    java: L([
      'static int knapsack(int[] wt, int[] val, int W) {',
      '  int n = wt.length; int[][] dp = new int[n + 1][W + 1];',
      '  for (int i = 0; i <= n; i++) {',
      '    for (int w = 0; w <= W; w++) {',
      '      if (i == 0 || w == 0) dp[i][w] = 0;',
      '      else if (wt[i - 1] <= w) {',
      '        dp[i][w] = Math.max(dp[i - 1][w], val[i - 1] + dp[i - 1][w - wt[i - 1]]);',
      '      } else {',
      '        dp[i][w] = dp[i - 1][w];',
      '      }',
      '    }',
      '  }',
      '  return dp[n][W];',
      '}',
    ]),
    py: L([
      'def knapsack(wt, val, W):',
      '    n = len(wt)',
      '    dp = [[0] * (W + 1) for _ in range(n + 1)]',
      '    for i in range(1, n + 1):',
      '        for w in range(1, W + 1):',
      '            if wt[i - 1] <= w:',
      '                dp[i][w] = max(dp[i - 1][w], val[i - 1] + dp[i - 1][w - wt[i - 1]])',
      '            else:',
      '                dp[i][w] = dp[i - 1][w]',
      '    return dp[n][W]',
    ]),
  },
  marks: {
    base: { c: 5, java: 5, py: 3 },
    fits: { c: 6, java: 6, py: 6 },
    take: { c: 7, java: 7, py: 7 },
    tooHeavy: { c: 9, java: 9, py: 9 },
    done: { c: 13, java: 13, py: 10 },
  },
  run({ w: wt, v: val, cap }) {
    const n = wt.length;
    // dp cells: null = not computed yet (shown blank)
    const dp = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: cap + 1 }, (_, w) => (i === 0 || w === 0 ? 0 : null)));
    const cols = Array.from({ length: cap + 1 }, (_, w) => String(w));
    const rowNames = ['i = 0 (no items)', ...wt.map((x, i) => 'i = ' + (i + 1) + ' (w' + x + ', v' + val[i] + ')')];
    const M = (extra) => mat('0/1 Knapsack', cols, rowNames, dp.map((row) => row.map((c) => (c === null ? '' : c))), { corner: 'items \\ cap', stage: true, weights: wt, values: val, ...extra });
    const rowArr = (i) => dp[i].map((c) => (c === null ? 0 : c));
    const r = createRecorder();
    r.push('base', { arr: rowArr(0), matrix: M(), vars: { n, W: cap }, active: [], note: 'Row 0 (no items) and column 0 (no capacity) are all 0: nothing can be carried.' });
    for (let i = 1; i <= n; i++) {
      for (let w = 1; w <= cap; w++) {
        const wi = wt[i - 1];
        const vi = val[i - 1];
        const fits = wi <= w;
        r.push('fits', {
          arr: rowArr(i), matrix: M({ active: [i, w], sources: fits ? [[i - 1, w], [i - 1, w - wi]] : [[i - 1, w]] }),
          vars: { i, w, 'wt[i-1]': wi, 'val[i-1]': vi }, active: fits ? [w, w - wi] : [w],
          note: 'Item ' + i + ' (weight ' + wi + ', value ' + vi + ') with capacity ' + w + ': ' + (fits ? wi + ' <= ' + w + ', so it fits.' : wi + ' > ' + w + ', so it does not fit.'),
        });
        if (fits) {
          const skip = dp[i - 1][w];
          const takeV = vi + dp[i - 1][w - wi];
          dp[i][w] = Math.max(skip, takeV);
          r.push('take', {
            arr: rowArr(i), matrix: M({ active: [i, w], sources: [[i - 1, w], [i - 1, w - wi]] }),
            vars: { i, w, skip, take: takeV, 'dp[i][w]': dp[i][w] }, active: [w, w - wi],
            note: 'Skip the item: dp[' + (i - 1) + '][' + w + '] = ' + skip + '. Take it: ' + vi + ' + dp[' + (i - 1) + '][' + (w - wi) + '] = ' + takeV + '. Best = ' + dp[i][w] + '.',
          });
        } else {
          dp[i][w] = dp[i - 1][w];
          r.push('tooHeavy', {
            arr: rowArr(i), matrix: M({ active: [i, w], sources: [[i - 1, w]] }),
            vars: { i, w, 'dp[i][w]': dp[i][w] }, active: [w],
            note: 'Copy the value without this item: dp[' + i + '][' + w + '] = dp[' + (i - 1) + '][' + w + '] = ' + dp[i][w] + '.',
          });
        }
      }
    }
    // trace back which items were taken (not part of the code, shown as the final highlight)
    const chosen = [];
    const path = [[n, cap]];
    let w = cap;
    for (let i = n; i > 0; i--) {
      if (dp[i][w] !== dp[i - 1][w]) {
        chosen.push(i);
        w -= wt[i - 1];
      }
      path.push([i - 1, w]);
    }
    chosen.reverse();
    r.push('done', {
      arr: rowArr(n), matrix: M({ active: [n,cap], sources: path, chosen }), vars: { best: dp[n][cap], items: chosen.join(', ') || 'none' }, active: [],
      note: 'Best value = ' + dp[n][cap] + (chosen.length ? ' by taking item' + (chosen.length > 1 ? 's ' : ' ') + chosen.map((i) => i + ' (weight ' + wt[i - 1] + ', value ' + val[i - 1] + ')').join(', ') : ' (empty selection)') + '. The highlighted path traces the selection.',
    });
    return r.steps;
  },
};

export default [kruskal, knapsack];
