import { test } from 'node:test';
import assert from 'node:assert/strict';
import algorithms from '../src/algos/phase6.js';
import classic from '../src/algos/phase4.js';
import { getInputKind, InputError } from '../src/engine/input.js';
import { lineFor } from '../src/engine/lines.js';

const [dfs, components, bipartite, topo] = algorithms;
const recursive = classic.find(a => a.name.startsWith('DFS'));
const parse = (algo, text) => getInputKind(algo.kind).parse(text);

test('default inputs and presets have a source line and a graph for every step', () => {
  for (const algo of algorithms) {
    const presets = algo.presets || getInputKind(algo.kind).presets;
    for (const text of [algo.def, ...presets.map(p => p.value)]) {
      const input = parse(algo, text);
      const steps = algo.run(input);
      assert.ok(steps.length);
      for (const step of steps) {
        assert.equal(step.graph.nodes.length, input.n);
        assert.equal(step.graph.edges.length, input.edges.length);
        assert.ok(step.note && step.matrix);
        for (const lang of ['py', 'java', 'c']) {
          const line = lineFor(algo, step, lang);
          assert.ok(algo.code[lang].split('\n')[line - 1]?.trim(), algo.name + ' ' + step.mark);
        }
      }
    }
  }
});

test('iterative DFS matches recursion for all nonempty simple graphs on four nodes and every start', () => {
  const edges = ['0-1','0-2','0-3','1-2','1-3','2-3'];
  for (let mask = 1; mask < 64; mask++) {
    const list = edges.filter((_, i) => mask & (1 << i));
    for (let start = 0; start < 4; start++) {
      const input = parse(dfs, '4 | ' + list.join(',') + ' | ' + start);
      const steps = dfs.run(input);
      assert.deepEqual(steps[0].vars.stack, [start]);
      assert.deepEqual(steps.at(-1).vars.stack, []);
      assert.deepEqual(steps.at(-1).vars.order, recursive.run(input).at(-1).vars.order);
    }
  }
});

test('components wrap around from a nonzero start and include isolated nodes', () => {
  const steps = components.run(parse(components, '7 | 0-1, 1-2, 3-4, 4-5 | 4'));
  assert.deepEqual(steps.at(-1).vars.ids, [3,3,3,1,1,1,2]);
  assert.equal(steps.at(-1).vars.count, 3);
  assert.deepEqual(steps[0].visited, [4]);
});

test('two-colouring checks disconnected components for odd cycles', () => {
  const valid = bipartite.run(parse(bipartite, '5 | 0-1,1-2,2-3,3-0')).at(-1);
  assert.equal(valid.vars.bipartite, true);
  assert.deepEqual(valid.vars.color, [1,2,1,2,1]);
  const conflict = bipartite.run(parse(bipartite, '6 | 0-1,3-4,4-5,5-3')).at(-1);
  assert.equal(conflict.vars.bipartite, false);
  const [u,v] = conflict.edges[0];
  assert.equal(conflict.vars.color[u], conflict.vars.color[v]);
});

test('Kahn emits all vertices in dependency order or reports a cycle', () => {
  const input = parse(topo, '7 | 4-0, 1-2, 2-3, 4-3, 3-5');
  const steps = topo.run(input);
  const order = steps.at(-1).vars.order;
  assert.equal(new Set(order).size, 7);
  for (const { u, v } of input.edges) assert.ok(order.indexOf(u) < order.indexOf(v));
  assert.deepEqual(steps[0].vars.indegree, [1,0,1,2,0,1,0]);
  assert.equal(topo.run(parse(topo, '3 | 0-1,1-0')).at(-1).mark, 'cycle');
  for (const text of ['3 | 1-2:0', '3 | 0-1 | 0', '3 | 0-3']) {
    assert.throws(() => parse(topo, text), InputError);
  }
});

test('the cycle preset has no edges passing through other nodes', () => {
  const { nodes, edges } = topo.run(parse(topo, '4 | 0-1, 1-2, 2-3, 3-1'))[0].graph;
  for (const { u, v } of edges) {
    const a = nodes[u], b = nodes[v];
    for (const p of nodes) {
      if (p === a || p === b) continue;
      const distance = (x, y) => Math.hypot(x.x - y.x, x.y - y.y);
      assert.ok(distance(a, p) + distance(p, b) > distance(a, b) + 1);
    }
  }
});
