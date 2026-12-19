import { listing } from './listing.js';
import { createRecorder } from '../engine/recorder.js';
import { buildGraph, adjMatrix, nodeLabels, mat, show } from '../engine/graphs.js';
import { registerInputKind, getInputKind, parseInteger, InputError } from '../engine/input.js';
import '../engine/kinds4.js';

const sample = '6 | 0-1, 0-2, 1-3, 1-4, 2-4, 3-5, 4-5';
const weightedSample = '5 | 0-1:7, 0-2:3, 2-1:2, 1-3:2, 2-3:3, 3-4:1, 0-4:6';
for (const weighted of [false, true]) {
  const base = getInputKind(weighted ? 'graphW' : 'graph');
  const example = weighted ? weightedSample + ' | 0 | 4' : sample + ' | 0 | 5';
  registerInputKind(weighted ? 'weightedRoute' : 'route', {
    label: weighted ? 'Weighted route' : 'Unweighted route',
    placeholder: example,
    help: 'nodes | edges | source | destination. Use 2–8 nodes and undirected edges ' +
      (weighted ? 'like 0-1:4 with positive weights.' : 'like 0-1. Each edge counts as one hop.'),
    parse(text) {
      const parts = text.split('|');
      if (parts.length !== 4 || !parts[2].trim()) throw new InputError('Enter nodes | edges | source | destination.');
      if (!weighted && parts[1].includes(':')) throw new InputError('Remove weights or select the weighted shortest path.');
      const graph = base.parse(parts.slice(0,3).join('|'));
      const target = parseInteger(parts[3], { lo: 0, hi: graph.n - 1, label: 'destination' });
      return { ...graph, target };
    },
    random() {
      const graph = base.random();
      return graph + ' | ' + (Number(graph.split('|')[0]) - 1);
    },
    presets: [
      { label: 'Sample route', value: example },
      { label: 'Unreachable', value: '5 | 0-1, 1-2, 3-4 | 0 | 4' },
      { label: 'Same node', value: '3 | 0-1, 1-2 | 1 | 1' },
    ],
  });
}

function route(name, weighted, bottleneck = false) {
  const cost = bottleneck ? 'maximum edge weight' : weighted ? 'sum of edge weights' : 'number of hops';
  const formula = weighted ? 'd[u] + g[u][v]' : 'd[u] + 1';
  const candidate = bottleneck
    ? ['d[u] > g[u][v] ? d[u] : g[u][v]', 'Math.max(d[u], g[u][v])', 'max(d[u], g[u][v])']
    : Array(3).fill(formula);
  const kind = weighted ? 'weightedRoute' : 'route';
  return {
    name, kind, group: 'Graphs', def: getInputKind(kind).placeholder,
    hint: 'Minimize the ' + cost + ' from source to destination. Use an output buffer of n + 1 entries in C and Java. Store the predecessor for each improvement and follow those links backwards to recover the route.',
    meta: { time: 'O(V²)', space: 'O(V)', concept: weighted
      ? 'Extending a path cannot lower its cost. The unsettled vertex with minimum cost can therefore be finalized. INF represents infinity.'
      : 'A FIFO queue processes vertices in increasing hop count. The first discovery gives a shortest path. INF represents infinity.' },
    ...listing([
      [null, 'int route(int g[N][N], int n, int s, int t, int path[N+1]) {\n  int d[N], prev[N], used[N] = {0};\n  for (int i=0; i<n; i++) { d[i]=INF; prev[i]=-1; }',
        'static int route(int[][] g, int s, int t, int[] path) {\n  int n=g.length; int[] d=new int[n], prev=new int[n];\n  boolean[] used=new boolean[n];\n  Arrays.fill(d, INF); Arrays.fill(prev, -1);',
        'from collections import deque\ndef route(g, s, t):\n    n, INF = len(g), float("inf")\n    d, prev = [INF]*n, [-1]*n\n    used = [False]*n'],
      ['init', '  d[s]=0;', '  d[s]=0;', '    d[s] = 0'],
      ...(weighted ? [
        [null, '  for (int k=0; k<n; k++) {\n    int u=-1;', '  for (int k=0; k<n; k++) {\n    int u=-1;', '    for _ in range(n):'],
        ['pick', '    for (int i=0; i<n; i++)\n      if (!used[i] && (u<0 || d[i]<d[u])) u=i;', '    for (int i=0; i<n; i++)\n      if (!used[i] && (u<0 || d[i]<d[u])) u=i;', '        u = min((i for i in range(n) if not used[i]), key=lambda i: d[i])'],
        [null, '    if (d[u]==INF) break;\n    used[u]=1;', '    if (d[u]==INF) break;\n    used[u]=true;', '        if d[u] == INF: break\n        used[u] = True'],
      ] : [
        [null, '  int q[N], head=0, tail=0; q[tail++]=s;\n  while (head<tail) {', '  Queue<Integer> q=new ArrayDeque<>(); q.add(s);\n  while (!q.isEmpty()) {', '    q = deque([s])\n    while q:'],
        ['pick', '    int u=q[head++];', '    int u=q.remove();', '        u = q.popleft()'],
      ]),
      [null, '    if (u==t) break;\n    for (int v=0; v<n; v++) {\n      if (!g[u][v]) continue;', '    if (u==t) break;\n    for (int v=0; v<n; v++) {\n      if (g[u][v]==0) continue;', '        if u == t: break\n        for v in range(n):\n            if not g[u][v]: continue'],
      ['check', '      int alt = '+candidate[0]+';', '      int alt = '+candidate[1]+';', '            alt = '+candidate[2]],
      [null, '      if (alt<d[v]) {', '      if (alt<d[v]) {', '            if alt < d[v]:'],
      ['update', '        d[v]=alt; prev[v]=u;', '        d[v]=alt; prev[v]=u;', '                d[v], prev[v] = alt, u'],
      ...(!weighted ? [[null, '        q[tail++]=v;', '        q.add(v);', '                q.append(v)']] : []),
      [null, '      }\n    }\n  }', '      }\n    }\n  }', null],
      ['unreachable', '  if (d[t]==INF) return -1;', '  if (d[t]==INF) return -1;', '    if d[t] == INF: return None'],
      [null, '  int len=0;', '  int len=0;', '    path, v = [], t'],
      ['trace', '  for (int v=t; v!=-1; v=prev[v]) path[len++]=v;', '  for (int v=t; v!=-1; v=prev[v]) path[len++]=v;', '    while v != -1:\n        path.append(v)\n        v = prev[v]'],
      [null, '  for (int i=0; i<len/2; i++) {\n    int x=path[i]; path[i]=path[len-1-i]; path[len-1-i]=x;\n  }\n  path[len]=-1;', '  for (int i=0; i<len/2; i++) {\n    int x=path[i]; path[i]=path[len-1-i]; path[len-1-i]=x;\n  }\n  path[len]=-1;', null],
      ['done', '  return d[t];\n}', '  return d[t];\n}', '    return d[t], path[::-1]'],
    ]),
    run({ n, edges, start, target }) {
      const graph = buildGraph(n, edges, false);
      const g = adjMatrix(n, edges, false);
      const { steps, push } = createRecorder();
      const dist = Array(n).fill(Infinity), prev = Array(n).fill(-1);
      const queue = [start], visited = [], path = [], used = Array(n).fill(false);
      dist[start] = 0;
      const emit = (mark, note, active = [], vars = {}) => {
        const tracing = path.length > 0;
        const treeEdges = tracing ? path.slice(1).map((v,i) => [path[i],v])
          : prev.flatMap((u,v) => u < 0 ? [] : [[u,v]]);
        push(mark, {
          graph, active, treeEdges, note, visited: tracing ? path : visited,
          edges: active.length === 2 ? [active] : [],
          vars: { start, target, ...(!weighted && !tracing ? { queue: [...queue] } : {}), ...vars },
          labels: dist.map(show),
          matrix: mat('Route distances', nodeLabels(n), ['cost','previous'], [dist,prev]),
        });
      };
      emit('init', 'Start at ' + start + ' with cost 0. Find a path to ' + target + '.', [start]);
      while (weighted ? visited.length < n : queue.length) {
        let u = -1;
        if (weighted) {
          for (let i=0; i<n; i++) if (!used[i] && (u<0 || dist[i]<dist[u])) u=i;
        } else u = queue.shift();
        if (dist[u] === Infinity) break;
        used[u] = true;
        visited.push(u);
        emit('pick', 'Finalize node ' + u + ' at cost ' + dist[u] + '.', [u], { u });
        if (u === target) break;
        for (let v=0; v<n; v++) {
          if (!g[u][v]) continue;
          const alt = bottleneck ? Math.max(dist[u],g[u][v]) : dist[u]+g[u][v];
          emit('check', 'Going through ' + u + ' gives node ' + v + ' cost ' + alt + ' versus ' + show(dist[v]) + '.', [u,v], { u,v,alt });
          if (alt >= dist[v]) continue;
          dist[v] = alt;
          prev[v] = u;
          if (!weighted) queue.push(v);
          emit('update', 'Record ' + u + ' as the predecessor of ' + v + '.', [u,v], { u,v,alt });
        }
      }
      if (dist[target] === Infinity) {
        emit('unreachable', 'There is no path from ' + start + ' to ' + target + '.', [], { distance: 'inf', path: [] });
      } else {
        for (let v=target; v!==-1; v=prev[v]) {
          path.unshift(v);
          emit('trace', 'Trace back through node ' + v + '.', [v], { path: [...path] });
        }
        emit('done', path.join(' → ') + ' has minimum ' + cost + ' of ' + dist[target] + '.', [], { distance: dist[target], path });
      }
      return steps;
    },
  };
}

export default [
  route('Shortest Path (BFS)', false),
  route('Weighted Shortest Path (Dijkstra)', true),
  route('Minimax Path (Bottleneck Distance)', true, true),
];
