import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function recordedResult(step){
  return step?.returnInfo || step?.resultRegisters?.at(-1) || null;
}
export function arrayLayout(count,reserve=false){
  const spacing=Math.min(1.15,(reserve?7.2:9.4)/Math.max(1,count));
  const startX=-((count-1)*spacing)/2-(reserve?1.08:0);
  return {spacing,startX,barWidth:Math.min(.82,spacing*.76),
    platformWidth:Math.max(6.5,count*spacing+(reserve?3.3:1.4)),
    registerX:startX+Math.max(0,count-1)*spacing+1.60};
}

// Dedicated real Three.js solid: a computation is never added to arr[].
export function createResultBlock3D(){
  const root=new THREE.Group();
  const mesh=new THREE.Mesh(new RoundedBoxGeometry(1.72,1.32,.92,4,.10),new THREE.MeshStandardMaterial({color:0x16a75b,emissive:0x075e32,emissiveIntensity:.52,roughness:.28,metalness:.25}));
  mesh.position.y=.66;mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
  const base=new THREE.Mesh(new RoundedBoxGeometry(1.96,.1,1.18,3,.04),new THREE.MeshStandardMaterial({color:0x113c2a,emissive:0x0e4f2e,roughness:.4}));
  base.position.y=.055;root.add(base);
  const labelMat=new THREE.SpriteMaterial({transparent:true,depthWrite:false,depthTest:false,toneMapped:false,fog:false});
  const label=new THREE.Sprite(labelMat);label.scale.set(1.84,.95,1);label.position.set(0,.73,.55);root.add(label);
  root.visible=false;let key='';
  function update(info){
    root.visible=!!info;if(!info)return;
    const value=typeof info.value==='string'?JSON.stringify(info.value):Array.isArray(info.value)?JSON.stringify(info.value):String(info.value);
    const k=info.name+'\n'+value+'\n'+info.kind;if(k===key)return;key=k;
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;const ctx=canvas.getContext('2d');
    ctx.fillStyle='#dcfce7';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 44px system-ui';ctx.fillText(info.name,256,57,470);
    ctx.fillStyle='#ffffff';ctx.font='800 '+Math.max(28,Math.min(88,460/Math.max(1,value.length)*1.7))+'px system-ui';ctx.fillText(value,256,138,470);
    ctx.fillStyle='#b8fbd2';ctx.font='500 25px system-ui';ctx.fillText(info.kind==='computed'?'COMPUTED VALUE':info.kind==='printed'?'PRINTED OUTPUT':'RETURN VALUE',256,220,470);
    labelMat.map?.dispose();labelMat.map=new THREE.CanvasTexture(canvas);labelMat.map.colorSpace=THREE.SRGBColorSpace;labelMat.needsUpdate=true;
  }
  return {root,mesh,label,update};
}
