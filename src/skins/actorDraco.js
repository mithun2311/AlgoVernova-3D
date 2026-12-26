// Vite emits this decoder from the already-installed, pinned Three.js package.
// Keep the decoder same-origin and avoid requiring CDN or WASM CSP changes.
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import decoderURL from 'three/addons/libs/draco/gltf/draco_decoder.js?url';
export function makeActorDraco(){
  const d=new DRACOLoader().setDecoderConfig({type:'js'}).setWorkerLimit(1);
  // Three r170's loader expects a directory of known decoder filenames.
  // Vite fingerprints assets, so resolve that single filename here.
  d._loadLibrary=(name)=>{
    if(name!=='draco_decoder.js')return Promise.reject(Error('Unexpected Draco decoder file: '+name));
    return fetch(decoderURL).then(r=>{if(!r.ok)throw Error('Draco decoder HTTP '+r.status);return r.text();});
  };
  return d;
}
