// Phase 4 (part 2): Bellman-Ford, Floyd-Warshall, Prim.
// N is the maximum node count and INF is a huge number (float('inf') in Python).
import { createRecorder } from '../engine/recorder.js';
import { buildGraph, adjMatrix, nodeLabels, mat, show } from '../engine/graphs.js';
import '../engine/kinds4.js';

const L = (lines) => lines.join('\n');
const dv = (a) => a.map(show);
const uniq = (list) => [...new Set(list)];
const treeFromPrev = (prev) => prev.map((p, v) => (p >= 0 ? [p, v] : null)).filter(Boolean);

/* ---------------------------------------------------------------- Bellman-Ford */
const bellmanFord = {
  name: 'Bellman-Ford',
  kind: 'graphDW',
  group: 'Graphs',
  def: '5 | 0-1:6, 0-2:7, 1-2:8, 1-3:5, 1-4:-4, 2-3:-3, 2-4:9, 3-1:-2, 4-3:7 | 0',
  presets: [
    { label: 'Negative edges', value: '5 | 0-1:6, 0-2:7, 1-2:8, 1-3:5, 1-4:-4, 2-3:-3, 2-4:9, 3-1:-2, 4-3:7 | 0' },
    { label: 'Negative cycle', value: '4 | 0-1:1, 1-2:-1, 2-3:-1, 3-1:-1 | 0' },
    { label: 'All positive', value: '5 | 0-1:3, 0-2:8, 1-2:2, 1-3:5, 2-4:1, 3-4:4 | 0' },
  ],
  hint: 'Relax EVERY directed edge, and repeat that n - 1 times; shortest paths use at most n - 1 edges, so that is enough. Works with negative weights. One extra pass that still improves something proves a negative cycle. The table keeps one row of distances per pass.',
  code: {
    c: L([
      'void bellmanFord(int E[][3], int m, int n, int s) {',
      '  int dist[N];',
      '  for (int i = 0; i < n; i++) dist[i] = INF;',
      '  dist[s] = 0;',
      '  for (int pass = 1; pass < n; pass++) {',
      '    for (int e = 0; e < m; e++) {',
      '      int u = E[e][0], v = E[e][1], w = E[e][2];',
      '      if (dist[u] != INF && dist[u] + w < dist[v]) {',
      '        dist[v] = dist[u] + w;',
      '      }',
      '    }',
      '  }',
      '  for (int e = 0; e < m; e++) {',
      '    if (dist[E[e][0]] != INF && dist[E[e][0]] + E[e][2] < dist[E[e][1]]) printf("negative cycle");',
      '  }',
      '}',
    ]),
    java: L([
      'static void bellmanFord(int[][] E, int n, int s) {',
      '  int[] dist = new int[n];',
      '  Arrays.fill(dist, INF);',
      '  dist[s] = 0;',
      '  for (int pass = 1; pass < n; pass++) {',
      '    for (int[] e : E) {',
      '      int u = e[0], v = e[1], w = e[2];',
      '      if (dist[u] != INF && dist[u] + w < dist[v]) {',
      '        dist[v] = dist[u] + w;',
      '      }',
      '    }',
      '  }',
      '  for (int[] e : E) {',
      '    if (dist[e[0]] != INF && dist[e[0]] + e[2] < dist[e[1]]) System.out.println("negative cycle");',
      '  }',
      '}',
    ]),
    py: L([
      'def bellman_ford(edges, n, s):',
      '    dist = [INF] * n',
      '    dist[s] = 0',
      '    for _ in range(n - 1):',
      '        for u, v, w in edges:',
      '            if dist[u] != INF and dist[u] + w < dist[v]:',
      '                dist[v] = dist[u] + w',
      '    for u, v, w in edges:',
      '        if dist[u] != INF and dist[u] + w < dist[v]:',
      '            print("negative cycle")',
      '    return dist',
    ]),
  },
  marks: {
    init: { c: 4, java: 4, py: 3 },
    pass: { c: 5, java: 5, py: 4 },
    edge: { c: 7, java: 7, py: 5 },
    check: { c: 8, java: 8, py: 6 },
    update: { c: 9, java: 9, py: 7 },
    cycleCheck: { c: 14, java: 14, py: 9 },
    cycle: { c: 14, java: 14, py: 10 },
    done: { c: 16, java: 16, py: 11 },
  },
  run({ n, edges, start }) {
    const g = buildGraph(n, edges, true);
    const dist = new Array(n).fill(Infinity);
    const prev = new Array(n).fill(-1);
    const hist = [];
    const histLabels = [];
    let live = null; // label of the running row, or null
    const r = createRecorder();
    const S = (extra) => {
      const labels = {};
      dist.forEach((d, i) => { labels[i] = String(show(d)); });
      const rows = hist.map((x) => [...x]);
      const rowLabels = [...histLabels];
      if (live) { rows.push([...dist]); rowLabels.push(live); }
      return {
        graph: g, treeEdges: treeFromPrev(prev), labels,
        matrix: mat('Distances after each pass', nodeLabels(n), rowLabels, rows, { corner: 'node' }),
        ...extra,
      };
    };
    dist[start] = 0;
    hist.push([...dist]);
    histLabels.push('start');
    r.push('init', S({ vars: { start, dist: dv(dist) }, active: [start], note: 'Distance to ' + start + ' is 0, every other node is "inf".' }));
    for (let pass = 1; pass < n; pass++) {
      live = 'pass ' + pass + ' (running)';
      r.push('pass', S({ vars: { pass, dist: dv(dist) }, active: [], note: 'Pass ' + pass + ' of ' + (n - 1) + ': relax every edge once.' }));
      edges.forEach(({ u, v, w }, e) => {
        r.push('edge', S({ vars: { pass, e, u, v, w }, active: [u, v], edges: [[u, v]], note: 'Edge ' + e + ': ' + u + ' to ' + v + ' with weight ' + w + '.' }));
        const ok = dist[u] !== Infinity;
        const cand = dist[u] + w;
        const better = ok && cand < dist[v];
        r.push('check', S({
          vars: { pass, u, v, w, 'dist[u]': show(dist[u]), 'dist[v]': show(dist[v]) }, active: [u, v], edges: [[u, v]],
          note: !ok ? 'dist[' + u + '] is still "inf", so this edge cannot help yet.' : dist[u] + ' + ' + w + ' = ' + cand + (better ? ' is less than ' : ' is not less than ') + show(dist[v]) + (better ? ', so improve it.' : ', so no change.'),
        }));
        if (better) {
          dist[v] = cand;
          prev[v] = u;
          r.push('update', S({ vars: { pass, u, v, w, 'dist[v]': dist[v] }, active: [u, v], edges: [[u, v]], note: 'dist[' + v + '] = ' + cand + '.' }));
        }
      });
      hist.push([...dist]);
      histLabels.push('pass ' + pass);
      live = null;
    }
    let negative = false;
    edges.forEach(({ u, v, w }, e) => {
      const improvable = dist[u] !== Infinity && dist[u] + w < dist[v];
      r.push('cycleCheck', S({
        vars: { e, u, v, w, 'dist[u]': show(dist[u]), 'dist[v]': show(dist[v]) }, active: [u, v], edges: [[u, v]],
        note: 'Extra check of edge ' + u + ' to ' + v + ': can it still improve dist[' + v + ']? ' + (improvable ? 'Yes!' : 'No.'),
      }));
      if (improvable) {
        negative = true;
        r.push('cycle', S({ vars: { e, u, v, w }, active: [u, v], edges: [[u, v]], note: 'A distance can still shrink after n - 1 passes: there is a negative cycle reachable from ' + start + '.' }));
      }
    });
    r.push('done', S({
      vars: { dist: dv(dist), negativeCycle: negative }, active: [],
      note: negative ? 'Negative cycle detected, so shortest distances are not well defined (the numbers shown keep shrinking around the cycle).' : 'Shortest distances from ' + start + ': [' + dv(dist).join(', ') + '].',
    }));
    return r.steps;
  },
};

/* ---------------------------------------------------------------- Floyd-Warshall */
const floyd = {
  name: 'Floyd-Warshall (all pairs)',
  kind: 'graphDW',
  group: 'Graphs',
  def: '4 | 0-1:5, 0-3:10, 1-2:3, 2-3:1 | 0',
  presets: [
    { label: 'Classic', value: '4 | 0-1:5, 0-3:10, 1-2:3, 2-3:1 | 0' },
    { label: 'Negative edge', value: '4 | 0-1:3, 1-2:-2, 2-3:2, 0-3:7, 3-0:1 | 0' },
    { label: 'Five nodes', value: '5 | 0-1:3, 0-2:8, 1-2:2, 1-3:5, 2-4:1, 3-4:4, 4-0:2 | 0' },
  ],
  hint: 'Table d[i][j] = best known distance from i to j. For each k in turn, allow node k as a stop-over: if d[i][k] + d[k][j] beats d[i][j], update it. The start node in the input is ignored. Amber is the cell being updated, dashed blue are the two cells read.',
  code: {
    c: L([
      'void floyd(int d[N][N], int n) {',
      '  for (int k = 0; k < n; k++) {',
      '    for (int i = 0; i < n; i++) {',
      '      for (int j = 0; j < n; j++) {',
      '        if (d[i][k] != INF && d[k][j] != INF && d[i][k] + d[k][j] < d[i][j]) {',
      '          d[i][j] = d[i][k] + d[k][j];',
      '        }',
      '      }',
      '    }',
      '  }',
      '}',
    ]),
    java: L([
      'static void floyd(int[][] d) {',
      '  int n = d.length;',
      '  for (int k = 0; k < n; k++) {',
      '    for (int i = 0; i < n; i++) {',
      '      for (int j = 0; j < n; j++) {',
      '        if (d[i][k] != INF && d[k][j] != INF && d[i][k] + d[k][j] < d[i][j]) {',
      '          d[i][j] = d[i][k] + d[k][j];',
      '        }',
      '      }',
      '    }',
      '  }',
      '}',
    ]),
    py: L([
      'def floyd(d):',
      '    n = len(d)',
      '    for k in range(n):',
      '        for i in range(n):',
      '            for j in range(n):',
      '                if d[i][k] + d[k][j] < d[i][j]:',
      '                    d[i][j] = d[i][k] + d[k][j]',
      '    return d',
    ]),
  },
  marks: {
    kLoop: { c: 2, java: 3, py: 3 },
    check: { c: 5, java: 6, py: 6 },
    update: { c: 6, java: 7, py: 7 },
    done: { c: 11, java: 12, py: 8 },
  },
  run({ n, edges }) {
    const g = buildGraph(n, edges, true);
    const d = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
    edges.forEach(({ u, v, w }) => { d[u][v] = Math.min(d[u][v], w); });
    const names = nodeLabels(n);
    const r = createRecorder();
    const M = (k, extra) => mat('Distance table d[i][j]' + (k >= 0 ? ' (stop-overs allowed: nodes 0 to ' + k + ')' : ' (direct edges only)'), names, names.map((x) => 'from ' + x), d, extra);
    r.push('kLoop', { graph: g, matrix: M(-1), vars: { n }, active: [], note: 'Start with the direct edge weights; "inf" means no direct edge and the diagonal is 0.' });
    for (let k = 0; k < n; k++) {
      r.push('kLoop', { graph: g, matrix: M(k - 1), vars: { k }, active: [k], note: 'k = ' + k + ': now allow node ' + k + ' as a stop-over on every path.' });
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const cand = d[i][k] + d[k][j];
          const better = cand < d[i][j];
          const ctx = { k, i, j, 'd[i][k]': show(d[i][k]), 'd[k][j]': show(d[k][j]), 'd[i][j]': show(d[i][j]) };
          const view = { graph: g, active: uniq([i, k, j]), edges: [[i, k], [k, j]], sources: [[i, k], [k, j]] };
          r.push('check', {
            graph: g, vars: ctx, active: view.active, edges: view.edges,
            matrix: M(k - 1, { active: [i, j], sources: view.sources }),
            note: 'Via ' + k + ': d[' + i + '][' + k + '] + d[' + k + '][' + j + '] = ' + show(d[i][k]) + ' + ' + show(d[k][j]) + ' = ' + show(cand) + (better ? ' is less than ' : ' is not less than ') + 'd[' + i + '][' + j + '] = ' + show(d[i][j]) + (better ? ', so update.' : '.'),
          });
          if (better) {
            d[i][j] = cand;
            r.push('update', {
              graph: g, vars: { k, i, j, 'd[i][j]': d[i][j] }, active: view.active, edges: view.edges,
              matrix: M(k, { active: [i, j], sources: view.sources }),
              note: 'd[' + i + '][' + j + '] = ' + d[i][j] + '.',
            });
          }
        }
      }
    }
    const neg = d.some((row, i) => row[i] < 0);
    r.push('done', {
      graph: g, vars: { negativeCycle: neg }, active: [], matrix: M(n - 1),
      note: neg ? 'A diagonal entry is negative, so there is a negative cycle and the distances are not meaningful.' : 'Done: row i, column j is the shortest distance from node i to node j.',
    });
    return r.steps;
  },
};

/* ---------------------------------------------------------------- Prim */
const prim = {
  name: 'Prim (minimum spanning tree)',
  kind: 'graphW',
  group: 'Graphs',
  def: '5 | 0-1:4, 0-2:1, 2-1:2, 1-3:1, 2-3:5, 3-4:3 | 0',
  hint: 'Grow one tree from the start node. key[v] is the cheapest edge connecting v to the tree. Repeatedly add the outside node with the smallest key, then offer its edges to the others. Green edges are the tree; the number under a node is its key.',
  code: {
    c: L([
      'int prim(int g[N][N], int n, int s) {',
      '  int key[N], parent[N], inMST[N] = {0}, total = 0;',
      '  for (int i = 0; i < n; i++) { key[i] = INF; parent[i] = -1; }',
      '  key[s] = 0;',
      '  for (int c = 0; c < n; c++) {',
      '    int u = -1;',
      '    for (int i = 0; i < n; i++)',
      '      if (!inMST[i] && (u == -1 || key[i] < key[u])) u = i;',
      '    if (key[u] == INF) break;',
      '    inMST[u] = 1; total += key[u];',
      '    for (int v = 0; v < n; v++)',
      '      if (g[u][v] && !inMST[v] && g[u][v] < key[v]) { key[v] = g[u][v]; parent[v] = u; }',
      '  }',
      '  return total;',
      '}',
    ]),
    java: L([
      'static int prim(int[][] g, int s) {',
      '  int n = g.length, total = 0; int[] key = new int[n], parent = new int[n]; boolean[] inMST = new boolean[n];',
      '  Arrays.fill(key, INF); Arrays.fill(parent, -1);',
      '  key[s] = 0;',
      '  for (int c = 0; c < n; c++) {',
      '    int u = -1;',
      '    for (int i = 0; i < n; i++)',
      '      if (!inMST[i] && (u == -1 || key[i] < key[u])) u = i;',
      '    if (key[u] == INF) break;',
      '    inMST[u] = true; total += key[u];',
      '    for (int v = 0; v < n; v++)',
      '      if (g[u][v] != 0 && !inMST[v] && g[u][v] < key[v]) { key[v] = g[u][v]; parent[v] = u; }',
      '  }',
      '  return total;',
      '}',
    ]),
    py: L([
      'def prim(g, s):',
      '    n = len(g)',
      '    key, parent, in_mst, total = [INF] * n, [-1] * n, [False] * n, 0',
      '    key[s] = 0',
      '    for _ in range(n):',
      '        u = min((i for i in range(n) if not in_mst[i]), key=lambda i: key[i])',
      '        if key[u] == INF:',
      '            break',
      '        in_mst[u] = True',
      '        total += key[u]',
      '        for v in range(n):',
      '            if g[u][v] and not in_mst[v] and g[u][v] < key[v]:',
      '                key[v] = g[u][v]',
      '                parent[v] = u',
      '    return total',
    ]),
  },
  marks: {
    init: { c: 4, java: 4, py: 4 },
    pick: { c: 8, java: 8, py: 6 },
    disconnected: { c: 9, java: 9, py: 7 },
    add: { c: 10, java: 10, py: 9 },
    check: { c: 12, java: 12, py: 12 },
    update: { c: 12, java: 12, py: 13 },
    done: { c: 14, java: 14, py: 15 },
  },
  run({ n, edges, start }) {
    const g = buildGraph(n, edges, false);
    const adj = adjMatrix(n, edges, false);
    const key = new Array(n).fill(Infinity);
    const parent = new Array(n).fill(-1);
    const inT = new Array(n).fill(false);
    const added = [];
    const tree = [];
    let total = 0;
    const r = createRecorder();
    const S = (extra) => {
      const labels = {};
      key.forEach((k, i) => { labels[i] = String(show(k)); });
      return {
        graph: g, visited: [...added], treeEdges: tree.map((e) => [...e]), labels,
        matrix: mat('Prim table', nodeLabels(n), ['key', 'parent', 'in tree'], [dv(key), parent.map((p) => (p < 0 ? '-' : p)), inT.map((x) => (x ? 'yes' : 'no'))], { corner: 'node' }),
        ...extra,
      };
    };
    key[start] = 0;
    r.push('init', S({ vars: { start, total, key: dv(key) }, active: [start], note: 'The tree starts at node ' + start + ' (key 0). All other keys are "inf".' }));
    for (let c = 0; c < n; c++) {
      let u = -1;
      for (let i = 0; i < n; i++) if (!inT[i] && (u === -1 || key[i] < key[u])) u = i;
      r.push('pick', S({ vars: { u, 'key[u]': show(key[u]), total, key: dv(key) }, active: [u], note: 'Pick the node outside the tree with the smallest key: node ' + u + ' (key ' + show(key[u]) + ').' }));
      if (key[u] === Infinity) {
        r.push('disconnected', S({ vars: { u, total }, active: [], note: 'Its key is "inf": the remaining nodes cannot be reached, so the graph is disconnected. Stop with a spanning tree of the start component.' }));
        break;
      }
      inT[u] = true;
      added.push(u);
      total += key[u];
      if (parent[u] >= 0) tree.push([parent[u], u]);
      r.push('add', S({
        vars: { u, total, key: dv(key) }, active: parent[u] >= 0 ? [parent[u], u] : [u], edges: parent[u] >= 0 ? [[parent[u], u]] : [],
        note: parent[u] >= 0 ? 'Add node ' + u + ' to the tree using edge ' + parent[u] + '-' + u + ' (weight ' + key[u] + '). Total weight = ' + total + '.' : 'Add the start node. Total weight = ' + total + '.',
      }));
      for (let v = 0; v < n; v++) {
        if (!adj[u][v] || inT[v]) continue;
        const better = adj[u][v] < key[v];
        r.push('check', S({
          vars: { u, v, w: adj[u][v], 'key[v]': show(key[v]), total }, active: [u, v], edges: [[u, v]],
          note: 'Edge ' + u + '-' + v + ' (weight ' + adj[u][v] + ') vs key[' + v + '] = ' + show(key[v]) + ': ' + (better ? 'cheaper, so update.' : 'not cheaper.'),
        }));
        if (better) {
          key[v] = adj[u][v];
          parent[v] = u;
          r.push('update', S({ vars: { u, v, w: adj[u][v], 'key[v]': key[v], total }, active: [u, v], edges: [[u, v]], note: 'key[' + v + '] = ' + key[v] + ' and parent[' + v + '] = ' + u + '.' }));
        }
      }
    }
    r.push('done', S({ vars: { total }, active: [], note: 'Minimum spanning tree weight = ' + total + ' using ' + tree.length + ' edge' + (tree.length === 1 ? '' : 's') + ': ' + (tree.map((e) => e[0] + '-' + e[1]).join(', ') || 'none') + '.' }));
    return r.steps;
  },
};

export default [bellmanFord, floyd, prim];
