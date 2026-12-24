import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

function ell(rx, ry, rz, mat) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mat);
  mesh.scale.set(rx, ry, rz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Original autonomous scanning robot, separate from the three supplied actors.
export function createRobot3D() {
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const shell = new THREE.MeshPhysicalMaterial({color:0x9bcce4,metalness:.58,roughness:.27,clearcoat:.65});
  const trim = new THREE.MeshStandardMaterial({color:0x12334b,metalness:.78,roughness:.35});
  const glass = new THREE.MeshPhysicalMaterial({color:0x081a2a,metalness:.62,roughness:.17,clearcoat:1});
  const glow = new THREE.MeshStandardMaterial({color:0x8bf4e0,emissive:0x38e3d0,emissiveIntensity:1.8,roughness:.22});
  const gold = new THREE.MeshStandardMaterial({color:0xffc77a,metalness:.48,roughness:.32,emissive:0x8b4b12,emissiveIntensity:.4});
  const place=(group,mesh,x,y,z)=>{mesh.position.set(x,y,z);group.add(mesh);return mesh;};
  const capsule=(r,len,mat)=>{const m=new THREE.Mesh(new THREE.CapsuleGeometry(r,len,6,16),mat);m.castShadow=true;m.receiveShadow=true;return m;};
  const box=(x,y,z,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(x,y,z),mat);m.castShadow=true;return m;};
  const ring=(radius,tube,mat)=>new THREE.Mesh(new THREE.TorusGeometry(radius,tube,10,40),mat);
  place(body,ell(.33,.38,.22,shell),0,0,0);
  place(body,ell(.25,.22,.10,trim),0,.04,.18);
  place(body,ring(.135,.022,gold),0,.04,.283);
  place(body,ell(.105,.105,.028,glow),0,.04,.298);
  place(body,ell(.17,.13,.15,trim),0,-.33,0);
  const headGroup = new THREE.Group();
  headGroup.position.set(0,.48,0);body.add(headGroup);
  place(headGroup,ell(.29,.22,.225,shell),0,.10,0);
  place(headGroup,ell(.242,.126,.095,glass),0,.11,.184);
  for(const sign of [-1,1]) {
    place(headGroup,ell(.065,.031,.013,glow),sign*.085,.12,.274);
    place(headGroup,ell(.066,.09,.07,trim),sign*.275,.09,0);
    place(headGroup,ell(.038,.048,.045,gold),sign*.305,.09,0);
  }
  place(headGroup,capsule(.019,.11,trim),.11,.35,0);
  place(headGroup,ell(.045,.045,.045,glow),.11,.43,0);
  function makeArm(side) {
    const shoulder = new THREE.Group();shoulder.position.set(side*.33,.16,0);
    place(shoulder,ell(.10,.10,.10,gold),0,0,0);
    place(shoulder,capsule(.074,.20,shell),0,-.17,0);
    const elbow = new THREE.Group();elbow.position.y=-.32;shoulder.add(elbow);
    place(elbow,ell(.073,.073,.073,trim),0,0,0);
    place(elbow,capsule(.085,.18,shell),0,-.155,0);
    const hand = new THREE.Group();hand.position.y=-.32;elbow.add(hand);
    place(hand,ell(.085,.075,.065,trim),0,0,0);
    place(hand,ring(.041,.012,glow),0,-.03,.061);
    const jaws=[];
    for(const sign of [-1,1]){
      const hinge=new THREE.Group();
      hinge.position.set(sign*.075,-.035,0);hand.add(hinge);
      place(hinge,box(.055,.13,.060,shell),0,-.060,0);
      place(hinge,box(.077,.045,.072,gold),-sign*.026,-.122,0);
      place(hinge,box(.050,.022,.074,glow),-sign*.026,-.143,0);
      jaws.push({hinge,sign});
    }
    return {shoulder,elbow,hand,jaws};
  }
  const leftArm=makeArm(-1),rightArm=makeArm(1);
  body.add(leftArm.shoulder,rightArm.shoulder);
  function makeLeg(side) {
    const hip = new THREE.Group();hip.position.set(side*.126,-.35,0);
    place(hip,ell(.087,.087,.087,gold),0,0,0);
    place(hip,capsule(.075,.30,shell),0,-.22,0);
    const knee=new THREE.Group();knee.position.y=-.43;hip.add(knee);
    place(knee,ell(.08,.08,.08,trim),0,0,0);
    place(knee,capsule(.068,.27,shell),0,-.18,0);
    place(knee,ell(.105,.065,.15,trim),0,-.39,.057);
    place(knee,box(.14,.025,.11,glow),0,-.45,.065);
    return {hip,knee};
  }
  const legL=makeLeg(-1),legR=makeLeg(1);body.add(legL.hip,legR.hip);
  const robot = {root,body,headGroup,leftArm,rightArm,leftHand:leftArm.hand,rightHand:rightArm.hand,legL,legR};
  // The original lightweight procedural model remains a graceful offline fallback.
  // The Blender asset uses precisely the same joint pivots as the existing rig.
  if (typeof window !== 'undefined') loadMagnoGripVisual(robot);
  return robot;
}

// Coordinate names are shared with tools/build_magnogrip.py.
export function robotVisualParts(robot) {
  const parts = {body_visual:robot.body, head_visual:robot.headGroup};
  for (const [side,arm,leg] of [['L',robot.leftArm,robot.legL],['R',robot.rightArm,robot.legR]]) {
    parts['shoulder'+side+'_visual']=arm.shoulder;
    parts['elbow'+side+'_visual']=arm.elbow;
    parts['hand'+side+'_visual']=arm.hand;
    arm.jaws.forEach(({hinge},i)=>{parts['jaw'+side+i+'_visual']=hinge;});
    parts['hip'+side+'_visual']=leg.hip;
    parts['knee'+side+'_visual']=leg.knee;
  }
  return parts;
}
function collectResources(object, resources) {
  object.traverse(node=>{
    if(node.geometry)resources.add(node.geometry);
    for(const mat of [].concat(node.material||[])){
      resources.add(mat);
      for(const value of Object.values(mat))if(value?.isTexture)resources.add(value);
    }
  });
}
function releaseResources(object) {
  const resources=new Set();collectResources(object,resources);
  resources.forEach(resource=>resource.dispose());
}
export function stopRobotVisual(robot) {
  if(robot)robot.root.userData.visualDisposed=true;
}
// Adopt the Blender meshes into the pre-existing JS articulation hierarchy.
// Never attach the static preview pose or replace any animated pivot.
export function installRobotVisual(robot, asset) {
  const parts=Object.entries(robotVisualParts(robot));
  const visualParts=parts.map(([name])=>asset.getObjectByName(name));
  if(visualParts.some(part=>!part)||robot.root.userData.visualDisposed){
    releaseResources(asset);return false;
  }
  const old=new Set();
  parts.forEach(([,joint],i)=>{
    for(const child of [...joint.children]){
      if(child.isMesh||child.isLine){
        collectResources(child,old);joint.remove(child);
      }
    }
    const visual=visualParts[i];
    // glTF converts Blender's Z-up orientation to Y-up on export.
    visual.removeFromParent();visual.position.set(0,0,0);
    visual.traverse(node=>{
      if(node.isMesh){node.castShadow=true;node.receiveShadow=true;}
    });
    joint.add(visual);
  });
  old.forEach(resource=>resource.dispose());
  releaseResources(asset);
  robot.root.userData.visualReady=true;
  return true;
}
function loadMagnoGripVisual(robot){
  const base=import.meta.env?.BASE_URL || '/';
  const url=base+'actors/magnogrip.glb';
  new GLTFLoader().load(url,gltf=>{
    if(!installRobotVisual(robot,gltf.scene)&&!robot.root.userData.visualDisposed){
      console.warn('MagnoGrip model has missing rig parts; using lightweight robot.');
    }
  },undefined,error=>{
    if(!robot.root.userData.visualDisposed)console.warn('MagnoGrip asset unavailable; using lightweight robot.',error);
  });
}

// Animated status ring placed over each visited graph node.
export function createRobotMarker3D() {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(.30, .035, 10, 32),
    new THREE.MeshStandardMaterial({
      color: 0x76f9e7, emissive: 0x38e3d0, emissiveIntensity: 0.8,
      metalness: 0.4, roughness: 0.3,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  const root = new THREE.Group();
  root.add(ring);
  return root;
}


// Move along the surface; no ropes, projectiles or web beams.
export function walkRobot(robot, position, { dt, time, active = false, working = false } = {}) {
  const scale = robot.root.scale.x;
  const floor = position.y;
  const distance = Math.hypot(position.x - robot.root.position.x, position.z - robot.root.position.z);
  const moving = distance > .08;
  const gait = moving ? Math.sin(time * 13) * .23 : 0;
  // The model's feet are about 1.23 units below the body's origin.
  const bodyY = floor + 1.23 * scale + (moving ? Math.abs(gait) * .09 : 0);
  robot.root.position.lerp(new THREE.Vector3(position.x, bodyY, position.z), Math.min(1, dt * 12));
  robot.body.rotation.set(0, 0, 0);
  robot.root.rotation.y = THREE.MathUtils.lerp(robot.root.rotation.y, active ? .42 : 0, Math.min(1, dt * 8));
  robot.headGroup.rotation.y = active ? .27 : Math.sin(time * 1.4) * .08;
  robot.legL.hip.rotation.x = gait;
  robot.legR.hip.rotation.x = -gait;
  robot.legL.knee.rotation.x = Math.max(0, -gait);
  robot.legR.knee.rotation.x = Math.max(0, gait);
  robot.leftArm.shoulder.rotation.z = -.15;
  robot.rightArm.shoulder.rotation.z = active ? .8 : .15;
  robot.leftArm.shoulder.rotation.x = -gait * .6;
  robot.rightArm.shoulder.rotation.x = active ? -.50 : gait * .6;
  robot.rightArm.elbow.rotation.x = working ? -1.05 + Math.sin(time * 7) * .18 : active ? -.75 : -.14;
  robot.leftArm.elbow.rotation.x = -.14;
  for(const arm of [robot.leftArm,robot.rightArm]){
    for(const {hinge,sign} of arm.jaws) hinge.rotation.z=sign*.14;
  }
}

// Coordinated two-handed magnetic manipulation. The clamps open during
// acquisition, close on the field lock and open again during release.
export function poseMagnoGrip(robot,{grip=0,lift=0,slide=0,progress=0,hasSecond=false,working=true,heading=0}={}){
  const opening=working ? .15+.85*(1-grip) : .30;
  robot.body.rotation.x=-.08*grip;
  robot.headGroup.rotation.y=(slide-.5)*.37+Math.sign(heading)*.27;
  robot.root.rotation.y=heading;
  const spread=hasSecond ? .84 : .35;
  for(const [arm,sign] of [[robot.leftArm,-1],[robot.rightArm,1]]){
    arm.shoulder.rotation.set(-.72-.6*lift,0,sign*(.26+spread*grip));
    arm.elbow.rotation.x=-.32-.65*grip;
    for(const {hinge,sign:jawSign} of arm.jaws) hinge.rotation.z=jawSign*opening*.64;
  }
  robot.legL.hip.rotation.x=robot.legR.hip.rotation.x=-.045*grip;
  robot.legL.knee.rotation.x=robot.legR.knee.rotation.x=.09*grip;
}

// Two-link reach in the body coordinate frame, using the existing shoulder and
// elbow pivots. The clamp anchor follows the near face of the carried value.
function aimClamp(robot,arm,target,weight,side) {
  robot.root.updateMatrixWorld(true);
  const local=robot.body.worldToLocal(target.clone());
  const start=arm.shoulder.position.clone(), delta=local.clone().sub(start);
  const l1=Math.abs(arm.elbow.position.y),l2=Math.abs(arm.hand.position.y)+.095;
  const d=THREE.MathUtils.clamp(delta.length(),.08,l1+l2-.002);
  const unit=delta.normalize();
  const bend=new THREE.Vector3(side*.78,-.45,.12);
  bend.addScaledVector(unit,-bend.dot(unit)).normalize();
  const along=(l1*l1-l2*l2+d*d)/(2*d);
  const off=Math.sqrt(Math.max(0,l1*l1-along*along));
  const elbow=unit.clone().multiplyScalar(along).addScaledVector(bend,off);
  const down=new THREE.Vector3(0,-1,0);
  const shoulderQ=new THREE.Quaternion().setFromUnitVectors(down,elbow.clone().normalize());
  const elbowDir=unit.clone().multiplyScalar(d).sub(elbow).normalize().applyQuaternion(shoulderQ.clone().invert());
  const elbowQ=new THREE.Quaternion().setFromUnitVectors(down,elbowDir);
  arm.shoulder.quaternion.slerp(shoulderQ,weight);
  arm.elbow.quaternion.slerp(elbowQ,weight);
}
export function carryMagnoGrip(robot,block,{width=.8,height=1.5,grip=0,lift=0,slide=0,dt=1/60,time=0}={}){
  const front=block.z+width*.5;
  const at=new THREE.Vector3(block.x,.025,front+.38*robot.root.scale.x);
  walkRobot(robot,at,{dt,time,active:true,working:true});
  const lock=THREE.MathUtils.smoothstep(grip,.20,.85);
  const targetY=THREE.MathUtils.clamp(block.y+height*.46,block.y+.11,block.y+Math.max(.12,height-.10));
  const floorBody=at.y+1.23*robot.root.scale.x;
  // A low block requires a modest crouch rather than an arm aimed at empty air.
  const crouch=Math.max(0,Math.min(.19,(floorBody-.27-targetY)))*lock;
  robot.root.position.x=THREE.MathUtils.lerp(robot.root.position.x,at.x,lock);
  robot.root.position.z=THREE.MathUtils.lerp(robot.root.position.z,at.z,lock);
  robot.root.position.y=THREE.MathUtils.lerp(robot.root.position.y,floorBody-crouch,lock);
  poseMagnoGrip(robot,{grip,lift,slide,hasSecond:false,heading:Math.PI});
  robot.legL.knee.rotation.x+=crouch*.8;robot.legR.knee.rotation.x+=crouch*.8;
  for(const [arm,side] of [[robot.leftArm,-1],[robot.rightArm,1]]){
    const target=new THREE.Vector3(block.x-side*Math.min(.29,width*.36),targetY,front+.025);
    aimClamp(robot,arm,target,lock,side);
  }
}
