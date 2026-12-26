import test from 'node:test';
import assert from 'node:assert/strict';
import { SKINS, getSkin } from '../src/skins/skins.js';
import { createRobot3D, createRobotMarker3D } from '../src/skins/robot3d.js';

test('all original skins are retained and the robot is independently selectable', () => {
  assert.deepEqual(SKINS.map(s => s.name), ['Nexaris', 'Persian Cat', 'Beagle', 'MagnoGrip', 'Normal']);
  assert.equal(getSkin('spider').silk, true);
  assert.equal(getSkin('robot').silk, false);
  assert.equal(getSkin('exam').name, 'Normal');
});

test('robot has independent articulation, emitter anchors and a graph marker', () => {
  const robot = createRobot3D();
  assert.equal(robot.body.parent, robot.root);
  assert.equal(robot.headGroup.parent, robot.body);
  assert.equal(robot.leftHand.parent, robot.leftArm.elbow);
  assert.equal(robot.rightHand.parent, robot.rightArm.elbow);
  assert.equal(robot.legL.knee.parent, robot.legL.hip);
  assert.equal(robot.legR.knee.parent, robot.legR.hip);
  assert.equal(robot.rope, undefined);
  assert.equal(createRobotMarker3D().children.length, 1);
});
