// Phase 4 (part 1): BFS, DFS, Dijkstra.
// In the C / Java / Python code, g is an adjacency matrix (g[u][v] != 0 means an edge, the
// value is its weight), N is the maximum node count and INF is a huge number.
import { createRecorder } from '../engine/recorder.js';
import { buildGraph, adjMatrix, nodeLabels, mat, show } from '../engine/graphs.js';
import '../engine/kinds4.js';

const L = (lines) => lines.join('\n');
const dv = (a) => a.map(show);
const treeFromPrev = (prev) => prev.map((p, v) => (p >= 0 ? [p, v] : null)).filter(Boolean);

/* ---------------------------------------------------------------- BFS */
const bfs = {
  name: 'BFS (Breadth-First Search)',
  kind: 'graph',
  group: 'Graphs',
  def: '6 | 0-1, 0-2, 1-3, 1-4, 2-4, 3-5, 4-5 | 0',
  hint: 'Explore level by level with a queue: take the node at the front, discover all its undiscovered neighbours (distance + 1) and put them at the back. Gives fewest-edges distances in an unweighted graph. Neighbours are scanned in increasing node number.',
  code: {
    c: L([
      'void bfs(int g[N][N], int n, int s) {',
      '  int dist[N], q[N], head = 0, tail = 0;',
      '  for (int i = 0; i < n; i++) dist[i] = -1;',
      '  dist[s] = 0; q[tail++] = s;',
      '  while (head < tail) {',
      '    int u = q[head++];',
      '    for (int v = 0; v < n; v++) {',
      '      if (g[u][v] && dist[v] == -1) {',
      '        dist[v] = dist[u] + 1;',
      '        q[tail++] = v;',
      '      }',
      '    }',
      '  }',
      '}',
    ]),
    java: L([
      'static void bfs(int[][] g, int s) {',
      '  int n = g.length;',
      '  int[] dist = new int[n]; Arrays.fill(dist, -1);',
      '  Queue<Integer> q = new ArrayDeque<>();',
      '  dist[s] = 0; q.add(s);',
      '  while (!q.isEmpty()) {',
      '    int u = q.poll();',
      '    for (int v = 0; v < n; v++) {',
      '      if (g[u][v] != 0 && dist[v] == -1) {',
      '        dist[v] = dist[u] + 1;',
      '        q.add(v);',
      '      }',
      '    }',
      '  }',
      '}',
    ]),
    py: L([
      'from collections import deque',
      '',
      'def bfs(g, s):',
      '    n = len(g)',
      '    dist = [-1] * n',
      '    dist[s] = 0',
      '    q = deque([s])',
      '    while q:',
      '        u = q.popleft()',
      '        for v in range(n):',
      '            if g[u][v] and dist[v] == -1:',
      '                dist[v] = dist[u] + 1',
      '                q.append(v)',
      '    return dist',
    ]),
  },
  marks: {
    init: { c: 4, java: 5, py: 7 },
    pop: { c: 6, java: 7, py: 9 },
    scan: { c: 8, java: 9, py: 11 },
    visit: { c: 9, java: 10, py: 12 },
    enqueue: { c: 10, java: 11, py: 13 },
    done: { c: 14, java: 15, py: 14 },
  },
  run({ n, edges, start }) {
    const g = buildGraph(n, edges, false);
    const adj = adjMatrix(n, edges, false);
    const dist = new Array(n).fill(-1);
    const parent = new Array(n).fill(-1);
    const q = [];
    const tree = [];
    const found = [];
    const r = createRecorder();
    const S = (extra) => {
      const labels = {};
      dist.forEach((d, i) => { if (d >= 0) labels[i] = 'd=' + d; });
      return {
        graph: g, visited: [...found], treeEdges: tree.map((e) => [...e]), labels,
        matrix: mat('BFS table', nodeLabels(n), ['dist', 'parent'], [dist.map((d) => (d < 0 ? '-' : d)), parent.map((p) => (p < 0 ? '-' : p))], { corner: 'node' }),
        ...extra,
        vars: { ...extra.vars, order: [...found] },
      };
    };
    dist[start] = 0;
    found.push(start);
    q.push(start);
    r.push('init', S({ vars: { start, queue: [...q] }, active: [start], note: 'Node ' + start + ' is discovered at distance 0 and goes into the queue.' }));
    while (q.length) {
      const u = q.shift();
      r.push('pop', S({ vars: { u, queue: [...q] }, active: [u], note: 'Take ' + u + ' from the front of the queue and look at its neighbours.' }));
      for (let v = 0; v < n; v++) {
        if (!adj[u][v]) continue;
        const fresh = dist[v] === -1;
        r.push('scan', S({
          vars: { u, v, queue: [...q], 'dist[v]': dist[v] }, active: [u, v], edges: [[u, v]],
          note: 'Neighbour ' + v + ' of ' + u + ': ' + (fresh ? 'not discovered yet.' : 'already discovered, so skip it.'),
        }));
        if (fresh) {
          dist[v] = dist[u] + 1;
          parent[v] = u;
          found.push(v);
          tree.push([u, v]);
          r.push('visit', S({ vars: { u, v, queue: [...q], 'dist[v]': dist[v] }, active: [u, v], edges: [[u, v]], note: 'dist[' + v + '] = dist[' + u + '] + 1 = ' + dist[v] + '.' }));
          q.push(v);
          r.push('enqueue', S({ vars: { u, v, queue: [...q], 'dist[v]': dist[v] }, active: [u, v], edges: [[u, v]], note: 'Put ' + v + ' at the back of the queue.' }));
        }
      }
    }
    const unreached = dist.map((d, i) => (d < 0 ? i : -1)).filter((i) => i >= 0);
    r.push('done', S({
      vars: { order: [...found], dist: [...dist] }, active: [],
      note: 'Queue empty. Discovery order: ' + found.join(', ') + '.' + (unreached.length ? ' Unreachable from ' + start + ': ' + unreached.join(', ') + ' (dist -1).' : ''),
    }));
    return r.steps;
  },
};

/* ---------------------------------------------------------------- DFS */
const dfs = {
  name: 'DFS (Depth-First Search)',
  kind: 'graph',
  group: 'Graphs',
  def: '6 | 0-1, 0-2, 1-3, 1-4, 2-4, 3-5, 4-5 | 0',
  hint: 'Go as deep as possible before backing up, using recursion (watch the call stack). Mark a node visited, then recurse into each unvisited neighbour in increasing node number. Green edges form the DFS tree.',
  code: {
    c: L([
      'void dfs(int g[N][N], int n, int u, int vis[]) {',
      '  vis[u] = 1;',
      '  printf("%d ", u);',
      '  for (int v = 0; v < n; v++) {',
      '    if (g[u][v] && !vis[v]) {',
      '      dfs(g, n, v, vis);',
      '    }',
      '  }',
      '}',
    ]),
    java: L([
      'static void dfs(int[][] g, int u, boolean[] vis) {',
      '  vis[u] = true;',
      '  System.out.print(u + " ");',
      '  for (int v = 0; v < g.length; v++) {',
      '    if (g[u][v] != 0 && !vis[v]) {',
      '      dfs(g, v, vis);',
      '    }',
      '  }',
      '}',
    ]),
    py: L([
      'def dfs(g, u, vis, order):',
      '    vis[u] = True',
      '    order.append(u)',
      '    for v in range(len(g)):',
      '        if g[u][v] and not vis[v]:',
      '            dfs(g, v, vis, order)',
      '    return order',
    ]),
  },
  marks: {
    visit: { c: 2, java: 2, py: 2 },
    record: { c: 3, java: 3, py: 3 },
    check: { c: 5, java: 5, py: 5 },
    recurse: { c: 6, java: 6, py: 6 },
    return: { c: 9, java: 9, py: 7 },
    done: { c: 9, java: 9, py: 7 },
  },
  run({ n, edges, start }) {
    const g = buildGraph(n, edges, false);
    const adj = adjMatrix(n, edges, false);
    const vis = new Array(n).fill(false);
    const num = new Array(n).fill(-1);
    const order = [];
    const tree = [];
    const stack = [];
    const r = createRecorder();
    const S = (extra) => {
      const labels = {};
      num.forEach((k, i) => { if (k >= 0) labels[i] = '#' + (k + 1); });
      return {
        graph: g, visited: order.filter(() => true), treeEdges: tree.map((e) => [...e]), labels, stack: [...stack],
        matrix: mat('DFS table', nodeLabels(n), ['visit number', 'visited'], [num.map((k) => (k < 0 ? '-' : k + 1)), vis.map((x) => (x ? 'yes' : 'no'))], { corner: 'node' }),
        ...extra,
      };
    };
    function go(u) {
      stack.push('dfs(' + u + ')');
      vis[u] = true;
      num[u] = order.length;
      order.push(u);
      r.push('visit', S({ vars: { u, order: [...order] }, active: [u], note: 'Mark ' + u + ' as visited. It is number ' + order.length + ' in the DFS order.' }));
      r.push('record', S({ vars: { u, order: [...order] }, active: [u], note: 'Add ' + u + ' to the visit order: [' + order.join(', ') + '].' }));
      for (let v = 0; v < n; v++) {
        if (!adj[u][v]) continue;
        const fresh = !vis[v];
        r.push('check', S({
          vars: { u, v, order: [...order] }, active: [u, v], edges: [[u, v]],
          note: 'Neighbour ' + v + ' of ' + u + ': ' + (fresh ? 'not visited, so go deeper.' : 'already visited, so skip it.'),
        }));
        if (fresh) {
          tree.push([u, v]);
          r.push('recurse', S({ vars: { u, v, order: [...order] }, active: [u, v], edges: [[u, v]], note: 'Call dfs(' + v + ') from ' + u + '.' }));
          go(v);
        }
      }
      r.push('return', S({ vars: { u, order: [...order] }, active: [u], note: 'dfs(' + u + ') has looked at every neighbour, so it returns to its caller.' }));
      stack.pop();
    }
    go(start);
    const unreached = vis.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0);
    r.push('done', S({
      vars: { order: [...order] }, active: [],
      note: 'DFS visit order: ' + order.join(', ') + '.' + (unreached.length ? ' Not reachable from ' + start + ': ' + unreached.join(', ') + '.' : ''),
    }));
    return r.steps;
  },
};

/* ---------------------------------------------------------------- Dijkstra */
const dijkstra = {
  name: 'Dijkstra (shortest paths)',
  kind: 'graphW',
  group: 'Graphs',
  def: '5 | 0-1:4, 0-2:1, 2-1:2, 1-3:1, 2-3:5, 3-4:3 | 0',
  hint: 'Repeatedly settle the unfinished node with the smallest known distance, then try to improve (relax) the distance of its neighbours. Needs non-negative weights. Numbers under the nodes are the current distances; green edges are the shortest-path tree so far.',
  code: {
    c: L([
      'void dijkstra(int g[N][N], int n, int s) {',
      '  int dist[N], done[N] = {0};',
      '  for (int i = 0; i < n; i++) dist[i] = INF;',
      '  dist[s] = 0;',
      '  for (int c = 0; c < n; c++) {',
      '    int u = -1;',
      '    for (int i = 0; i < n; i++)',
      '      if (!done[i] && (u == -1 || dist[i] < dist[u])) u = i;',
      '    if (dist[u] == INF) break;',
      '    done[u] = 1;',
      '    for (int v = 0; v < n; v++) {',
      '      if (g[u][v] && dist[u] + g[u][v] < dist[v]) {',
      '        dist[v] = dist[u] + g[u][v];',
      '      }',
      '    }',
      '  }',
      '}',
    ]),
    java: L([
      'static void dijkstra(int[][] g, int s) {',
      '  int n = g.length; int[] dist = new int[n]; boolean[] done = new boolean[n];',
      '  Arrays.fill(dist, INF);',
      '  dist[s] = 0;',
      '  for (int c = 0; c < n; c++) {',
      '    int u = -1;',
      '    for (int i = 0; i < n; i++)',
      '      if (!done[i] && (u == -1 || dist[i] < dist[u])) u = i;',
      '    if (dist[u] == INF) break;',
      '    done[u] = true;',
      '    for (int v = 0; v < n; v++) {',
      '      if (g[u][v] != 0 && dist[u] + g[u][v] < dist[v]) {',
      '        dist[v] = dist[u] + g[u][v];',
      '      }',
      '    }',
      '  }',
      '}',
    ]),
    py: L([
      'def dijkstra(g, s):',
      '    n = len(g)',
      '    dist = [INF] * n',
      '    dist[s] = 0',
      '    done = [False] * n',
      '    for _ in range(n):',
      '        u = min((i for i in range(n) if not done[i]), key=lambda i: dist[i])',
      '        if dist[u] == INF:',
      '            break',
      '        done[u] = True',
      '        for v in range(n):',
      '            if g[u][v] and dist[u] + g[u][v] < dist[v]:',
      '                dist[v] = dist[u] + g[u][v]',
      '    return dist',
    ]),
  },
  marks: {
    init: { c: 4, java: 4, py: 4 },
    pick: { c: 8, java: 8, py: 7 },
    unreachable: { c: 9, java: 9, py: 8 },
    settle: { c: 10, java: 10, py: 10 },
    check: { c: 12, java: 12, py: 12 },
    update: { c: 13, java: 13, py: 13 },
    done: { c: 17, java: 17, py: 14 },
  },
  run({ n, edges, start }) {
    const g = buildGraph(n, edges, false);
    const adj = adjMatrix(n, edges, false);
    const dist = new Array(n).fill(Infinity);
    const prev = new Array(n).fill(-1);
    const done = new Array(n).fill(false);
    const settled = [];
    const r = createRecorder();
    const S = (extra) => {
      const labels = {};
      dist.forEach((d, i) => { labels[i] = String(show(d)); });
      return {
        graph: g, visited: [...settled], treeEdges: treeFromPrev(prev), labels,
        matrix: mat('Dijkstra table', nodeLabels(n), ['dist', 'prev', 'settled'], [dv(dist), prev.map((p) => (p < 0 ? '-' : p)), done.map((x) => (x ? 'yes' : 'no'))], { corner: 'node' }),
        ...extra,
      };
    };
    dist[start] = 0;
    r.push('init', S({ vars: { start, dist: dv(dist) }, active: [start], note: 'Distance to the start node ' + start + ' is 0; every other node is "inf" (not reached yet).' }));
    for (let c = 0; c < n; c++) {
      let u = -1;
      for (let i = 0; i < n; i++) if (!done[i] && (u === -1 || dist[i] < dist[u])) u = i;
      r.push('pick', S({ vars: { u, 'dist[u]': show(dist[u]), dist: dv(dist) }, active: [u], note: 'Pick the unfinished node with the smallest distance: node ' + u + ' (distance ' + show(dist[u]) + ').' }));
      if (dist[u] === Infinity) {
        r.push('unreachable', S({ vars: { u, dist: dv(dist) }, active: [], note: 'Its distance is "inf": every remaining node is unreachable from ' + start + ', so stop.' }));
        break;
      }
      done[u] = true;
      settled.push(u);
      r.push('settle', S({ vars: { u, 'dist[u]': dist[u], dist: dv(dist) }, active: [u], note: 'Node ' + u + ' is settled: ' + dist[u] + ' is its final shortest distance.' }));
      for (let v = 0; v < n; v++) {
        if (!adj[u][v]) continue;
        const cand = dist[u] + adj[u][v];
        const better = cand < dist[v];
        r.push('check', S({
          vars: { u, v, w: adj[u][v], 'dist[u]+w': cand, 'dist[v]': show(dist[v]) }, active: [u, v], edges: [[u, v]],
          note: 'Edge ' + u + '-' + v + ' (weight ' + adj[u][v] + '): ' + dist[u] + ' + ' + adj[u][v] + ' = ' + cand + (better ? ' is less than ' : ' is not less than ') + show(dist[v]) + (better ? ', so improve it.' : ', so keep the old distance.'),
        }));
        if (better) {
          dist[v] = cand;
          prev[v] = u;
          r.push('update', S({ vars: { u, v, w: adj[u][v], 'dist[v]': dist[v] }, active: [u, v], edges: [[u, v]], note: 'dist[' + v + '] = ' + cand + ' (reached through node ' + u + ').' }));
        }
      }
    }
    r.push('done', S({ vars: { dist: dv(dist) }, active: [], note: 'Shortest distances from ' + start + ': [' + dv(dist).join(', ') + '].' }));
    return r.steps;
  },
};

export default [bfs, dfs, dijkstra];
