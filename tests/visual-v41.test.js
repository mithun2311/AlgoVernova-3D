import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { runCustomCode } from '../src/custom/stepper.js';
import { numberVisual, arrayVisual } from '../src/engine/traceVisual.js';
import { createRobot3D, walkRobot } from '../src/skins/robot3d.js';

test('array sum highlights exact loop element, records calculation and exposes final total', () => {
  const {steps} = runCustomCode({lang:'py',inputKind:'none',inputText:'',
    code:'arr = [10, 20, 30, 40, 50]\ntotal = 0\nfor num in arr:\n    total += num'});
  const additions = steps.filter(s => s.arithmetic?.some(op => op.operator === '+'));
  assert.deepEqual(additions.map(s=>s.active), [[0],[1],[2],[3],[4]]);
  assert.deepEqual(additions.map(s=>s.vars.total), [10,30,60,100,150]);
  assert.deepEqual(additions.map(s=>s.arrayTrace.iteration.value), [10,20,30,40,50]);
  assert.equal(arrayVisual(additions[3], additions[2]).equations[0], '60 + 40 = 100');
  const done = steps.at(-1);
  assert.equal(done.vars.total,150);
  assert.deepEqual(done.arr,[10,20,30,40,50]);
  assert.deepEqual(done.sorted,[]);
  assert.equal(done.arrayTrace.iteration,null);
  assert.equal(arrayVisual(done,steps.at(-2)).state.find(([n])=>n==='total')[1],150);
});
test('3D digits encode the actual operands, operators and result, including zero and negative values', () => {
  const visual = numberVisual({mark:'mod',number:{input:120},vars:{n:120,d:0},arithmetic:[{left:120,operator:'%',right:10,result:0}]});
  assert.equal(Object.values(visual.stage.labels).join(''),'120%10=0');
  assert.deepEqual(visual.stage.active,[2]);
  assert.equal(visual.stage.colors[7],'sorted');
  const negative = numberVisual({mark:'done',number:{input:-120,result:-21},vars:{n:0}});
  assert.equal(Object.values(negative.stage.labels).join(''),'−21');
  assert.equal(negative.caption,'Returned value');
});
test('robot walks on floor with no rope and remains upright', () => {
  const robot = createRobot3D(); robot.root.scale.setScalar(.7);
  const goal = new THREE.Vector3(2,.025,1.12);
  for(let i=0;i<180;i++) walkRobot(robot,goal,{dt:1/60,time:i/60,active:true});
  assert.ok(Math.abs(robot.root.position.y-(.025+1.23*.7))<.005);
  assert.ok(Math.abs(robot.root.position.x-2)<.005);
  assert.equal(robot.body.rotation.z,0);
  assert.equal(robot.rope,undefined);
});
