import { createRecorder } from '../engine/recorder.js';
import { registerInputKind, parseIntList, InputError } from '../engine/input.js';
import { listing } from './listing.js';

const sample = '8, 4, 12, 2, 6, 10, 14';
registerInputKind('bst', {
  label: 'Tree',
  placeholder: sample,
  help: 'Enter 1–9 distinct integers in insertion order. The first is the root. Smaller keys go left and larger keys go right.',
  parse(text) {
    const arr = parseIntList(text, { max: 9 });
    if (new Set(arr).size !== arr.length) throw new InputError('Each tree key must be unique.');
    return { arr };
  },
  presets: [
    { label: 'Balanced', value: sample },
    { label: 'Uneven', value: '9, 5, 14, 3, 7, 6, 12, 11' },
    { label: 'Skewed', value: '1, 2, 3, 4, 5, 6' },
    { label: 'Single node', value: '42' },
  ],
  random() {
    const keys = new Set();
    while (keys.size < 7) keys.add(1 + Math.floor(Math.random() * 90));
    return [...keys].join(', ');
  },
});

// Inorder rank separates nodes horizontally even when every insertion goes to one side.
function buildTree(arr) {
  const sorted = [...arr].sort((a, b) => a - b);
  const nodes = [], edges = [];
  let root = null, maxDepth = 0;
  for (const key of arr) {
    const node = { key, left: null, right: null };
    let parent = root, depth = 0;
    if (!root) root = node;
    while (parent) {
      depth++;
      const side = key < parent.key ? 'left' : 'right';
      if (!parent[side]) {
        parent[side] = node;
        edges.push({ u: parent.key, v: key });
        break;
      }
      parent = parent[side];
    }
    maxDepth = Math.max(maxDepth, depth);
    const spacing = Math.min(110, 460 / Math.max(1, arr.length - 1));
    nodes.push({ id: key, label: String(key), x: 320 + spacing * (sorted.indexOf(key) - (arr.length - 1) / 2), y: depth });
  }
  for (const node of nodes) node.y = maxDepth ? 64 + node.y * 222 / maxDepth : 180;
  return { root, graph: { nodes, edges, directed: true, width: 640, height: 360 } };
}

const base = { group: 'Trees', kind: 'bst', def: sample };
const meta = (concept, space = 'O(h)', time = 'O(n)') => ({ time, space, concept });
const keys = queue => queue.map(node => node.key);

function traversal(name, sequence) {
  const actions = {
    visit: ['visit', '  printf("%d ", p->key);', '  System.out.println(p.key);', '    print(p.key)'],
    left: ['left', '  walk(p->left);', '  walk(p.left);', '    walk(p.left)'],
    right: ['right', '  walk(p->right);', '  walk(p.right);', '    walk(p.right)'],
  };
  return {
    ...base, name: name + ' Traversal',
    hint: 'At every node, ' + sequence.map(action => action === 'visit' ? 'output the key' : 'traverse the ' + action + ' subtree').join(', then ') + '.',
    meta: meta('The position of the output statement determines the traversal. Inorder produces ascending keys in a binary search tree. The stack depth is the tree height h.'),
    ...listing([
      ['enter', 'void walk(Node *p) {', 'static void walk(Node p) {', 'def walk(p):'],
      ['empty', '  if (!p) return;', '  if (p == null) return;', '    if p is None: return'],
      ...sequence.map(action => actions[action]),
      ['done', '}', '}', '    return'],
    ]),
    run({ arr }) {
      const { graph, root } = buildTree(arr);
      const { steps, push } = createRecorder();
      const order = [], stack = [], treeEdges = [];
      function walk(p) {
        stack.push('walk(' + p.key + ')');
        const emit = (mark, note, edges = []) => push(mark, {
          graph, stack, active: [p.key], edges, visited: order, treeEdges,
          vars: { key: p.key, order: [...order] }, note,
        });
        emit('enter', 'Enter the subtree rooted at ' + p.key + '.');
        for (const action of sequence) {
          if (action === 'visit') {
            order.push(p.key);
            emit('visit', 'Append ' + p.key + ' to the output.');
          } else if (p[action]) {
            const edge = [p.key, p[action].key];
            treeEdges.push(edge);
            emit(action, 'Follow the ' + action + ' child to ' + p[action].key + '.', [edge]);
            walk(p[action]);
          } else {
            emit('empty', 'No ' + action + ' child at ' + p.key + '. Return immediately.');
          }
        }
        stack.pop();
      }
      walk(root);
      push('done', { graph, treeEdges, visited: order, vars: { order }, note: name + ' order is ' + order.join(' → ') + '.' });
      return steps;
    },
  };
}

const levelOrder = {
  ...base, name: 'Level Order Traversal (BFS)',
  hint: 'Remove a node from the front of the queue, output its key and enqueue its left and right children.',
  meta: meta('The queue holds nodes from at most two adjacent levels. Its peak size depends on the maximum width w.', 'O(w)'),
  ...listing([
    [null, 'void levels(Node *root) {\n  Node *q[9]; int i = 0, j = 0;', 'static void levels(Node root) {\n  Queue<Node> q = new ArrayDeque<>();', 'from collections import deque\ndef levels(root):'],
    ['init', '  q[j++] = root;', '  q.add(root);', '    q = deque([root])'],
    [null, '  while (i < j) {\n    Node *p = q[i++];', '  while (!q.isEmpty()) {\n    Node p = q.remove();', '    while q:\n        p = q.popleft()'],
    ['visit', '    printf("%d ", p->key);', '    System.out.println(p.key);', '        print(p.key)'],
    ...['left','right'].map(s => [s, '    if (p->'+s+') q[j++] = p->'+s+';', '    if (p.'+s+' != null) q.add(p.'+s+');', '        if p.'+s+': q.append(p.'+s+')']),
    ['done', '  }\n}', '  }\n}', '    return'],
  ]),
  run({ arr }) {
    const { graph, root } = buildTree(arr);
    const { steps, push } = createRecorder();
    const queue = [root], order = [], treeEdges = [];
    const emit = (mark, active, note, edges = []) => push(mark, {
      graph, active, treeEdges, visited: order, edges, note, vars: { queue: keys(queue), order: [...order] },
    });
    emit('init', [root.key], 'Queue the root.');
    while (queue.length) {
      const p = queue.shift();
      order.push(p.key);
      emit('visit', [p.key], 'Remove and output ' + p.key + '.');
      for (const side of ['left', 'right']) {
        if (!p[side]) continue;
        queue.push(p[side]);
        const edge = [p.key, p[side].key];
        treeEdges.push(edge);
        emit(side, edge, 'Queue the ' + side + ' child ' + p[side].key + '.', [edge]);
      }
    }
    emit('done', [], 'Level order is ' + order.join(' → ') + '.');
    return steps;
  },
};

// These calculations all combine the values returned by the two subtrees.
function fold(name, metric, hint, expressions, combine) {
  const [c, java, py] = expressions;
  return {
    ...base, name, hint,
    meta: meta('Postorder computes both child results before the parent. An empty subtree contributes zero. The running time excludes construction of the input tree.'),
    ...listing([
      ['enter', 'int solve(Node *p) {', 'static int solve(Node p) {', 'def solve(p):'],
      ['empty', '  if (!p) return 0;', '  if (p == null) return 0;', '    if p is None: return 0'],
      ['left', '  int a = solve(p->left);', '  int a = solve(p.left);', '    a = solve(p.left)'],
      ['right', '  int b = solve(p->right);', '  int b = solve(p.right);', '    b = solve(p.right)'],
      ['combine', '  return ' + c + ';\n}', '  return ' + java + ';\n}', '    return ' + py],
    ]),
    run({ arr }) {
      const { graph, root } = buildTree(arr);
      const { steps, push } = createRecorder();
      const visited = [], stack = [];
      function solve(p) {
        stack.push('solve(' + p.key + ')');
        const emit = (mark, note, vars = {}, edges = []) => push(mark, {
          graph, stack, active: [p.key], visited, edges, note, vars: { key: p.key, ...vars },
        });
        emit('enter', 'Compute ' + metric + ' for the subtree at ' + p.key + '.');
        function child(side) {
          if (!p[side]) {
            emit('empty', 'The ' + side + ' subtree is empty. Return 0.');
            return 0;
          }
          emit(side, 'Compute the ' + side + ' subtree result.', {}, [[p.key, p[side].key]]);
          return solve(p[side]);
        }
        const a = child('left'), b = child('right');
        const result = combine(a, b, p);
        visited.push(p.key);
        emit('combine', 'At ' + p.key + ', the ' + metric + ' is ' + result + (p === root ? ' for the entire tree.' : '.'), { a, b, result });
        stack.pop();
        return result;
      }
      solve(root);
      return steps;
    },
  };
}

function extreme(side) {
  const metric = side === 'left' ? 'Minimum' : 'Maximum';
  return {
    ...base, name: 'BST ' + metric,
    hint: 'Follow ' + side + ' children until the next child is missing.',
    meta: meta('The search tree ordering lets us discard the other subtree at each step. A skewed tree can take n steps.', 'O(1)', 'O(h)'),
    ...listing([
      [null, 'int extreme(Node *p) {', 'static int extreme(Node p) {', 'def extreme(p):'],
      ['check', '  while (p->'+side+')', '  while (p.'+side+' != null)', '    while p.'+side+':'],
      ['move', '    p = p->'+side+';', '    p = p.'+side+';', '        p = p.'+side],
      ['done', '  return p->key;\n}', '  return p.key;\n}', '    return p.key'],
    ]),
    run({ arr }) {
      const { graph, root } = buildTree(arr);
      const { steps, push } = createRecorder();
      const visited = [], treeEdges = [];
      let p = root;
      while (p) {
        visited.push(p.key);
        const state = { graph, visited, treeEdges, active: [p.key], vars: { key: p.key } };
        push('check', { ...state, note: 'Check for a ' + side + ' child at ' + p.key + '.' });
        if (!p[side]) {
          push('done', { ...state, active: [], vars: { result: p.key }, note: metric + ' key is ' + p.key + '.' });
          break;
        }
        const edge = [p.key, p[side].key];
        treeEdges.push(edge);
        p = p[side];
        push('move', { ...state, edges: [edge], note: 'Move to ' + p.key + '.' });
      }
      return steps;
    },
  };
}

export default [
  traversal('Preorder', ['visit', 'left', 'right']),
  traversal('Inorder', ['left', 'visit', 'right']),
  traversal('Postorder', ['left', 'right', 'visit']),
  levelOrder,
  fold('Tree Height', 'height', 'Count nodes on the longest root-to-leaf path. A leaf has height one.',
    ['1 + (a > b ? a : b)', '1 + Math.max(a, b)', '1 + max(a, b)'], (a,b) => 1 + Math.max(a,b)),
  fold('Count Tree Nodes', 'node count', 'Count both subtrees and add one for their root.',
    Array(3).fill('a + b + 1'), (a,b) => a+b+1),
  fold('Count Leaf Nodes', 'leaf count', 'A leaf has no children. Otherwise add the two leaf counts.',
    ['!p->left && !p->right ? 1 : a+b', 'p.left == null && p.right == null ? 1 : a+b', '1 if not p.left and not p.right else a+b'], (a,b,p) => !p.left && !p.right ? 1 : a+b),
  fold('Count Internal Nodes', 'internal node count', 'Count every node that has at least one child.',
    ['a + b + !!(p->left || p->right)', 'a + b + (p.left != null || p.right != null ? 1 : 0)', 'a + b + int(bool(p.left or p.right))'], (a,b,p) => a+b+Number(Boolean(p.left || p.right))),
  fold('Sum of Tree Nodes', 'key sum', 'Add the key of each node to the sums returned by its children.',
    ['a + b + p->key', 'a + b + p.key', 'a + b + p.key'], (a,b,p) => a+b+p.key),
  fold('Height Balance Check', 'height or imbalance flag', 'Return -1 for an unbalanced subtree. Otherwise return the height. A height difference greater than one breaks balance.',
    ['a < 0 || b < 0 || abs(a-b) > 1 ? -1 : 1 + (a>b ? a:b)', 'a < 0 || b < 0 || Math.abs(a-b) > 1 ? -1 : 1 + Math.max(a,b)', '-1 if min(a,b)<0 or abs(a-b)>1 else 1+max(a,b)'], (a,b) => a<0 || b<0 || Math.abs(a-b)>1 ? -1 : 1+Math.max(a,b)),
  extreme('left'), extreme('right'),
];
