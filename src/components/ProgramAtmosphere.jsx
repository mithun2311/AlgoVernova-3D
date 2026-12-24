import { useEffect, useRef } from 'react';

// A single art direction: a deep-space observatory with a different
// illuminated landscape and geometry for each algorithm family.
const PALETTES = {
  graph: ['#35dfec', '#3e6cff', '#091632'],
  tree: ['#6ef1a6', '#2099b3', '#071f25'],
  sort: ['#ba8bff', '#f05aac', '#1d123b'],
  matrix: ['#6bbdff', '#aa7cff', '#101d3d'],
  dp: ['#ffbf78', '#c54bdf', '#2d1736'],
  digits: ['#ffcf87', '#f16a57', '#301b2b'],
  search: ['#55e6ff', '#3f89fb', '#092540'],
  recursive: ['#c6a4ff', '#6985ff', '#1f1642'],
  structure: ['#59e5bc', '#2e85c8', '#0b2932'],
  array: ['#51ebd1', '#596fff', '#0c2335'],
  text: ['#f4a6e3', '#6b9cff', '#281a37'],
  code: ['#82bfff', '#aa7bff', '#151c3b'],
};
export function programTheme(name = '', group = '', kind = '') {
  const n = String(name).toLowerCase(), k = String(kind || '');
  if (group === 'Trees' || /\b(bst|tree)\b/.test(n)) return 'tree';
  if (k.startsWith('graph') || group === 'Graphs') return 'graph';
  if (k === 'matrix' || group === 'Matrices') return 'matrix';
  if (group === 'Dynamic programming' || /knapsack|subsequence|kadane/.test(n)) return 'dp';
  if (group === 'Sorting' || /\bsort\b|_sort\b|bubblesort|quicksort/.test(n)) return 'sort';
  if (group === 'Divide and conquer' || /recurs/.test(n)) return 'recursive';
  if (k.startsWith('number') || /\b(digit|digits|prime|factorial|fibonacci|armstrong|gcd|power)\b/.test(n)) return 'digits';
  if (k === 'text') return 'text';
  if (group === 'Data structures' || /\b(stack|queue|linked)\b/.test(n)) return 'structure';
  if (/search|binary.?search/.test(n)) return 'search';
  if (k.startsWith('array') || group === 'Arrays and searching' || /\b(arr|array|nums|values)\b/.test(n)) return 'array';
  return 'code';
}
const hash = text => [...text].reduce((a,c) => Math.imul(a ^ c.charCodeAt(0),16777619) >>> 0,2166136261);
const alpha = (hex, opacity) => hex + Math.round(Math.max(0, Math.min(1, opacity)) * 255).toString(16).padStart(2,'0');

export default function ProgramAtmosphere({ name = '', group, kind, className = '' }) {
  const ref = useRef(null);
  const theme = programTheme(name, group, kind);
  const colors = PALETTES[theme];
  const local = className.includes('viewport');
  useEffect(() => {
    const canvas = ref.current, ctx = canvas?.getContext('2d');
    if (!ctx) return;
    const identity = hash(name + theme);
    let seed = identity, width = 0, height = 0, frame = 0, last = -100, visible = true;
    const rand = () => { seed = (Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296; };
    const phase = identity % 628 / 100;
    const stars = Array.from({length:local ? 82 : 150}, () => ({ x:rand(), y:rand(), r:.35+rand()*1.45, phase:rand()*6.28 }));
    const nodes = Array.from({length:14}, (_,i) => ({x:.10+rand()*.80,y:.09+rand()*.57,p:i*.71}));
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let pointer = {x:.65,y:.24};
    const move = event => { if (event.pointerType !== 'touch') pointer={x:event.clientX/innerWidth,y:event.clientY/innerHeight}; };
    const resize = () => {
      width=canvas.clientWidth; height=canvas.clientHeight;
      const dpr=Math.min(devicePixelRatio||1,1.5);
      canvas.width=Math.max(1,Math.round(width*dpr)); canvas.height=Math.max(1,Math.round(height*dpr));
      ctx.setTransform(dpr,0,0,dpr,0,0); draw(0);
    };
    function line(x1,y1,x2,y2,color,size=1) {
      ctx.strokeStyle=color; ctx.lineWidth=size;
      ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
    }
    function dot(x,y,r,color) {
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    }
    function glow(x,y,r,color,strength) {
      const gradient=ctx.createRadialGradient(x,y,0,x,y,Math.max(1,r));
      gradient.addColorStop(0,alpha(color,strength));gradient.addColorStop(.32,alpha(color,strength*.42));gradient.addColorStop(1,alpha(color,0));
      ctx.fillStyle=gradient;ctx.fillRect(0,0,width,height);
    }
    function draw(time) {
      const w=width,h=height;
      if(!w||!h)return;
      const [a,b,base]=colors, t=time*.00026+phase, span=Math.max(w,h);
      const sky=ctx.createLinearGradient(0,0,w*.7,h);
      sky.addColorStop(0,'#030713');sky.addColorStop(.50,base);sky.addColorStop(1,'#050915');
      ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
      glow(w*.18,h*.10,span*.65,b,.28);glow(w*.81,h*.34,span*.57,a,.25);
      glow(w*pointer.x,h*pointer.y,Math.min(w,h)*.53,a,.13);
      // Layered aurora folds, luminous edges, and a distinct horizon.
      for(let k=0;k<7;k++){
        const mid=h*(.10+k*.043);
        const shift=Math.sin(t*.45+k*.37)*h*.05;
        ctx.beginPath();ctx.moveTo(-w*.08,mid+h*.18);
        ctx.bezierCurveTo(w*.2,mid-h*.19+shift,w*.46,mid+h*.33,w*.73,mid+h*.07);
        ctx.bezierCurveTo(w*.91,mid-h*.10,w*1.04,mid-h*.01,w*1.10,mid-h*.07);
        const light=ctx.createLinearGradient(0,mid-h*.08,w,mid+h*.3);
        light.addColorStop(0,alpha(b,0));light.addColorStop(.31,alpha(b,.07+k*.009));light.addColorStop(.75,alpha(a,.17-k*.011));light.addColorStop(1,alpha(a,0));
        ctx.strokeStyle=light;ctx.lineWidth=h*(.026+k*.003);ctx.stroke();
        ctx.strokeStyle=alpha(k%2?a:b,.14-k*.009);ctx.lineWidth=1;ctx.stroke();
      }
      stars.forEach(p=>{
        const y=p.y*h, twinkle=.23+.18*Math.sin(t*2+p.phase);
        dot(p.x*w,y,p.r,alpha(p.phase>3?a:'#dbeaff',twinkle));
        if(p.r>1.6) dot(p.x*w,y,p.r*2.4,alpha(a,.065));
      });
      const horizon=h*.67, vx=w*.51;
      // A perspective data floor. Vanishing lines keep visual space coherent.
      glow(vx,horizon,span*.42,a,.14);
      for(let i=-12;i<=12;i++)line(vx+i*w*.014,horizon,vx+i*w*.13,h,alpha(a,.11),.75);
      for(let i=0;i<12;i++){
        const u=(i+((t*.9)%1))/12,y=horizon+(h-horizon)*u*u;
        line(0,y,w,y,alpha(b,.04+.14*u),.9);
      }
      // Topic-specific forms, deliberately behind foreground UI.
      if(theme==='digits'||theme==='recursive'){
        const cx=w*.76,cy=h*.35,r=Math.min(w,h)*.44;
        for(let i=0;i<6;i++){
          ctx.beginPath();ctx.ellipse(cx,cy,r*(.25+i*.16),r*(.11+i*.083),-.52+Math.sin(t*.4)*.09,0,Math.PI*2);
          ctx.strokeStyle=alpha(i%2?a:b,.28-i*.025);ctx.lineWidth=i===2?1.8:1;ctx.stroke();
        }
        ctx.font=`600 ${Math.max(10,h*.028)}px ui-monospace, monospace`;
        for(let i=0;i<16;i++){
          const rad=t*.55+i*Math.PI/8,x=cx+Math.cos(rad)*r*.93,y=cy+Math.sin(rad)*r*.44;
          ctx.fillStyle=alpha(a,.48);ctx.fillText(theme==='digits'?String((identity+i)%10):'·',x,y);
        }
      } else if(theme==='matrix'||theme==='dp'){
        const size=Math.max(21,Math.min(w,h)*.088);
        for(let row=0;row<5;row++)for(let col=0;col<12;col++){
          const x=w*.37+col*size*.87-row*size*.28,y=h*.12+row*size*.72+col*size*.14;
          ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+size*.72,y+size*.12);ctx.lineTo(x+size*.45,y+size*.68);ctx.lineTo(x-size*.27,y+size*.56);ctx.closePath();
          const lit=Math.sin(t*2+col*.73+row*.93);
          ctx.fillStyle=alpha(lit>.3?a:b,.05+Math.max(0,lit)*.13);ctx.fill();
          ctx.strokeStyle=alpha(a,.20);ctx.lineWidth=1;ctx.stroke();
        }
      } else if(['array','sort','search','structure'].includes(theme)){
        const spacing=w*.053;
        for(let i=0;i<18;i++){
          const x=w*.10+i*spacing,y=h*.62,v=(Math.sin(i*.63+t)+Math.cos(i*.29-t*.6)+2)/4;
          const bar=h*(.09+v*.28), bw=spacing*.48;
          const grad=ctx.createLinearGradient(x,y-bar,x,y);
          grad.addColorStop(0,alpha(i%2?a:b,.37));grad.addColorStop(1,alpha(b,.02));
          ctx.fillStyle=grad;ctx.fillRect(x,y-bar,bw,bar);
          line(x,y-bar,x+bw,y-bar,alpha(a,.48),1.25);
          line(x+bw,y-bar,x+bw+spacing*.18,y-bar-spacing*.10,alpha(a,.33));
        }
        if(theme==='search'){const x=w*(.15+.7*(.5+.5*Math.sin(t)));line(x,h*.17,x,h*.67,alpha(a,.4),2);glow(x,h*.41,w*.11,a,.18);}
      } else if(theme==='tree'||theme==='graph'||theme==='code'){
        const points=theme==='tree'?Array.from({length:15},(_,i)=>{
          const level=Math.floor(Math.log2(i+1)),j=i+1-2**level;
          return {x:.37+(j+.5)/(2**level)*.58,y:.08+level*.15,p:i};
        }):nodes;
        points.forEach((p,i)=>{
          const x=p.x*w+Math.sin(t+p.p)*4,y=p.y*h+Math.cos(t+p.p)*4;
          points.forEach((q,j)=>{
            if(j>=i)return;
            if(theme==='tree'?j===Math.floor((i-1)/2):Math.hypot(p.x-q.x,p.y-q.y)<.25){
              const qx=q.x*w+Math.sin(t+q.p)*4,qy=q.y*h+Math.cos(t+q.p)*4;
              line(x,y,qx,qy,alpha(b,.25),1);
              const u=(t*.7+i*.13)%1;dot(x+(qx-x)*u,y+(qy-y)*u,1.7,alpha(a,.68));
            }
          });
          dot(x,y,6.5,alpha(a,.09));dot(x,y,2.5,alpha(a,.67));dot(x,y,1, '#e2f9ff');
        });
      } else {
        ctx.font='13px ui-monospace, monospace';
        for(let i=0;i<70;i++){
          const x=w*(.10+(i%14)*.06),y=h*(.1+Math.floor(i/14)*.11);
          ctx.fillStyle=alpha(i%2?a:b,.08+.17*(Math.sin(t+i)+1)/2);
          ctx.fillText('ALGOVERNOVA0123456789'[(identity+i)%20],x,y);
        }
      }
      // Foreground contrast remains stable even at peak animation brightness.
      const shade=ctx.createLinearGradient(0,0,0,h);
      shade.addColorStop(0,'#02061220');shade.addColorStop(.66,'#02061200');shade.addColorStop(1,'#020611a8');
      ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
    }
    const loop=time=>{if(time-last>=33){draw(time);last=time;}frame=requestAnimationFrame(loop);};
    const update=()=>{cancelAnimationFrame(frame);if(visible&&!document.hidden&&!reduced.matches)frame=requestAnimationFrame(loop);else draw(0);};
    const sizeObserver=new ResizeObserver(resize);sizeObserver.observe(canvas);resize();
    const visibilityObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update();}):null;
    visibilityObserver?.observe(canvas);update();
    reduced.addEventListener('change',update);document.addEventListener('visibilitychange',update);window.addEventListener('pointermove',move,{passive:true});
    return()=>{cancelAnimationFrame(frame);sizeObserver.disconnect();visibilityObserver?.disconnect();reduced.removeEventListener('change',update);document.removeEventListener('visibilitychange',update);window.removeEventListener('pointermove',move);};
  },[name,theme,colors,local]);
  return <div className={'program-atmosphere '+className} aria-hidden="true"><canvas ref={ref}/></div>;
}
