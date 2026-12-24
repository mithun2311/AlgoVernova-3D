import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {runCustomCode} from '../src/custom/stepper.js';
import {analyzeCustom} from '../src/custom/complexity.js';
import {parseCustomCode} from '../src/custom/parser.js';
import {recordedResult,arrayLayout,createResultBlock3D} from '../src/components/resultBlock3D.js';
import {createCat3D,createPuppy3D,createWebShift3D,installActorVisual} from '../src/skins/actors3d.js';
import {createRobot3D,carryMagnoGrip} from '../src/skins/robot3d.js';
const run=(code,lang='py',inputKind='none',inputText='')=>runCustomCode({code,lang,inputKind,inputText}).steps;
const complexity=(code,lang='py')=>analyzeCustom({code,lang,inputKind:'none',ast:parseCustomCode(code,lang)});
const snippet='numbers=[10,20,30,40,50]\ntotal=0\nfor i in range(len(numbers)):\n    total+=numbers[i]';
test('screenshot reproduction shows a separate live accumulator including initial zero and final 150',()=>{
  const steps=run(snippet);
  assert.deepEqual(steps.at(-1).arr,[10,20,30,40,50]);
  assert.equal(recordedResult(steps.at(-1)).name,'total');
  assert.equal(recordedResult(steps.at(-1)).value,150);
  assert.equal(recordedResult(steps.at(-1)).kind,'computed');
  assert.deepEqual(steps.filter(s=>s.mark==='assign'&&recordedResult(s)?.name==='total').map(s=>recordedResult(s).value),[0,10,30,60,100,150]);
  assert.ok(steps.some(s=>recordedResult(s)?.value===0));
  assert.deepEqual(steps.at(-1).sorted,[]);
  assert.equal(complexity(snippet).time,'O(n)');
  assert.equal(complexity(snippet).space,'O(1)');
});
test('sum() is accepted, traces actual additions and yields O(n) time, O(1) space',()=>{
  const code='numbers=[10,20,30,40,50]\ntotal=sum(numbers)';
  const steps=run(code),last=steps.at(-1);
  assert.deepEqual(steps.filter(x=>x.mark==='builtin').map(s=>recordedResult(s).value),[10,30,60,100,150]);
  assert.equal(recordedResult(last).value,150);assert.equal(recordedResult(last).name,'total');
  assert.equal(last.vars.total,150);
  assert.equal(complexity(code).time,'O(n)');assert.equal(complexity(code).space,'O(1)');
  assert.equal(run('x=sum([], 7)').at(-1).vars.x,7);
});
test('common list functions and methods execute with actual numeric results',()=>{
  const code='a=[4,1,3]\na.append(2)\nb=sorted(a)\nx=min(a)\ny=max(a)\nz=a[-1]\na.reverse()\np=a.pop()';
  const s=run(code).at(-1);
  assert.deepEqual(s.vars.b,[1,2,3,4]);assert.equal(s.vars.x,1);assert.equal(s.vars.y,4);
  assert.equal(s.vars.z,2);assert.equal(s.vars.p,4);
  assert.deepEqual(s.arr,[2,3,1]);
  assert.equal(run('a=list(range(1,5))\nx=sum(a)').at(-1).vars.x,10);
  assert.equal(complexity('a=[3,1,2]\nb=sorted(a)').time,'O(n · log n)');
});
test('valid Python decimal and input, line-specific undefined variable, zero division and bad list operations',()=>{
  assert.equal(run('x=2.5 + 1.25').at(-1).vars.x,3.75);
  assert.equal(run('x=int(input())\ny=x+1','py','number','8').at(-1).vars.y,9);
  assert.throws(()=>run('a=[1,2]\nfor x in a:\n    total += x'),e=>e.line===3&&/before being defined/.test(e.message));
  assert.throws(()=>run('x=2/0'),e=>e.line===1&&/zero/.test(e.message));
  assert.throws(()=>run('a=[1]\nx=a[2]'),e=>e.line===2&&/bounds/.test(e.message));
  assert.throws(()=>run('a=[]\na.append(a)'),/Recursive list references/);
  assert.throws(()=>run('def f(x):\n    return x\ny=f()'),/expects 1 argument/);
  assert.throws(()=>run('x=1\ndef f():\n    x+=1\nf()'),/before being defined/);
});
test('supported C and Java diagnostics, Java Arrays.sort and string print',()=>{
  assert.throws(()=>run('int main(){int x;return x;}','c'),/before being defined/);
  assert.throws(()=>run('int main(){x=2;return x;}','c'),/not been declared/);
  const j=run('import java.util.Arrays;\nclass A { public static void main(String[] args) { int[] a={3,1,2}; Arrays.sort(a); System.out.println("first="+a[0]); }}','java');
  assert.deepEqual(j.at(-1).arr,[1,2,3]);assert.ok(j.some(s=>s.output?.includes('first=1')));
});
test('real green Three.js mesh is separate from the array layout and works for every input count',()=>{
  const block=createResultBlock3D();
  assert.ok(block.mesh.isMesh);assert.equal(block.mesh.material.color.getHex(),0x16a75b);
  for(let n=1;n<=60;n++){
    const l=arrayLayout(n,true),last=l.startX+(n-1)*l.spacing+l.barWidth/2;
    assert.ok(l.registerX-.86>last, n);
    assert.ok(l.registerX+.98<=l.platformWidth/2+.01,n);
  }
});
test('all original actor GLBs adopt into their articulated pivots without external images',async()=>{
  for(const [name,make] of [['cat-original',createCat3D],['dog-original',createPuppy3D],['webshift-original',createWebShift3D]]){
    const actor=make(),file=readFileSync(new URL('../public/actors/'+name+'.glb',import.meta.url));
    const len=file.readUInt32LE(12),gltf=JSON.parse(file.subarray(20,20+len).toString());
    assert.ok(file.length<4_000_000);
    assert.equal(gltf.images,undefined);
    const asset=await new Promise((resolve,reject)=>new GLTFLoader().parse(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'',resolve,reject));
    assert.ok(installActorVisual(actor,asset.scene),name);
    for(const [key,pivot] of Object.entries(actor.parts))assert.ok(pivot.getObjectByName(key),key);
    assert.equal(actor.root.userData.visualReady,true);
  }
});
test('MagnoGrip locked position follows the transported block with finite arm joints',()=>{
  const robot=createRobot3D();robot.root.scale.setScalar(1.02);
  for(const x of [-2,0,2]){
    const block=new THREE.Vector3(x,.6,.5);
    carryMagnoGrip(robot,block,{width:.8,height:1.6,grip:1,lift:1,slide:.5});
    assert.ok(Math.abs(robot.root.position.x-x)<.001);
    for(const arm of [robot.leftArm,robot.rightArm]){
      assert.ok(arm.shoulder.quaternion.toArray().every(Number.isFinite));
      assert.ok(arm.elbow.quaternion.toArray().every(Number.isFinite));
    }
  }
});
