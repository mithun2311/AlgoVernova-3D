import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runCustomCode } from '../src/custom/stepper.js';
import { parseCustomCode } from '../src/custom/parser.js';
import { analyzeCustom } from '../src/custom/complexity.js';
import { createRobot3D, robotVisualParts, installRobotVisual, poseMagnoGrip } from '../src/skins/robot3d.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as THREE from 'three';

const sum = `def array_sum(arr):
    total = 0
    for num in arr:
        total += num
    return total

# Usage
numbers = [10, 20, 30, 40]
result = array_sum(numbers)`;
const run = (code,lang='py',inputKind='none',inputText='')=>runCustomCode({code,lang,inputKind,inputText}).steps;
const complex = (code,lang='py')=>analyzeCustom({code,lang,inputKind:'none',ast:parseCustomCode(code,lang)});
test('exact usage example returns 100 into a named separate register without altering the array',()=>{
  const steps=run(sum);
  const returning=steps.find(s=>s.mark==='return');
  assert.deepEqual(returning.returnInfo,{name:'total',value:100,functionName:'array_sum',kind:'return'});
  const last=steps.at(-1);
  assert.deepEqual(last.returnInfo,{name:'result',value:100,functionName:'array_sum',kind:'assignment'});
  assert.deepEqual(last.arr,[10,20,30,40]);assert.equal(last.arrayTrace.returned,100);
  assert.deepEqual(last.sorted,[]);assert.equal(last.vars.result,100);
  assert.equal(complex(sum).time,'O(n)');assert.equal(complex(sum).space,'O(1)');
});
test('return metadata handles zero, false, expressions, arbitrary names and nested calls',()=>{
  const steps=run('def f(x):\n    return x - x\nanswer = f(9)');
  assert.equal(steps.at(-1).returnInfo.value,0);
  assert.equal(steps.at(-1).returnInfo.name,'answer');
  assert.equal(run('def f(x):\n    return x > 0\nflag = f(-2)').at(-1).returnInfo.value,false);
  const nested=run('def a(x):\n    return x + 2\ndef b(x):\n    return a(x) * 3\nscore = b(4)');
  assert.equal(nested.at(-1).returnInfo.value,18);
  assert.equal(nested.at(-1).returnInfo.name,'score');
  assert.deepEqual(run('result = 123\nprint(result)').at(-1).returnInfo,{name:'Printed output',kind:'printed',value:123});
  const overwritten=run('def f(x):\n    return x\ny = f(3)\ny = 4').at(-1);
  assert.equal(overwritten.returnInfo.kind,'historical');
  assert.equal(overwritten.returnInfo.value,3);
});
test('return snapshots are immutable when arrays change after return',()=>{
  const steps=run('def f(a):\n    return a\na = [1, 2]\nb = f(a)\nb[0] = 9');
  assert.deepEqual(steps.find(s=>s.mark==='return').returnInfo.value,[1,2]);
  assert.deepEqual(steps.at(-1).returnInfo.value,[1,2]);
  assert.equal(steps.at(-1).returnInfo.kind,'historical');
});
test('call-site analysis handles helper loops and ignores unused functions',()=>{
  const c='def accumulate(a):\n    s=0\n    for x in a:\n        s+=x\n    return s\ndef twice(a):\n    for x in a:\n        t=accumulate(a)\n    return t\na=[1,2]\ny=twice(a)';
  assert.equal(complex(c).time,'O(n^2)');assert.equal(complex(c).space,'O(1)');
  assert.equal(complex('def unused(n):\n    while n > 0:\n        n=n%7\nprint(2)').time,'O(1)');
  assert.equal(complex('def f(n):\n    while n > 0:\n        n=n%7\n    return n\nx=f(1)').time,'Not determined');
});
test('C and Java entry returns have exact output metadata',()=>{
  const c=run('int f(int n) { return n + 1; }','c','number','7').at(-1);
  assert.equal(c.returnInfo.value,8);
  const j=run('class Demo { static int f(int n) { return n + 1; } }','java','number','7').at(-1);
  assert.equal(j.returnInfo.value,8);
});
test('original Blender GLB loads and attaches all 16 articulated parts, with feet aligned',async()=>{
  const file=readFileSync(new URL('../public/actors/magnogrip.glb',import.meta.url));
  const jsonLength=file.readUInt32LE(12), model=JSON.parse(file.subarray(20,20+jsonLength).toString());
  const robot=createRobot3D();
  assert.equal(Object.keys(robotVisualParts(robot)).length,16);
  assert.ok(file.length<4_000_000);
  assert.equal(model.images,undefined,'model has no imported textures');
  const asset=await new Promise((resolve,reject)=>new GLTFLoader().parse(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'',resolve,reject));
  assert.equal(installRobotVisual(robot,asset.scene),true);
  robot.root.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(robot.root);
  assert.ok(box.min.y < -1.2 && box.min.y > -1.27,box.min.y);
  const parts=robotVisualParts(robot);
  for(const [name,pivot] of Object.entries(parts))assert.ok(pivot.getObjectByName(name),name);
  const jaw=robot.leftArm.jaws[0].hinge;
  poseMagnoGrip(robot,{grip:1,lift:1});
  const closed=jaw.rotation.z;
  poseMagnoGrip(robot,{grip:0,lift:0});
  assert.notEqual(jaw.rotation.z,closed);
  assert.equal(robot.root.userData.visualReady,true);
});
