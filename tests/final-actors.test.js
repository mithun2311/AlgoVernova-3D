import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Worker as NodeWorker} from 'node:worker_threads';
import {resolveObjectURL} from 'node:buffer';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {ACTOR_MODELS,makeFinalActor,installFinalActor,placeActor,updateFinalActor,actorAnchor,disposeFinalActor} from '../src/skins/finalActors.js';

// Headless parsing validates embedded buffers, skeletons and clip bindings.
// Image pixels / GPU rendering must be tested separately in a real browser.
globalThis.self=globalThis;
globalThis.Worker=class {
 constructor(url){
  this.pending=[];this.closed=false;
  resolveObjectURL(url).text().then(code=>{
   if(this.closed)return;
   this.worker=new NodeWorker("const {parentPort}=require('node:worker_threads');globalThis.self=globalThis;globalThis.postMessage=(message,transfer)=>parentPort.postMessage(message,transfer);globalThis.onmessage=null;parentPort.on('message',data=>globalThis.onmessage?.({data}));\n"+code,{eval:true});
   this.worker.on('message',data=>this.onmessage?.({data}));
   for(const [data,transfer] of this.pending)this.worker.postMessage(data,transfer);this.pending=[];
  });
 }
 postMessage(data,transfer){if(this.worker)this.worker.postMessage(data,transfer);else this.pending.push([data,transfer]);}
 terminate(){this.closed=true;this.worker?.terminate();}
};
globalThis.createImageBitmap=async()=>({width:2,height:2,close(){}});
const expected={robot:[],spider:['Idle','Walk','Wave','Grip'],cat:['Idle','Walk','Tail_Swish'],puppy:['Idle','Walk']};
for(const [id,c] of Object.entries(ACTOR_MODELS)){
 test(id+' loads the finalized skinned GLB, updates rig and releases resources',async()=>{
  const bytes=readFileSync(new URL('../public/actors/'+c.file,import.meta.url));
  assert.ok(bytes.length<12_000_000);
  const len=bytes.readUInt32LE(12),doc=JSON.parse(bytes.subarray(20,20+len));
  assert.ok(doc.skins?.length);assert.deepEqual((doc.animations||[]).map(a=>a.name),expected[id]);
  const loader=new GLTFLoader();let draco;
  if(id==='puppy'){
   draco=new DRACOLoader().setDecoderConfig({type:'js'}).setWorkerLimit(1);
   draco._loadLibrary=async()=>readFileSync(new URL('../node_modules/three/examples/jsm/libs/draco/gltf/draco_decoder.js',import.meta.url),'utf8');
   loader.setDRACOLoader(draco);
  }
  let gltf;try{gltf=await new Promise((resolve,reject)=>loader.parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'',resolve,reject));}finally{draco?.dispose();}

  const actor=makeFinalActor(id,{load:false});assert.ok(installFinalActor(actor,gltf));
  assert.ok(actor.ready);assert.ok(actor.bones.size>10);
  placeActor(actor,new THREE.Vector3(0,.025,1),Math.PI,1/60);
  const target=new THREE.Vector3(.2,.7,0);
  for(let i=0;i<80;i++)updateFinalActor(actor,{dt:1/60,time:i/60,mode:i<20?'walk':id==='cat'||id==='puppy'?'push':'grip',grip:.9,target});
  assert.ok(actorAnchor(actor,c.head).toArray().every(Number.isFinite));
  for(const b of actor.bones.values())assert.ok(b.quaternion.toArray().every(Number.isFinite));
  disposeFinalActor(actor);assert.ok(actor.disposed);
 });
}
