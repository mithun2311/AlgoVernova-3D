import test from 'node:test';
import assert from 'node:assert/strict';
import { getInputKind, InputError } from '../src/engine/input.js';
import { getSkin } from '../src/skins/skins.js';
import { runCustomCode } from '../src/custom/stepper.js';
import { CUSTOM_TEMPLATES } from '../src/custom/presets.js';
import trees from '../src/algos/phase7_trees.js';
import routes from '../src/algos/phase8_distances.js';
import matrices from '../src/algos/phase9_matrices.js';
import metrics from '../src/algos/phase10_graphMetrics.js';
import sequences from '../src/algos/phase11_sequences.js';
import classic from '../src/algos/phase4c.js';

const run = (a, text = a.def) => a.run(getInputKind(a.kind).parse(text));
const result = (a, text) => run(a,text).at(-1).vars;

test('Exam Mode is the fallback for fresh and invalid links', () => {
  assert.equal(getSkin().id,'exam');
  assert.equal(getSkin('unknown').id,'exam');
  assert.equal(getSkin('cat').id,'cat');
});

test('every new program has valid source lines for defaults, presets and generated inputs', () => {
  for (const a of [...trees,...routes,...matrices,...metrics,...sequences]) {
    const k = getInputKind(a.kind);
    for (const input of [a.def, ...k.presets.map(p=>p.value), k.random()]) {
      const steps = run(a,input);
      assert.ok(steps.length && a.meta.time && a.meta.space);
      for (const step of steps) {
        assert.ok(step.note);
        for (const lang of ['c','java','py']) {
          const line = a.marks[step.mark][lang];
          assert.ok(a.code[lang].split('\n')[line-1]?.trim(), a.name+' '+lang+' '+step.mark);
        }
      }
    }
  }
});

test('tree traversals and postorder calculations handle skew, zero, and negative keys', () => {
  const input = '4, 2, 8, 0, -1';
  const results = trees.map(a => result(a,input));
  assert.deepEqual(results.slice(0,4).map(s=>s.order),[
    [4,2,0,-1,8],[-1,0,2,4,8],[-1,0,2,8,4],[4,2,8,0,-1],
  ]);
  assert.deepEqual(results.slice(4).map(s=>s.result),[4,5,2,3,13,-1,-1,8]);
  assert.throws(()=>run(trees[0],'4, 4'),InputError);
});

test('path cost, reconstruction, no route and trivial route', () => {
  assert.deepEqual(result(routes[0]).path,[0,1,3,5]);
  assert.equal(result(routes[1]).distance,6);
  assert.equal(result(routes[2]).distance,3);
  for (const a of routes) {
    assert.deepEqual(result(a,'3 | 0-1 | 1 | 1').path,[1]);
    assert.equal(result(a,'3 | 0-1 | 0 | 2').distance,'inf');
    assert.throws(()=>run(a,'3 | 0-1 | 0 | 3'),InputError);
  }
  assert.deepEqual(result(metrics[0],'4 | 0-1,1-2,2-3 | 2'), {diameter:3,radius:2,center:[1,2]});
  assert.equal(result(metrics[0],'3 | 0-1').connected,false);
});

test('matrix traces agree across library and editable C, Java and Python examples', () => {
  const input = '1,2,3;4,5,6';
  assert.throws(()=>run(matrices[0],'1,2;3'),InputError);
  for (const a of matrices) {
    const steps = run(a,input);
    const expect = steps.filter(s=>s.mark==='visit').map(s=>s.matrix.active);
    const tpl = CUSTOM_TEMPLATES.find(t=>t.id===a.id);
    for (const [lang,code] of Object.entries(tpl.code)) {
      const trace = runCustomCode({lang,code,inputKind:'matrix',inputText:input}).steps;
      assert.equal(trace.at(-1).doneLabel,String(steps.at(-1).vars.total));
      assert.deepEqual(trace.filter(s=>s.matrix.active).map(s=>s.matrix.active).slice(-expect.length),expect);
    }
  }
});

test('custom matrix writes keep earlier cells immutable', () => {
  const code = 'def edit(a, rows, cols):\n    a[1][0] = a[0][1] + 4\n    return a[1][0]';
  const steps = runCustomCode({lang:'py',code,inputKind:'matrix',inputText:'1,2;3,4'}).steps;
  const write = steps.find(s=>s.matrix.action==='Write');
  assert.deepEqual(write.matrix.active,[1,0]);
  assert.deepEqual(write.matrix.sources,[[0,1]]);
  assert.equal(steps[0].matrix.rows[1][0],3);
  assert.equal(steps.at(-1).matrix.rows[1][0],6);
});

test('knapsack separates pending cells, decision inputs and the chosen path', () => {
  const steps = run(classic.find(a=>a.kind==='knapsack'));
  assert.equal(steps[0].matrix.rows[1][1],'');
  const {matrix,vars} = steps.at(-1);
  assert.ok(matrix.stage);
  assert.equal(vars.best,9);
  assert.deepEqual(matrix.chosen,[2,3]);
  assert.deepEqual(matrix.active,[4,7]);
  assert.deepEqual(steps.find(s=>s.mark==='take').matrix.sources,[[0,1],[0,0]]);
});

test('subsequence scores and comb sort with negative values and duplicates', () => {
  const input = '-5,-2,-2,-3';
  assert.deepEqual(sequences.slice(0,3).map(a=>result(a,input).best),[2,2,-2]);
  assert.deepEqual(run(sequences[3],input).at(-1).arr,[-5,-3,-2,-2]);
});
