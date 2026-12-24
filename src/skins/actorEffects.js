import * as THREE from 'three';

// Self-contained local fields. No geometry connects Robot to a distant block.
export function createMagnoGripField(){
  const root=new THREE.Group(),rings=[];
  const material=new THREE.MeshBasicMaterial({color:0x65fae3,transparent:true,opacity:0,depthWrite:false,toneMapped:false});
  const accent=new THREE.MeshBasicMaterial({color:0xfbc56e,transparent:true,opacity:0,depthWrite:false,toneMapped:false});
  for(let i=0;i<3;i++){
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.68,i===1?.025:.014,8,56,i===1?Math.PI*1.72:Math.PI*2),material);
    ring.rotation.x=-Math.PI/2;root.add(ring);rings.push(ring);
  }
  const nodes=[];
  const nodeGeo=new THREE.BoxGeometry(.08,.065,.065);
  for(let i=0;i<8;i++){const node=new THREE.Mesh(nodeGeo,accent);root.add(node);nodes.push(node);}
  root.visible=false;
  return {root,rings,nodes,material,accent};
}
export function updateMagnoGripField(field,{x,y,z,height,width,grip,lift,time}){
  const radius=Math.max(.22,width*1.02);
  field.root.visible=grip>.015;
  if(!field.root.visible)return;
  field.root.position.set(x,y,z);
  field.material.opacity=.8*grip;
  field.accent.opacity=.95*grip;
  field.rings.forEach((ring,i)=>{
    const r=radius*(1+.10*Math.sin(time*8+i*1.9));
    ring.scale.setScalar(r/.68);
    ring.position.y=i===0?.04:i===1?height*.46:Math.max(.10,height-.04);
    ring.rotation.z=time*(i===1?-4:2)+i;
  });
  field.nodes.forEach((node,i)=>{
    const a=time*3+i*Math.PI/4;
    node.position.set(Math.cos(a)*radius,height*.12+lift*.12,Math.sin(a)*radius);
    node.rotation.y=-a;node.scale.setScalar(.5+.6*grip);
  });
}

// Paw-swipe and ground-dust cues use small pooled meshes, not ropes or beams.
export function createActorImpact(color){
  const root=new THREE.Group(),particles=[];
  const material=new THREE.MeshBasicMaterial({color,transparent:true,opacity:0,depthWrite:false,toneMapped:false});
  const geo=new THREE.SphereGeometry(.045,8,6);
  for(let i=0;i<9;i++){const dot=new THREE.Mesh(geo,material);root.add(dot);particles.push(dot);}
  root.visible=false;
  return {root,particles,material};
}
export function updateActorImpact(effect,{x,y,z,energy,time,kind}){
  effect.root.visible=energy>.015;
  if(!effect.root.visible)return;
  effect.root.position.set(x,y,z);
  effect.material.opacity=energy*(kind==='cat'?.85:.55);
  effect.particles.forEach((dot,i)=>{
    const a=i*.74;
    const r=(.16+i*.046)*(1+energy);
    dot.position.set(Math.cos(a)*r,kind==='cat'?.12+Math.sin(a)*.18*energy:.025+Math.abs(Math.sin(a+time*4))*.13*energy,Math.sin(a)*r*.68);
    dot.scale.setScalar(.55+energy*.7);
  });
}
