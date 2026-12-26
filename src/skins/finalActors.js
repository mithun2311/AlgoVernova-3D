import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const ACTOR_MODELS=Object.freeze({
  robot:{file:'magnogrip.glb',height:2.2,yaw:0,minY:0,maxY:2.009,hips:'Hips',head:'Head',hands:['Hand_L','Hand_R'],arms:[['UpperArm_L','Forearm_L'],['UpperArm_R','Forearm_R']],legs:[['Thigh_L','Shin_L'],['Thigh_R','Shin_R']]},
  spider:{file:'nexaris.glb',height:2.45,yaw:0,minY:0,maxY:1.852,hips:'Hips',head:'Head',hands:['LeftHand','RightHand'],arms:[['LeftUpperArm','LeftLowerArm'],['RightUpperArm','RightLowerArm']]},
  cat:{file:'persian-cat.glb',height:1.65,yaw:Math.PI/2,minY:-1.019,maxY:1.086,head:'head',neck:'neck',paws:['front_paw_L','front_paw_R'],fore:[['front_upper_L','front_lower_L'],['front_upper_R','front_lower_R']]},
  puppy:{file:'beagle.glb',height:1.35,yaw:0,minY:-.002,maxY:.564,head:'head',neck:'neck',tail:['tail1','tail2','tail3','tail4']},
});
const key=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,'');
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=THREE.MathUtils.clamp;
function release(node){
  const rs=new Set();
  node?.traverse(o=>{if(o.geometry)rs.add(o.geometry);if(o.isSkinnedMesh)o.skeleton?.dispose();for(const m of [].concat(o.material||[])){rs.add(m);for(const v of Object.values(m))if(v?.isTexture)rs.add(v);}});
  rs.forEach(r=>r.dispose());
}
export function modelPath(id,base=import.meta.env?.BASE_URL||'/'){return base+'actors/'+ACTOR_MODELS[id].file+'?v=6';}
function marker(){
  const m=new THREE.Mesh(new THREE.TorusGeometry(.24,.025,8,32),new THREE.MeshBasicMaterial({color:0x63e8ff,toneMapped:false,transparent:true,opacity:.7}));
  m.rotation.x=-Math.PI/2;m.position.y=.035;return m;
}
export function makeFinalActor(id,{scale=1,load=true}={}){
  const config=ACTOR_MODELS[id];if(!config)throw Error('Unknown actor '+id);
  const root=new THREE.Group();root.name='Actor:'+id;root.scale.setScalar(scale);
  const pending=marker();root.add(pending);
  const actor={id,root,config,pending,bones:new Map(),rest:new Map(),actions:new Map(),mode:null,disposed:false,ready:false,lastPosition:null,walkPhase:0,speed:0};
  if(load&&typeof window!=='undefined'){
    (async()=>{
      const loader=new GLTFLoader();let draco;
      try{
        if(id==='puppy'){const {makeActorDraco}=await import('./actorDraco.js');draco=makeActorDraco();loader.setDRACOLoader(draco);}
        if(actor.disposed)return;
        const gltf=await loader.loadAsync(modelPath(id));
        if(actor.disposed){release(gltf.scene);return;}
        if(!installFinalActor(actor,gltf))throw Error('Unsupported rig: '+config.file);
      } catch(err){if(!actor.disposed){pending.material.color.setHex(0xf59e0b);console.warn('Actor asset unavailable:',config.file,err);}}
      finally{draco?.dispose();}
    })();
  }
  return actor;
}
export function installFinalActor(actor,gltf){
  if(actor.disposed){release(gltf.scene);return false;}
  const {config:c}=actor;
  gltf.scene.traverse(n=>{if(n.isBone)actor.bones.set(key(n.name),n);});
  if(!actor.bones.has(key(c.head))){release(gltf.scene);return false;}
  const box=new THREE.Group(),pivot=new THREE.Group(),s=c.height/(c.maxY-c.minY);
  pivot.rotation.y=c.yaw;pivot.scale.setScalar(s);pivot.position.y=-c.minY*s;box.add(pivot);pivot.add(gltf.scene);actor.root.add(box);
  actor.visual=box;actor.asset=gltf.scene;actor.pending.visible=false;
  gltf.scene.traverse(n=>{
    if(n.isMesh){
      n.receiveShadow=true;n.castShadow=actor.id==='robot'||actor.id==='spider'||!String(n.name).toLowerCase().includes('fur');
      // The fur material remains alpha-masked: no conversion to opaque hair.
      if(n.isSkinnedMesh)n.frustumCulled=false;
    }
  });
  actor.bones.forEach(b=>actor.rest.set(b,{q:b.quaternion.clone(),p:b.position.clone(),s:b.scale.clone()}));
  actor.mixer=new THREE.AnimationMixer(gltf.scene);
  for(const clip of gltf.animations||[])actor.actions.set(key(clip.name),actor.mixer.clipAction(clip));
  if(actor.id==='puppy'){
    actor.root.updateMatrixWorld(true);
    const head=bone(actor,c.head),tip=new THREE.Object3D();
    // Calibrated against the finalized beagle's actual muzzle bounds.
    tip.position.copy(head.worldToLocal(gltf.scene.localToWorld(V(-.02,.42,.248))));
    head.add(tip);actor.nose=tip;
  }
  actor.ready=true;return true;
}
const bone=(actor,name)=>actor.bones.get(key(name));
function restore(actor){for(const [b,r] of actor.rest){b.quaternion.copy(r.q);b.position.copy(r.p);b.scale.copy(r.s);}}
function play(actor,name,dt,rate=1){
  const next=actor.actions.get(key(name))||actor.actions.get('idle');
  if(next&&next!==actor.mode){const prev=actor.mode;next.reset().setEffectiveWeight(1).setEffectiveTimeScale(rate).play();if(prev)prev.crossFadeTo(next,.16,false);actor.mode=next;}
  if(next)next.setEffectiveTimeScale(rate);
  actor.mixer?.update(dt);
}
function rotateWorld(b,axis,angle){
  if(!b||!Number.isFinite(angle))return;
  const parentQ=b.parent?.getWorldQuaternion(new THREE.Quaternion())||new THREE.Quaternion();
  const q=new THREE.Quaternion().setFromAxisAngle(axis.clone().applyQuaternion(parentQ.clone().invert()).normalize(),angle);
  b.quaternion.premultiply(q);b.updateMatrixWorld(true);
}
function aim(actor,chain,end,target,weight){
  const eff=bone(actor,end);if(!eff||!target||weight<=0)return;
  // Bounded CCD in world space, using actual imported joints (not proxy geometry).
  for(let i=0;i<4;i++)for(const name of [...chain].reverse()){
    const j=bone(actor,name);if(!j)continue;
    actor.root.updateMatrixWorld(true);
    const p=j.getWorldPosition(V()),a=eff.getWorldPosition(V()).sub(p),b=target.clone().sub(p);
    if(a.lengthSq()<1e-8||b.lengthSq()<1e-8)continue;
    a.normalize();b.normalize();const axis=a.clone().cross(b);const len=axis.length();
    if(len<1e-7)continue;
    const angle=Math.min(.30,Math.atan2(len,clamp(a.dot(b),-1,1)))*clamp(weight,0,1);
    rotateWorld(j,axis.divideScalar(len),angle);
  }
}
export function actorAnchor(actor,name,fallback=V(0,.7,.2)){
  const b=bone(actor,name);return b?b.getWorldPosition(V()):actor.root.localToWorld(fallback.clone());
}
export function placeActor(actor,pos,heading,dt){
  const root=actor.root;
  if(!actor.lastPosition){root.position.copy(pos);root.rotation.y=heading;actor.lastPosition=root.position.clone();}
  else{
    const prev=root.position.clone();root.position.lerp(pos,1-Math.exp(-dt*16));
    const delta=Math.atan2(Math.sin(heading-root.rotation.y),Math.cos(heading-root.rotation.y));root.rotation.y+=delta*(1-Math.exp(-dt*17));
    actor.speed=THREE.MathUtils.lerp(actor.speed,Math.hypot(root.position.x-prev.x,root.position.z-prev.z)/Math.max(dt,.001),.35);
    actor.lastPosition.copy(root.position);
  }
  root.updateMatrixWorld(true);
}
function forwardRight(actor){return V(1,0,0).applyQuaternion(actor.root.quaternion);}
export function updateFinalActor(actor,{dt,time=0,mode='idle',grip=0,target=null,secondary=null,targets=null,direction=1}={}){
  if(!actor.ready||actor.disposed)return;
  const c=actor.config;const walking=mode==='walk'||(mode!=='grip'&&actor.speed>.16)||(actor.id==='robot'&&actor.speed>.20);const w=clamp(grip,0,1);
  // Pose from the authored rest transforms each frame, so procedural offsets never accumulate.
  restore(actor);
  play(actor,mode==='grip'&&actor.id==='spider'?'Grip':walking?'Walk':'Idle',dt,walking?clamp(actor.speed/1.2,.65,2.5):1);
  actor.root.updateMatrixWorld(true);
  const side=forwardRight(actor);
  if(actor.id==='robot'){
    actor.walkPhase+=dt*clamp(actor.speed*7,2,13);
    const swing=walking?Math.sin(actor.walkPhase)*.25:0;
    c.legs.forEach(([hip,knee],i)=>{const g=swing*(i===0?1:-1)*(1-.35*w);rotateWorld(bone(actor,hip),side,g-(mode==='grip'?.12*w:0));rotateWorld(bone(actor,knee),side,Math.max(0,-g)+.16*w);});
    c.arms.forEach(([shoulder],i)=>rotateWorld(bone(actor,shoulder),side,-swing*(i===0?1:-1)*.6));
    if(target&&mode==='grip'){
      c.arms.forEach((chain,i)=>aim(actor,chain,c.hands[i],targets?.[i]||target,w));
      for(const [name,b] of actor.bones)if(/(index|middle|ring|pinky|little|thumb)[123]/.test(name)&&w>.05){const sign=name.endsWith('l')?1:-1;b.rotateX(sign*.17*w);}
    }
  } else if(actor.id==='spider'){
    if(target&&mode==='grip'){
      aim(actor,c.arms[1],c.hands[1],target,Math.max(.65,w));
      if(secondary)aim(actor,c.arms[0],c.hands[0],secondary,Math.max(.65,w));
    }
  } else if(actor.id==='cat'){
    if(target&&mode==='push'){const i=direction>0?0:1;aim(actor,c.fore[i],c.paws[i],target,w);}
  } else if(actor.id==='puppy'){
    if(mode==='push'){rotateWorld(bone(actor,c.neck),side,.22*w);rotateWorld(bone(actor,c.head),side,.17*w);
      if(actor.nose&&target){actor.root.updateMatrixWorld(true);const tip=actor.nose.getWorldPosition(V());const dx=target.x-tip.x,dz=target.z-tip.z;const dist=Math.hypot(dx,dz);if(dist<.48){const k=Math.min(.20,w*.20);actor.root.position.x+=dx*k;actor.root.position.z+=dz*k;}}
    }
    c.tail.forEach((name,i)=>{const b=bone(actor,name);if(b)rotateWorld(b,V(0,1,0),Math.sin(time*8-i*.6)*.06);});
  }
  actor.root.updateMatrixWorld(true);
}
export function disposeFinalActor(actor){
  if(!actor||actor.disposed)return;actor.disposed=true;actor.mixer?.stopAllAction();if(actor.asset)actor.mixer?.uncacheRoot(actor.asset);actor.root.removeFromParent();release(actor.root);
}
// One active rig per stage. A switch releases the old GPU resources and a late
// loader completion cannot resurrect a departed character.
export function actorSlot(scene,scale=1){
  let actor=null;
  return {select(id){if(actor?.id!==id){disposeFinalActor(actor);actor=ACTOR_MODELS[id]?makeFinalActor(id,{scale}):null;if(actor)scene.add(actor.root);}return actor;},dispose(){disposeFinalActor(actor);actor=null;}};
}
