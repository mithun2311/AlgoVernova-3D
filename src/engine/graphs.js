// Graph helpers shared by the Phase 4 algorithms.
//
// A graph in a step is { nodes:[{id,x,y}], edges:[{u,v,w}], directed, width, height } and is kept
// BY REFERENCE (never modified), so build it once per run with buildGraph().

export const show = (x) => (x === Infinity ? 'inf' : x === -Infinity ? '-inf' : x);

// Nodes on an ellipse, node 0 at the top, going clockwise.
export function circleLayout(n, W = 640, H = 360) {
  const cx = W / 2;
  const cy = H / 2 - 4;
  const rx = 215;
  const ry = 118;
  const nodes = [];
  for (let i = 0; i < n; i++) {
    const ang = -Math.PI / 2 + (2 * Math.PI * i) / n;
    nodes.push({ id: i, x: Math.round((cx + rx * Math.cos(ang)) * 10) / 10, y: Math.round((cy + ry * Math.sin(ang)) * 10) / 10 });
  }
  return nodes;
}

export function buildGraph(n, edges, directed) {
  return {
    nodes: circleLayout(n),
    edges: edges.map((e) => ({ u: e.u, v: e.v, w: e.w })),
    directed: !!directed,
    width: 640,
    height: 360,
  };
}

// Adjacency matrix of weights (missing weight counts as 1, no edge is 0).
export function adjMatrix(n, edges, directed) {
  const g = Array.from({ length: n }, () => new Array(n).fill(0));
  edges.forEach(({ u, v, w }) => {
    const x = w === undefined ? 1 : w;
    g[u][v] = x;
    if (!directed) g[v][u] = x;
  });
  return g;
}

export const nodeLabels = (n) => Array.from({ length: n }, (_, i) => String(i));

// Table for the matrix panel. Numbers and strings only; Infinity is shown as "inf".
//   extra.active  [row, col]    cell being computed (amber)
//   extra.sources [[r,c],...]   cells being read (dashed blue)
export function mat(title, colLabels, rowLabels, rows, extra = {}) {
  return { title, colLabels, rowLabels, rows: rows.map((r) => r.map(show)), ...extra };
}
