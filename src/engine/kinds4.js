// Phase 4 input kinds.
//
// Graph text format (nodes are numbered 0 .. n-1):
//     nodes | edges | start
//     5 | 0-1:4, 0-2:1, 2-1:2, 1-3:1 | 0
//   - an edge is u-v or u-v:weight, separated by commas
//   - "start" is optional (default 0)
// Kinds:
//   graph      undirected, weights optional (1..999), shown only if given     -> BFS, DFS
//   graphW     undirected, weights default to 1 (1..999)                      -> Dijkstra, Prim, Kruskal
//   graphDW    DIRECTED, weights default to 1, may be negative (-99..99)      -> Bellman-Ford, Floyd-Warshall
//   knapsack   weights | values | capacity
// Parsed graph shape: { n, edges:[{u,v,w}], start, directed }
import { registerInputKind, InputError, parseIntList, parseInteger } from './input.js';

const MAX_NODES = 8;
const MAX_EDGES = 20;

function parseGraph(text, o) {
  const raw = String(text == null ? '' : text).trim();
  const example = o.directed ? '4 | 0-1:3, 1-2:-2, 2-3:1 | 0' : '4 | 0-1:3, 1-2:5, 2-3:1 | 0';
  if (!raw) throw new InputError('The graph is empty. Use the format "nodes | edges | start", for example ' + example + '.');
  const parts = raw.split('|').map((s) => s.trim());
  if (parts.length < 2 || parts.length > 3) {
    throw new InputError('Use the format "nodes | edges | start" with bars between the parts, for example ' + example + '. The start part is optional.');
  }
  const n = parseInteger(parts[0], { lo: 2, hi: MAX_NODES, label: 'number of nodes' });
  if (parts[1] === '') throw new InputError('The edge list is empty. Add at least one edge such as 0-1' + (o.defaultWeight ? ':4' : '') + '.');
  const items = parts[1].split(',').map((s) => s.trim());
  const edges = [];
  const seen = new Set();
  items.forEach((tok, i) => {
    const k = i + 1;
    if (tok === '') throw new InputError('Edge ' + k + ' is empty. Check for a doubled or trailing comma.');
    const m = tok.match(/^(\d+)\s*-\s*(\d+)(?:\s*:\s*([-+]?\d+))?$/);
    if (!m) throw new InputError('Edge ' + k + ' ("' + tok + '") is not understood. Write it as u-v or u-v:weight, for example 0-1:4.');
    const u = parseInt(m[1], 10);
    const v = parseInt(m[2], 10);
    if (u >= n || v >= n) throw new InputError('Edge ' + k + ' ("' + tok + '") uses node ' + Math.max(u, v) + ', but with ' + n + ' nodes they are numbered 0 to ' + (n - 1) + '.');
    if (u === v) throw new InputError('Edge ' + k + ' ("' + tok + '") joins a node to itself. Self-loops are not supported.');
    let w = o.defaultWeight;
    if (m[3] !== undefined) {
      w = parseInt(m[3], 10);
      if (w < o.wmin || w > o.wmax) throw new InputError('Edge ' + k + ' ("' + tok + '"): the weight ' + w + ' must be between ' + o.wmin + ' and ' + o.wmax + '.');
      if (w === 0 && o.directed === false) throw new InputError('Edge ' + k + ' ("' + tok + '"): the weight must not be 0.');
    }
    const key = o.directed ? u + '>' + v : Math.min(u, v) + '-' + Math.max(u, v);
    if (seen.has(key)) throw new InputError('Edge ' + k + ' ("' + tok + '") repeats an edge you already gave' + (o.directed ? '' : ' (edges here are undirected, so 0-1 and 1-0 are the same edge)') + '.');
    seen.add(key);
    edges.push({ u, v, w });
  });
  if (edges.length > MAX_EDGES) throw new InputError('Use at most ' + MAX_EDGES + ' edges so the picture stays readable (you gave ' + edges.length + ').');
  let start = 0;
  if (parts.length === 3 && parts[2] !== '') start = parseInteger(parts[2], { lo: 0, hi: n - 1, label: 'start node' });
  return { n, edges, start, directed: o.directed };
}

const rnd = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));

function randomGraph({ directed, weighted }) {
  const n = rnd(5, 6);
  const pairs = [];
  const seen = new Set();
  const add = (u, v) => {
    const key = directed ? u + '>' + v : Math.min(u, v) + '-' + Math.max(u, v);
    if (u === v || seen.has(key)) return false;
    seen.add(key);
    pairs.push([u, v]);
    return true;
  };
  for (let i = 1; i < n; i++) add(rnd(0, i - 1), i); // spanning tree, everything reachable from 0
  const extra = rnd(2, 4);
  for (let t = 0, tries = 0; t < extra && tries < 40; tries++) if (add(rnd(0, n - 1), rnd(0, n - 1))) t++;
  const text = pairs.map(([u, v]) => u + '-' + v + (weighted ? ':' + rnd(1, 9) : '')).join(', ');
  return n + ' | ' + text + ' | 0';
}

registerInputKind('graph', {
  label: 'Graph',
  placeholder: '6 | 0-1, 0-2, 1-3, 1-4, 2-4, 3-5, 4-5 | 0',
  help: 'nodes | edges | start. Nodes are 0 to n-1 (2 to 8 nodes). Edges are u-v, comma separated (weights optional, as u-v:w). Start is optional.',
  parse: (t) => parseGraph(t, { directed: false, defaultWeight: undefined, wmin: 1, wmax: 999 }),
  random: () => randomGraph({ directed: false, weighted: false }),
  presets: [
    { label: 'Sample graph', value: '6 | 0-1, 0-2, 1-3, 1-4, 2-4, 3-5, 4-5 | 0' },
    { label: 'Tree', value: '7 | 0-1, 0-2, 1-3, 1-4, 2-5, 2-6 | 0' },
    { label: 'Two parts', value: '6 | 0-1, 1-2, 0-2, 3-4, 4-5 | 0' },
  ],
});

registerInputKind('dag', {
  label: 'Directed graph',
  placeholder: '5 | 0-2, 1-2, 2-3, 2-4',
  help: 'Enter 2–8 nodes and directed edges separated by a bar. Each u-v points from u to v. All nodes are considered.',
  parse: (text) => {
    if (String(text).split('|').length > 2) {
      throw new InputError('Topological sorting uses all nodes. Enter nodes | edges without a start node.');
    }
    if (String(text).includes(':')) throw new InputError('Use unweighted edges like 0-1 for topological sorting.');
    return parseGraph(text, { directed: true });
  },
  random: () => randomGraph({ directed: true, weighted: false }).replace(/ \| 0$/, ''),
  presets: [
    { label: 'Dependencies', value: '6 | 0-2, 1-2, 1-3, 2-4, 3-4, 4-5' },
    { label: 'Cycle', value: '4 | 0-1, 1-2, 2-3, 3-1' },
    { label: 'Independent tasks', value: '6 | 0-1, 2-3, 3-4' },
  ],
});

registerInputKind('graphW', {
  label: 'Weighted graph (undirected)',
  placeholder: '5 | 0-1:4, 0-2:1, 2-1:2, 1-3:1, 2-3:5, 3-4:3 | 0',
  help: 'nodes | edges | start. Edges are u-v:weight with weights 1 to 999 (no weight means 1). Nodes are 0 to n-1 (2 to 8 nodes).',
  parse: (t) => parseGraph(t, { directed: false, defaultWeight: 1, wmin: 1, wmax: 999 }),
  random: () => randomGraph({ directed: false, weighted: true }),
  presets: [
    { label: 'Small', value: '5 | 0-1:4, 0-2:1, 2-1:2, 1-3:1, 2-3:5, 3-4:3 | 0' },
    { label: 'Classic', value: '6 | 0-1:7, 0-2:9, 0-5:14, 1-2:10, 1-3:15, 2-3:11, 2-5:2, 3-4:6, 4-5:9 | 0' },
    { label: 'Disconnected', value: '6 | 0-1:2, 1-2:3, 0-2:6, 3-4:1, 4-5:4 | 0' },
  ],
});

registerInputKind('graphDW', {
  label: 'Weighted graph (directed)',
  placeholder: '5 | 0-1:6, 0-2:7, 1-2:8, 1-3:5, 1-4:-4, 2-3:-3, 2-4:9, 3-1:-2, 4-3:7 | 0',
  help: 'nodes | edges | start. Edges are DIRECTED u-v:weight, from u to v, with weights -99 to 99 (negatives allowed). Start is optional.',
  parse: (t) => parseGraph(t, { directed: true, defaultWeight: 1, wmin: -99, wmax: 99 }),
  random: () => randomGraph({ directed: true, weighted: true }),
  presets: [
    { label: 'Negative edges', value: '5 | 0-1:6, 0-2:7, 1-2:8, 1-3:5, 1-4:-4, 2-3:-3, 2-4:9, 3-1:-2, 4-3:7 | 0' },
    { label: 'Negative cycle', value: '4 | 0-1:1, 1-2:-1, 2-3:-1, 3-1:-1 | 0' },
    { label: 'All positive', value: '5 | 0-1:3, 0-2:8, 1-2:2, 1-3:5, 2-4:1, 3-4:4 | 0' },
  ],
});

registerInputKind('knapsack', {
  label: 'Knapsack',
  placeholder: '1, 3, 4, 5 | 1, 4, 5, 7 | 7',
  help: 'weights | values | capacity. Up to 6 items, weights 1 to 20, values 0 to 99, capacity 1 to 20. Example: 1, 3, 4, 5 | 1, 4, 5, 7 | 7',
  parse: (text) => {
    const parts = String(text == null ? '' : text).split('|');
    if (parts.length !== 3) throw new InputError('Use the format "weights | values | capacity", for example 1, 3, 4, 5 | 1, 4, 5, 7 | 7.');
    const w = parseIntList(parts[0], { min: 1, max: 6, lo: 1, hi: 20, label: 'weights list' });
    const v = parseIntList(parts[1], { min: 1, max: 6, lo: 0, hi: 99, label: 'values list' });
    if (w.length !== v.length) throw new InputError('There are ' + w.length + ' weights but ' + v.length + ' values. Each item needs one weight and one value.');
    const cap = parseInteger(parts[2], { lo: 1, hi: 20, label: 'capacity' });
    return { w, v, cap };
  },
  random: () => {
    const n = rnd(3, 5);
    const w = Array.from({ length: n }, () => rnd(1, 8));
    const v = Array.from({ length: n }, () => rnd(1, 20));
    return w.join(', ') + ' | ' + v.join(', ') + ' | ' + rnd(6, 15);
  },
  presets: [
    { label: 'Classic', value: '1, 3, 4, 5 | 1, 4, 5, 7 | 7' },
    { label: 'Greedy fails', value: '2, 4, 6 | 30, 50, 60 | 10' },
    { label: 'Nothing fits', value: '5, 6 | 10, 20 | 4' },
  ],
});
