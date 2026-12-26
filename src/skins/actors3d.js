import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Original Blender geometry is loaded into this articulated rig. Tiny
// procedural fallback silhouettes are also original and require no textures.
function ell(rx,ry,rz,mat,w=20,h=14){
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,w,h),mat);
  m.scale.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;return m;
}
function place(parent,mesh,x,y,z){mesh.position.set(x,y,z);parent.add(mesh);return mesh;}
function pivot(parent,name,x,y,z,parts){
  const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);parts[name+'_visual']=g;return g;
}
const material=color=>new THREE.MeshStandardMaterial({color,roughness:.69});
function resources(object,set){
  object.traverse(n=>{if(n.geometry)set.add(n.geometry);for(const m of [].concat(n.material||[])){set.add(m);for(const v of Object.values(m))if(v?.isTexture)set.add(v);}});
}
function dispose(object){const set=new Set();resources(object,set);set.forEach(r=>r.dispose());}
export function stopActorVisual(actor){if(actor)actor.root.userData.visualDisposed=true;}
export function installActorVisual(actor,scene){
  const entries=Object.entries(actor.parts);
  const visuals=entries.map(([name])=>scene.getObjectByName(name));
  if(actor.root.userData.visualDisposed||visuals.some(v=>!v)){dispose(scene);return false;}
  const old=new Set();
  entries.forEach(([,joint],i)=>{
    for(const ch of [...joint.children]){
      if(ch.isMesh||ch.isLine){resources(ch,old);joint.remove(ch);}
    }
    const part=visuals[i];part.removeFromParent();part.position.set(0,0,0);
    part.traverse(n=>{if(n.isMesh){n.castShadow=!n.name.includes('groomed directional coat');n.receiveShadow=true;if(n.material?.vertexColors)n.material.side=THREE.DoubleSide;}});
    joint.add(part);
  });
  old.forEach(r=>r.dispose());dispose(scene);
  actor.root.userData.visualReady=true;return true;
}
function load(actor,file){
  if(typeof window==='undefined')return actor;
  // Hide the simplified preview during asynchronous asset loading.
  // Keep the original procedural rig only as a network-error fallback.
  const pendingMeshes=[];
  for (const joint of Object.values(actor.parts)) {
    for (const mesh of joint.children) {
      if (mesh.isMesh || mesh.isLine) { pendingMeshes.push(mesh); mesh.visible=false; }
    }
  }
  const restoreFallback=()=>{if(!actor.root.userData.visualDisposed)pendingMeshes.forEach(mesh=>{mesh.visible=true;});};
  new GLTFLoader().load((import.meta.env?.BASE_URL||'/')+'actors/'+file+'.glb?v=52',gltf=>{
    if(!installActorVisual(actor,gltf.scene)&&!actor.root.userData.visualDisposed){restoreFallback();console.warn('Actor rig missing visual parts:',file);}
  },undefined,e=>{if(!actor.root.userData.visualDisposed){restoreFallback();console.warn('Using original lightweight fallback:',file,e);}});
  return actor;
}

export function createWebShift3D(){
  const root=new THREE.Group(),parts={};
  const body=pivot(root,'body',0,0,0,parts);
  const suit=material(0x124354),amber=material(0xd08425),visor=material(0x23c9be);
  place(body,ell(.24,.46,.14,suit),0,.02,0);place(body,ell(.14,.10,.16,amber),0,.28,.05);
  const headGroup=pivot(body,'head',0,.72,.02,parts);
  place(headGroup,ell(.128,.178,.125,suit),0,0,0);place(headGroup,ell(.12,.032,.05,visor),0,.025,.108);
  function arm(side,sign){
    const shoulder=pivot(body,'shoulder'+side,sign*.335,.4,0,parts);
    place(shoulder,ell(.083,.19,.083,suit),0,-.16,0);
    const elbow=pivot(shoulder,'elbow'+side,0,-.36,0,parts);
    place(elbow,ell(.06,.17,.06,suit),0,-.15,0);
    const hand=pivot(elbow,'hand'+side,0,-.33,0,parts);
    place(hand,ell(.045,.073,.035,amber),0,-.045,0);return {shoulder,elbow,hand};
  }
  function leg(side,sign){
    const hip=pivot(body,'hip'+side,sign*.115,-.4,0,parts);
    place(hip,ell(.105,.24,.10,suit),0,-.22,0);
    const knee=pivot(hip,'knee'+side,0,-.46,0,parts);
    place(knee,ell(.075,.23,.073,suit),0,-.21,0);
    place(knee,ell(.062,.052,.135,amber),0,-.44,.05);return {hip,knee};
  }
  const leftArm=arm('L',-1),rightArm=arm('R',1),legL=leg('L',-1),legR=leg('R',1);
  const rope=new THREE.Mesh(new THREE.CylinderGeometry(.014,.014,8,8),new THREE.MeshStandardMaterial({color:0xb1fff4,emissive:0x3fcfc7,emissiveIntensity:.45}));
  rope.position.y=4.4;root.add(rope);
  return load({root,parts,body,headGroup,rope,leftArm,rightArm,leftHand:leftArm.hand,rightHand:rightArm.hand,legL,legR},'webshift-original');
}
// Old source imports and share-link skin IDs remain compatible, but the visible
// character is WebShift, an original design, not a licensed superhero.
export const createSpiderMan3D=createWebShift3D;

function animal(cat){
  const root=new THREE.Group(),parts={},body=pivot(root,'body',0,0,0,parts);
  const coat=material(cat?0xb86c2c:0xd4a15c),dark=material(0x2a2422);
  const y=cat?.44:.54, hz=cat?.54:.64, hy=cat?.69:.91;
  place(body,ell(cat?.18:.22,cat?.19:.23,cat?.46:.53,coat),0,y,-.02);
  place(body,ell(.12,.18,.15,coat),0,hy-.15,hz-.1);
  const headGroup=pivot(body,'head',0,hy,hz,parts);
  place(headGroup,ell(.15,.143,.15,coat),0,0,0);
  place(headGroup,ell(.085,.065,cat?.07:.148,coat),0,-.045,cat?.13:.21);
  const noseZ=cat?.21:.39;
  place(headGroup,ell(.032,.024,.025,dark),0,-.035,noseZ-.02);
  const nose=new THREE.Object3D();nose.position.set(0,-.035,noseZ);headGroup.add(nose);
  const mouth=new THREE.Object3D();mouth.position.set(0,-.10,cat?.16:.32);headGroup.add(mouth);
  const ears=[-1,1].map((sign,i)=>{
    const e=pivot(headGroup,'ear'+(i?'R':'L'),sign*(cat?.115:.152),cat?.118:.06,-.018,parts);
    if(cat){const mesh=new THREE.Mesh(new THREE.ConeGeometry(.065,.15,5),coat);place(e,mesh,sign*.02,.05,0);}
    else place(e,ell(.046,.14,.082,coat),sign*.03,-.12,0);
    place(headGroup,ell(.023,.019,.012,dark),sign*.086,.025,.135);return e;
  });
  function limb(back,sign,side){
    const x=back?(cat?.155:.165):(cat?.125:.145),ly=back?(cat?.29:.35):(cat?.38:.46),z=back?(cat?-.28:-.35):(cat?.28:.34);
    const l=pivot(body,(back?'back':'front')+side,sign*x,ly,z,parts);
    const height=back?(cat?.26:.32):(cat?.35:.425);
    place(l,ell(.049,height*.50,.051,coat),0,-height*.5,0);
    place(l,ell(.048,.036,.072,coat),0,-height,.04);
    if(!back){const c=new THREE.Object3D();c.position.set(0,-height,.10);l.add(c);l.userData.contact=c;}
    return l;
  }
  const frontLegL=limb(false,-1,'L'),frontLegR=limb(false,1,'R'),backLegL=limb(true,-1,'L'),backLegR=limb(true,1,'R');
  const tail=pivot(body,'tail',0,cat?.44:.66,cat?-.47:-.54,parts);
  const tailMesh=ell(.042,.25,.045,coat);tailMesh.rotation.x=-.65;place(tail,tailMesh,0,.18,-.16);
  return load({root,parts,body,headGroup,ears,frontLegL,frontLegR,backLegL,backLegR,tail,nose,mouth,tongue:null},cat?'cat-original':'dog-original');
}
export const createCat3D=()=>animal(true);
export const createPuppy3D=()=>animal(false);

export function createPawBadge3D() {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0xfb7185, emissive: 0xe11d48, emissiveIntensity: 0.45, roughness: 0.3 });
  const pad = ell(0.15, 0.055, 0.13, m, 16, 10);
  g.add(pad);
  [[-0.15, 0.17], [-0.055, 0.25], [0.055, 0.25], [0.15, 0.17]].forEach(([x, z]) => {
    const toe = ell(0.055, 0.04, 0.07, m, 12, 8);
    toe.position.set(x, 0.01, z);
    g.add(toe);
  });
  return g;
}

export function createBoneBadge3D() {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0xfff7e6, emissive: 0xd6c9a8, emissiveIntensity: 0.25, roughness: 0.45 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 14), m);
  shaft.rotation.z = Math.PI / 2;
  g.add(shaft);
  [-0.215, 0.215].forEach((x) => {
    [-0.06, 0.06].forEach((z) => {
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), m);
      knob.position.set(x, 0, z);
      g.add(knob);
    });
  });
  return g;
}

export function createExamCone3D(colorHex) {
  const m = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.55, roughness: 0.25 });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 16), m);
  cone.rotation.x = Math.PI;
  return cone;
}

export function createWebCocoon3D() {
  const g = new THREE.Group();
  const wire = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1, 3, 6, 3),
    new THREE.MeshBasicMaterial({ color: 0x67f5ff, wireframe: true, transparent: true, opacity: 0.85 })
  );
  const film = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ color: 0x43d5ea, transparent: true, opacity: 0.22, depthWrite: false })
  );
  g.add(wire, film);
  g.userData.mats = [wire.material, film.material];
  g.userData.base = [0.85, 0.22];
  return g;
}

export function createWebRing3D() {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0x67f5ff, transparent: true, opacity: 0.85 });
  [0.55, 0.7].forEach((r) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 6, 24), mat);
    t.rotation.x = Math.PI / 2;
    g.add(t);
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.7, 4), mat);
    sp.rotation.z = Math.PI / 2;
    sp.rotation.y = -a;
    sp.position.set(Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35);
    g.add(sp);
  }
  return g;
}
