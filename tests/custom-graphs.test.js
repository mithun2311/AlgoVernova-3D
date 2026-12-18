import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CUSTOM_TEMPLATES } from '../src/custom/presets.js';
import { runCustomCode } from '../src/custom/stepper.js';

for (const tpl of CUSTOM_TEMPLATES.filter(t => ['bfs', 'dfs'].includes(t.id))) {
  for (const [lang, code] of Object.entries(tpl.code)) {
    test(tpl.id + ' editable template in ' + lang, () => {
      const run = inputText => runCustomCode({ code, lang, inputKind: tpl.inputKind, inputText }).steps;
      const steps = run(tpl.defaultInput);
      const discoveries = steps.flatMap((step, i) =>
        step.visited.filter(id => !steps[i - 1]?.visited.includes(id)));
      assert.deepEqual(discoveries, tpl.id === 'bfs' ? [0,1,2,3,4,5] : [0,1,3,5,4,2]);
      assert.equal(steps.at(-1).doneLabel, '6');
      assert.deepEqual(steps.at(-1).visited, [0,1,2,3,4,5]);
      assert.ok(steps.some(s => s.edges.length && s.active.length === 2));
      const disconnected = run('5 | 0-1,2-3 | 3');
      assert.equal(disconnected.at(-1).doneLabel, '2');
      assert.deepEqual(disconnected.at(-1).visited, [2,3]);
    });
  }
}
