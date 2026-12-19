import test from 'node:test';
import assert from 'node:assert/strict';
import { runCustomCode } from '../src/custom/stepper.js';
import { PLAYBACK_RATES, readPlaybackRate, stepInterval } from '../src/engine/playback.js';

const trace = (lang, code) => runCustomCode({ lang, code, inputKind: 'none', inputText: '' }).steps;
const output = steps => steps.map(s => s.output || '').join('');

test('standalone Python detects a user-defined array and captures output', () => {
  const steps = trace('py', 'values = [4, 1, 2]\nfor i in range(len(values)):\n    values[i] += 1\nprint("Result", values)');
  assert.deepEqual(steps.at(-1).arr, [5, 2, 3]);
  assert.equal(output(steps), 'Result [5, 2, 3]\n');
});

test('standalone C and Java entry points retain print output and local grids', () => {
  const c = trace('c', '#include <stdio.h>\nint main(void) { int a[2][3]; a[1][2]=7; printf("%d\\n", a[1][2]); return 0; }');
  const java = trace('java', 'public class Main { public static void main(String[] args) { int[][] a=new int[2][3]; a[1][2]=7; System.out.println(a[1][2]); } }');
  for (const steps of [c, java]) {
    assert.equal(output(steps), '7\n');
    assert.deepEqual(steps.find(s => s.matrix?.action === 'Write').matrix.active, [1, 2]);
    assert.deepEqual(steps.at(-1).matrix.rows, [[0, 0, 0], [0, 0, 7]]);
  }
});

test('playback multipliers are spaced by halves and old shared links still load', () => {
  assert.deepEqual(PLAYBACK_RATES.slice(0, 4), [0.5, 1, 1.5, 2]);
  assert.equal(readPlaybackRate(new URLSearchParams('rate=1.5')), 1.5);
  assert.equal(readPlaybackRate(new URLSearchParams('speed=5')), 1);
  assert.equal(stepInterval(0.5), 1200);
  assert.equal(stepInterval(2), 300);
});

test('factorial drops the loop counter and retains its result through completion', () => {
  const steps = trace('c', `#include <stdio.h>
int main(void) {
  int result = 1;
  for (int i = 1; i <= 5; i++) {
    result = result * i;
  }
  printf("%d\\n", result);
  return 0;
}`);
  assert.equal(output(steps), '120\n');
  assert.deepEqual(steps.find(step => step.mark === 'output').arr, [120]);
  assert.deepEqual(steps.at(-1).arr, [120]);
});
