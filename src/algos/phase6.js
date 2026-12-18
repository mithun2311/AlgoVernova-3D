import { createRecorder } from '../engine/recorder.js';
import { adjMatrix, buildGraph, mat, nodeLabels } from '../engine/graphs.js';
import '../engine/kinds4.js';

const sample = '6 | 0-1, 0-2, 1-3, 1-4, 2-4, 3-5, 4-5 | 0';
const lines = (c, java, py) => ({ c, java, py });

// The snippets use an adjacency matrix. Keep each step independent of subsequent mutations.
function traversal({ n, edges, directed }, title) {
  const graph = buildGraph(n, edges, directed);
  const adj = adjMatrix(n, edges, directed);
  const { push, steps } = createRecorder();
  const visited = [];
  const treeEdges = [];
  function record(mark, note, vars, rows, active = []) {
    push(mark, {
      graph, visited, treeEdges, active, note, vars,
      edges: active.length === 2 ? [active] : [],
      matrix: mat(title, nodeLabels(n), Object.keys(rows), Object.values(rows)),
    });
  }
  return { adj, visited, treeEdges, record, steps };
}

const iterative = {
  name: 'Iterative DFS (Stack)',
  group: 'Graphs',
  kind: 'graph',
  def: sample,
  hint: 'Keep each unfinished node on a stack. Remember the next neighbour to check so that popping a node resumes its parent exactly where recursion would.',
  code: {
    c: `void dfs(int g[N][N], int n, int s) {
  int stack[N], next[N] = {0}, seen[N] = {0};
  int top = 0;
  stack[0] = s; seen[s] = 1;
  printf("%d ", s);
  while (top >= 0) {
    int u = stack[top];
    if (next[u] == n) {
      top--;
      continue;
    }
    int v = next[u]++;
    if (g[u][v] && !seen[v]) {
      seen[v] = 1;
      stack[++top] = v;
      printf("%d ", v);
    }
  }
}`,
    java: `static void dfs(int[][] g, int s) {
  int n = g.length;
  int[] next = new int[n];
  boolean[] seen = new boolean[n];
  Deque<Integer> stack = new ArrayDeque<>();
  stack.push(s); seen[s] = true;
  System.out.println(s);
  while (!stack.isEmpty()) {
    int u = stack.peek();
    if (next[u] == n) {
      stack.pop();
      continue;
    }
    int v = next[u]++;
    if (g[u][v] != 0 && !seen[v]) {
      seen[v] = true;
      stack.push(v);
      System.out.println(v);
    }
  }
}`,
    py: `def dfs(g, s):
    n = len(g)
    pos = [0] * n
    seen = {s}
    stack, order = [s], [s]
    while stack:
        u = stack[-1]
        if pos[u] == n:
            stack.pop()
            continue
        v = pos[u]
        pos[u] += 1
        if g[u][v] and v not in seen:
            seen.add(v)
            stack.append(v)
            order.append(v)
    return order`,
  },
  marks: {
    init: lines(4, 6, 5), check: lines(13, 15, 13), push: lines(15, 17, 15),
    pop: lines(9, 11, 9), done: lines(19, 21, 17),
  },
  run(input) {
    const { n, start } = input;
    const { adj, visited, record, treeEdges, steps } = traversal(input, 'DFS stack traversal');
    const stack = [start];
    const next = Array(n).fill(0);
    const seen = Array(n).fill(false);
    const show = (mark, note, ...active) => record(mark, note,
      { stack: [...stack], order: [...visited] }, { visited: seen.map(Number), next }, active);
    visited.push(start);
    seen[start] = true;
    show('init', 'Visit ' + start + ' and push it onto the stack.', start);
    while (stack.length) {
      const u = stack.at(-1);
      if (next[u] === n) {
        stack.pop();
        show('pop', 'All neighbours checked. Pop ' + u + ' from the stack.', u);
        continue;
      }
      const v = next[u]++;
      if (!adj[u][v]) continue;
      show('check', 'Check neighbour ' + v + (seen[v] ? '. Already visited, so skip it.' : '. It is unvisited.'), u, v);
      if (seen[v]) continue;
      stack.push(v);
      visited.push(v);
      treeEdges.push([u, v]);
      seen[v] = true;
      show('push', 'Push ' + v + ' and explore it before returning to ' + u + '.', v);
    }
    show('done', 'Stack empty. Visit order is ' + visited.join(' → ') + '.');
    return steps;
  },
};

const components = {
  name: 'Connected Components (BFS)',
  group: 'Graphs',
  kind: 'graph',
  def: '7 | 0-1, 0-2, 1-2, 3-4, 4-5 | 0',
  hint: 'Run BFS from the start node. When the queue empties, restart at the next unassigned node, wrapping around to zero. Isolated nodes count as components.',
  code: {
    c: `int components(int g[N][N], int n, int s) {
  int id[N] = {0}, q[N], count = 0;
  for (int i = 0; i < n; i++) {
    int r = (s + i) % n;
    if (id[r]) continue;
    int head = 0, tail = 0;
    id[r] = ++count; q[tail++] = r;
    while (head < tail) {
      int u = q[head++];
      for (int v = 0; v < n; v++) {
        if (g[u][v] && !id[v]) {
          id[v] = count; q[tail++] = v;
        }
      }
    }
  }
  return count;
}`,
    java: `static int components(int[][] g, int s) {
  int n = g.length, count = 0;
  int[] id = new int[n];
  Queue<Integer> q = new ArrayDeque<>();
  for (int i = 0; i < n; i++) {
    int r = (s + i) % n;
    if (id[r] != 0) continue;
    id[r] = ++count; q.add(r);
    while (!q.isEmpty()) {
      int u = q.remove();
      for (int v = 0; v < n; v++) {
        if (g[u][v] != 0 && id[v] == 0) {
          id[v] = count; q.add(v);
        }
      }
    }
  }
  return count;
}`,
    py: `from collections import deque

def components(g, s):
    n, count = len(g), 0
    ids = [0] * n
    for i in range(n):
        r = (s + i) % n
        if ids[r]:
            continue
        count += 1
        ids[r] = count
        q = deque([r])
        while q:
            u = q.popleft()
            for v in range(n):
                if g[u][v] and not ids[v]:
                    ids[v] = count
                    q.append(v)
    return count`,
  },
  marks: {
    component: lines(7, 8, 12), pop: lines(9, 10, 14),
    discover: lines(12, 13, 18), done: lines(17, 18, 19),
  },
  run(input) {
    const { n, start } = input;
    const { adj, visited, record, treeEdges, steps } = traversal(input, 'Component membership');
    const ids = Array(n).fill(0);
    const queue = [];
    let count = 0;
    const show = (mark, note, ...active) => record(mark, note,
      { count, queue: [...queue], ids: [...ids] }, { component: ids.map(id => id || '–') }, active);
    for (let i = 0; i < n; i++) {
      const root = (start + i) % n;
      if (ids[root]) continue;
      ids[root] = ++count;
      queue.push(root);
      visited.push(root);
      show('component', 'Start component ' + count + ' at node ' + root + '.', root);
      while (queue.length) {
        const u = queue.shift();
        show('pop', 'Remove ' + u + ' from the queue and check its neighbours.', u);
        for (let v = 0; v < n; v++) {
          if (!adj[u][v] || ids[v]) continue;
          ids[v] = count;
          queue.push(v);
          visited.push(v);
          treeEdges.push([u, v]);
          show('discover', 'Node ' + v + ' belongs to component ' + count + ' through ' + u + '.', u, v);
        }
      }
    }
    show('done', count === 1 ? 'All nodes are connected.' : 'Found ' + count + ' connected components.');
    return steps;
  },
};

const bipartite = {
  name: 'Bipartite Check (BFS)',
  group: 'Graphs',
  kind: 'graph',
  def: sample,
  hint: 'Give each neighbour the opposite colour. Repeat across every component. An edge joining two nodes of the same colour proves the graph has an odd cycle.',
  presets: [
    { label: 'Even cycle', value: '4 | 0-1, 1-2, 2-3, 3-0' },
    { label: 'Odd cycle', value: '5 | 0-1, 1-2, 2-3, 3-4, 4-0' },
    { label: 'Disconnected', value: '6 | 0-1, 1-2, 3-4, 4-5, 5-3' },
  ],
  code: {
    c: `int bipartite(int g[N][N], int n, int s) {
  int color[N] = {0}, q[N];
  for (int i = 0; i < n; i++) {
    int r = (s + i) % n;
    if (color[r]) continue;
    int head = 0, tail = 0;
    color[r] = 1; q[tail++] = r;
    while (head < tail) {
      int u = q[head++];
      for (int v = 0; v < n; v++) {
        if (!g[u][v]) continue;
        if (!color[v]) {
          color[v] = 3 - color[u];
          q[tail++] = v;
        } else if (color[v] == color[u]) {
          return 0;
        }
      }
    }
  }
  return 1;
}`,
    java: `static boolean bipartite(int[][] g, int s) {
  int n = g.length;
  int[] color = new int[n];
  Queue<Integer> q = new ArrayDeque<>();
  for (int i = 0; i < n; i++) {
    int r = (s + i) % n;
    if (color[r] != 0) continue;
    color[r] = 1; q.add(r);
    while (!q.isEmpty()) {
      int u = q.remove();
      for (int v = 0; v < n; v++) {
        if (g[u][v] == 0) continue;
        if (color[v] == 0) {
          color[v] = 3 - color[u];
          q.add(v);
        } else if (color[v] == color[u]) {
          return false;
        }
      }
    }
  }
  return true;
}`,
    py: `from collections import deque

def bipartite(g, s):
    n = len(g)
    color = [0] * n
    for i in range(n):
        r = (s + i) % n
        if color[r]:
            continue
        color[r] = 1
        q = deque([r])
        while q:
            u = q.popleft()
            for v in range(n):
                if not g[u][v]:
                    continue
                if not color[v]:
                    color[v] = 3 - color[u]
                    q.append(v)
                elif color[v] == color[u]:
                    return False
    return True`,
  },
  marks: {
    seed: lines(7, 8, 11), pop: lines(9, 10, 13), color: lines(13, 14, 18),
    check: lines(15, 16, 20), conflict: lines(16, 17, 21), done: lines(21, 22, 22),
  },
  run(input) {
    const { n, start } = input;
    const { adj, visited, record, treeEdges, steps } = traversal(input, 'Two-colour assignment');
    const color = Array(n).fill(0);
    const queue = [];
    const show = (mark, note, ...active) => {
      const vars = { queue: [...queue], color: [...color] };
      if (mark === 'done' || mark === 'conflict') vars.bipartite = mark === 'done';
      record(mark, note, vars, { color: color.map(c => c || '–') }, active);
    };
    for (let i = 0; i < n; i++) {
      const root = (start + i) % n;
      if (color[root]) continue;
      color[root] = 1;
      visited.push(root);
      queue.push(root);
      show('seed', 'Start a new component with node ' + root + ' in group 1.', root);
      while (queue.length) {
        const u = queue.shift();
        show('pop', 'Check the neighbours of node ' + u + ' in group ' + color[u] + '.', u);
        for (let v = 0; v < n; v++) {
          if (!adj[u][v]) continue;
          if (!color[v]) {
            color[v] = 3 - color[u];
            treeEdges.push([u, v]);
            visited.push(v);
            queue.push(v);
            show('color', 'Give node ' + v + ' the opposite colour, group ' + color[v] + '.', u, v);
          } else if (color[v] === color[u]) {
            show('conflict', 'Nodes ' + u + ' and ' + v + ' share a colour and an edge. This graph is not bipartite.', u, v);
            return steps;
          } else {
            show('check', 'The endpoints have different colours. Continue.', u, v);
          }
        }
      }
    }
    show('done', 'The graph is bipartite. Every edge connects the two groups.');
    return steps;
  },
};

const topo = {
  name: 'Topological Sort (Kahn’s Algorithm)',
  group: 'Graphs',
  kind: 'dag',
  def: '6 | 0-2, 1-2, 1-3, 2-4, 3-4, 4-5',
  hint: 'Queue all nodes with no incoming edges. Output one at a time and subtract its outgoing edges from the remaining indegrees. If the queue empties too early, a cycle blocks the ordering.',
  code: {
    c: `int topo(int g[N][N], int n, int order[]) {
  int deg[N] = {0}, head = 0, tail = 0;
  for (int u = 0; u < n; u++)
    for (int v = 0; v < n; v++)
      if (g[u][v]) deg[v]++;
  for (int u = 0; u < n; u++)
    if (!deg[u]) order[tail++] = u;
  while (head < tail) {
    int u = order[head++];
    for (int v = 0; v < n; v++) {
      if (!g[u][v]) continue;
      deg[v]--;
      if (!deg[v]) order[tail++] = v;
    }
  }
  return head == n;
}`,
    java: `static List<Integer> topo(int[][] g) {
  int n = g.length;
  int[] deg = new int[n];
  Queue<Integer> q = new ArrayDeque<>();
  List<Integer> order = new ArrayList<>();
  for (int[] row : g)
    for (int v = 0; v < n; v++)
      if (row[v] != 0) deg[v]++;
  for (int u = 0; u < n; u++)
    if (deg[u] == 0) q.add(u);
  while (!q.isEmpty()) {
    int u = q.remove();
    order.add(u);
    for (int v = 0; v < n; v++) {
      if (g[u][v] == 0) continue;
      deg[v]--;
      if (deg[v] == 0) q.add(v);
    }
  }
  return order.size() == n ? order : null;
}`,
    py: `from collections import deque

def topo(g):
    n = len(g)
    deg = [0] * n
    for row in g:
        for v in range(n):
            if row[v]:
                deg[v] += 1
    q = deque(u for u in range(n) if not deg[u])
    order = []
    while q:
        u = q.popleft()
        order.append(u)
        for v in range(n):
            if not g[u][v]:
                continue
            deg[v] -= 1
            if not deg[v]:
                q.append(v)
    return order if len(order) == n else None`,
  },
  marks: {
    init: lines(7, 10, 10), output: lines(9, 13, 14), decrement: lines(12, 16, 18),
    enqueue: lines(13, 17, 20), done: lines(16, 20, 21), cycle: lines(16, 20, 21),
  },
  run(input) {
    const { n, edges } = input;
    const { adj, visited, record, treeEdges, steps } = traversal(input, 'Remaining dependencies');
    const deg = Array(n).fill(0);
    for (const { v } of edges) deg[v]++;
    const queue = [];
    for (let u = 0; u < n; u++) if (!deg[u]) queue.push(u);
    const show = (mark, note, ...active) => record(mark, note,
      { queue: [...queue], order: [...visited], indegree: [...deg] }, { indegree: deg }, active);
    show('init', 'Count incoming edges and queue every node with indegree zero.');
    while (queue.length) {
      const u = queue.shift();
      visited.push(u);
      show('output', 'Append node ' + u + ' to the output order.', u);
      for (let v = 0; v < n; v++) {
        if (!adj[u][v]) continue;
        deg[v]--;
        treeEdges.push([u, v]);
        show('decrement', 'Remove ' + u + ' → ' + v + '. Node ' + v + ' now has indegree ' + deg[v] + '.', u, v);
        if (!deg[v]) {
          queue.push(v);
          show('enqueue', 'Node ' + v + ' has no remaining dependencies. Enqueue it.', v);
        }
      }
    }
    if (visited.length === n) show('done', 'Topological order is ' + visited.join(' → ') + '.');
    else show('cycle', 'A directed cycle blocks the remaining nodes. No topological order exists.');
    return steps;
  },
};

export default [iterative, components, bipartite, topo];
