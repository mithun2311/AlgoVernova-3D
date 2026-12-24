import test from 'node:test';
import assert from 'node:assert/strict';
import { planBlockMotion,blockPose,motionPhase,consecutiveStep } from '../src/engine/actorMotion.js';
import { createRobot3D,poseMagnoGrip } from '../src/skins/robot3d.js';
import { createMagnoGripField,updateMagnoGripField } from '../src/skins/actorEffects.js';

test('only a recorded exchange becomes a swap, comparisons and duplicate unchanged values stay still',()=>{
  assert.equal(planBlockMotion([3,1],{arr:[3,1],swap:[0,1]}),null);
  assert.deepEqual(planBlockMotion([3,1],{arr:[1,3],swap:[0,1]}),
    {moves:{0:1,1:0},kinds:{0:'swap',1:'swap'}});
  assert.equal(planBlockMotion([3,3],{arr:[3,3],swap:[0,1]}),null);
  assert.deepEqual(planBlockMotion([3,1],{arr:[3,3],mark:'shift',swap:[0,1]}),
    {moves:{1:0},kinds:{1:'copy'}});
  assert.deepEqual(planBlockMotion([3,1],{arr:[3,3],mark:'subB',swap:[0,1]}),
    {moves:{1:1},kinds:{1:'write'}});
  assert.equal(planBlockMotion([3,1],{arr:[1,3]},{adjacent:false}),null);
  assert.equal(consecutiveStep('custom:py:a:3','custom:py:a:4'),true);
  assert.equal(consecutiveStep('custom:py:a:3','custom:py:b:4'),false);
  assert.equal(consecutiveStep('custom:py:a:3','custom:py:a:9'),false);
});
test('every actor has a different motion and preserves exact source/destination coordinates',()=>{
  const ids=['robot','cat','puppy','spider','exam'];
  const opts={sourceX:-2,targetX:2,width:.8,primary:true,kind:'swap'};
  const poses=ids.map(id=>blockPose(id,.52,opts));
  assert.equal(new Set(poses.map(p=>JSON.stringify(p))).size,5);
  for(const id of ids){
    const start=blockPose(id,0,opts),end=blockPose(id,1,opts);
    assert.equal(start.x,-4);assert.equal(end.x,0);
    assert.ok(Math.abs(start.y)+Math.abs(end.y)+Math.abs(start.z)+Math.abs(end.z)<1e-10);
    assert.equal(blockPose(id,.5,{...opts,kind:'write'}).x,0);
  }
  assert.ok(motionPhase('robot',.25).grip>.8);
  assert.equal(motionPhase('robot',.2).slide,0);
  assert.equal(motionPhase('robot',.99).lift,0);
  assert.equal(motionPhase('robot',1).grip,0);
});
test('MagnoGrip closes articulated clamps for lock and hides reusable local fields on release',()=>{
  const robot=createRobot3D();
  poseMagnoGrip(robot,{grip:0});const open=Math.abs(robot.leftArm.jaws[0].hinge.rotation.z);
  poseMagnoGrip(robot,{grip:1,lift:1,slide:.5,hasSecond:true});const closed=Math.abs(robot.leftArm.jaws[0].hinge.rotation.z);
  assert.ok(open>closed);assert.equal(robot.rope,undefined);
  const field=createMagnoGripField();
  updateMagnoGripField(field,{x:2,y:.8,z:.4,height:2,width:.7,grip:1,lift:1,time:0});
  assert.equal(field.root.visible,true);assert.equal(field.rings.length,3);
  assert.equal(field.root.position.y,.8);
  updateMagnoGripField(field,{x:2,y:0,z:0,height:2,width:.7,grip:0,lift:0,time:1});
  assert.equal(field.root.visible,false);
});
