// Pure, testable motion planning. All paths reflect actual recorded changes.
export const MOTION_DURATION = Object.freeze({spider:1.05,cat:1.0,puppy:1.10,robot:1.15,exam:.52});
export const clamp01 = value => Math.max(0,Math.min(1,value));
export const ease = value => { const v=clamp01(value);return v*v*(3-2*v); };
const phase = (p,a,b) => ease((p-a)/(b-a));
const same = Object.is;
function parseKey(key) {
  if(typeof key!=='string') return null;
  const colon=key.lastIndexOf(':');
  const index=Number(key.slice(colon+1));
  return colon>=0 && Number.isInteger(index) ? {prefix:key.slice(0,colon),index} : null;
}
export function consecutiveStep(previousKey,currentKey) {
  const a=parseKey(previousKey),b=parseKey(currentKey);
  return !!a&&!!b&&a.prefix===b.prefix&&Math.abs(b.index-a.index)===1;
}

export function planBlockMotion(previous,current,{adjacent=true,explicit=true}={}) {
  const arr=current?.arr;
  if(!Array.isArray(arr)) return null;
  const result={moves:{},kinds:{}};
  const add=(to,from,kind)=>{
    if(Number.isInteger(to)&&Number.isInteger(from)&&to>=0&&from>=0&&to<arr.length&&from<arr.length&&arr[to]!=null){
      result.moves[to]=from;result.kinds[to]=kind;
    }
  };
  // Explicit tile moves represent a traced operation, not a guessed permutation.
  if(explicit&&current.tiles&&current.moves){
    Object.entries(current.moves).forEach(([to,from])=>add(Number(to),from,'transfer'));
    return Object.keys(result.moves).length?result:null;
  }
  if(!adjacent||current.tiles||current.scalarStage||!Array.isArray(previous)||previous.length!==arr.length)return null;
  const changed=arr.map((value,i)=>same(value,previous[i])?-1:i).filter(i=>i>=0);
  if(!changed.length)return null;
  if(changed.length===2){
    const [a,b]=changed;
    if(!same(previous[a],previous[b])&&same(previous[a],arr[b])&&same(previous[b],arr[a])){
      add(a,b,'swap');add(b,a,'swap');return result;
    }
  }
  // Shift/copy markers are not necessarily swaps. A destination may acquire
  // a duplicate while the source remains in place.
  const marked=(current.swap||[]).filter(i=>Number.isInteger(i)&&i>=0&&i<arr.length);
  for(const to of changed){
    const candidates=marked.filter(from=>from!==to&&same(previous[from],arr[to]));
    if(/^(shift|copy)$/.test(current.mark||'')&&candidates.length===1&&marked.includes(to)) add(to,candidates[0],'copy');
    else add(to,to,'write');
  }
  return Object.keys(result.moves).length?result:null;
}

export function motionPhase(id,p) {
  p=clamp01(p);
  if(id==='robot'){
    return {slide:phase(p,.31,.74),grip:phase(p,.08,.22)*(1-phase(p,.87,1)),lift:phase(p,.20,.34)*(1-phase(p,.73,.90)),impact:Math.sin(Math.PI*clamp01((p-.86)/.14))};
  }
  if(id==='cat') {
    return {slide:phase(p,.24,.78),grip:phase(p,.13,.27)*(1-phase(p,.56,.86)),lift:Math.sin(Math.PI*phase(p,.20,.79)),impact:Math.sin(Math.PI*clamp01((p-.16)/.40))};
  }
  if(id==='puppy'){
    return {slide:phase(p,.18,.83),grip:phase(p,.07,.19)*(1-phase(p,.79,.96)),lift:Math.sin(Math.PI*phase(p,.18,.83)),impact:Math.sin(Math.PI*clamp01((p-.20)/.70))};
  }
  const slide=phase(p,.16,.84);
  return {slide,grip:phase(p,0,.16)*(1-phase(p,.84,1)),lift:Math.sin(Math.PI*slide),impact:Math.sin(Math.PI*slide)};
}

export function blockPose(id,p,{sourceX,targetX,width=.8,primary=true,kind='swap'}){
  const q=motionPhase(id,p), direction=primary?1:-1;
  const span=Math.max(.26,width+.15);
  const x=q.slide===1?0:(sourceX-targetX)*(1-q.slide);
  const arc=q.slide===0||q.slide===1?0:Math.sin(Math.PI*q.slide);
  if(kind==='write'){
    // A newly computed value has no source block to swap with.
    return {x:0,y:.22*q.lift,z:0,rx:0,ry:0,rz:0,cocoon:0,flash:q.grip};
  }
  switch(id){
    case 'robot':
      return {x,y:q.lift*(primary ? .85 : 1.12),z:direction*span*arc,rx:0,ry:direction*.12*arc,rz:0,cocoon:0,flash:q.grip};
    case 'cat':
      // A brisk paw swat followed by a small tipping recovery on the platform.
      return {x,y:primary ? .07*arc : .12*arc,z:direction*span*arc,rx:0,ry:direction*.24*arc,rz:direction*.18*arc*Math.sin(q.slide*7),cocoon:0,flash:q.impact};
    case 'puppy':
      // The nose pushes the primary block; the other makes a soft fetch-hop.
      return {x,y:primary?0:Math.pow(arc,1.4)*.86,z:direction*span*arc,rx:0,ry:0,rz:primary?0:direction*.10*arc,cocoon:0,flash:q.impact};
    case 'spider':
      return {x,y:arc*(primary?1.12:.72),z:direction*span*arc,rx:0,ry:direction*.48*arc,rz:direction*.12*arc,cocoon:q.grip,flash:q.grip};
    default:
      return {x,y:.12*arc,z:direction*span*arc,rx:0,ry:0,rz:0,cocoon:0,flash:0};
  }
}
