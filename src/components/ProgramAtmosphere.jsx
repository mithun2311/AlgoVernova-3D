import { useEffect, useRef } from 'react';

const palettes = {
  graph: ['#45d9df', '#5775f9', '#071c2b'],
  tree: ['#62e8ab', '#29aacc', '#071f26'],
  sort: ['#a795ff', '#e068c3', '#1a1135'],
  matrix: ['#5cb8ff', '#9b80ff', '#121d3f'],
  dp: ['#ffbc78', '#f16cc7', '#25132a'],
  digits: ['#ffba68', '#ff758e', '#291528'],
  search: ['#50e3f2', '#4e83e9', '#0d203e'],
  recursive: ['#c799ff', '#79a6ff', '#1e163e'],
  structure: ['#52e9b3', '#4baaff', '#0c2631'],
  text: ['#f2b0e4', '#77b9ff', '#211c38'],
  code: ['#6eaaff', '#a982ff', '#111b37'],
};
export function programTheme(name = '', group = '', kind = '') {
  if (kind.startsWith('number') || /digit|reverse number|prime|factorial|fibonacci|armstrong|gcd|power/i.test(name)) return 'digits';
  if (kind === 'matrix' || group === 'Matrices') return 'matrix';
  if (group === 'Trees' || /tree|bst/i.test(name)) return 'tree';
  if (kind.startsWith('graph') || group === 'Graphs') return 'graph';
  if (kind === 'text') return 'text';
  if (group === 'Sorting' || /sort/i.test(name)) return 'sort';
  if (group === 'Dynamic programming' || /subsequence|knapsack|kadane/i.test(name)) return 'dp';
  if (group === 'Divide and conquer' || /recurs/i.test(name)) return 'recursive';
  if (group === 'Data structures' || /stack|queue|linked/i.test(name)) return 'structure';
  if (group === 'Arrays and searching' || /search|array/i.test(name)) return 'search';
  return 'code';
}
const hash = text => [...text].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
function colorAlpha(hex, a) { return hex + Math.round(a*255).toString(16).padStart(2,'0'); }

// Canvas is decorative, low-DPR, capped frame rate, paused while hidden/reduced motion.
export default function ProgramAtmosphere({ name, group, kind, className = '' }) {
  const ref = useRef(null);
  const theme = programTheme(name, group, kind);
  const colors = palettes[theme];
  useEffect(() => {
    const canvas = ref.current, ctx = canvas?.getContext('2d');
    if (!ctx) return;
    const identity = hash(name + theme);
    const phaseOffset = identity % 628 / 100;
    let seed = identity, w = 0, h = 0, frame = 0, last = 0;
    const rand = () => { seed = (Math.imul(1664525, seed) + 1013904223) >>> 0; return seed/4294967296; };
    const dots = Array.from({length: 72}, () => ({ x:rand(), y:rand(), r:rand()*1.6+.5, p:rand()*6.28 }));
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let pointer = {x:.74,y:.25};
    const move = e => { if (e.pointerType !== 'touch') pointer = {x:e.clientX/innerWidth,y:e.clientY/innerHeight}; };
    const resize = () => {
      w = canvas.clientWidth; h = canvas.clientHeight;
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, w*dpr); canvas.height = Math.max(1, h*dpr); ctx.setTransform(dpr,0,0,dpr,0,0);
      draw(0);
    };
    function line(x1,y1,x2,y2,col) { ctx.strokeStyle=col; ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke(); }
    function dot(x,y,r,col) { ctx.fillStyle=col; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill(); }
    function draw(time) {
      if (!w || !h) return;
      const t = time*.00035 + phaseOffset, [a,b,base] = colors;
      ctx.clearRect(0,0,w,h); ctx.fillStyle = '#070c18'; ctx.fillRect(0,0,w,h);
      ctx.fillStyle = colorAlpha(base,.58); ctx.fillRect(0,0,w,h);
      const glows = [[w*.83,h*.15,Math.max(w,h)*.69,a,.19],[w*.18,h*.87,Math.max(w,h)*.60,b,.17],[w*pointer.x,h*pointer.y,Math.min(w,h)*.50,a,.13]];
      glows.forEach(([x,y,r,c,alpha]) => {const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,colorAlpha(c,alpha));g.addColorStop(1,colorAlpha(base,0));ctx.fillStyle=g;ctx.fillRect(0,0,w,h);});
      ctx.lineWidth=.8;
      if (theme === 'matrix' || theme === 'dp') {
        const size = 46;
        for(let y=0;y<h;y+=size) for(let x=0;x<w;x+=size) {
          ctx.strokeStyle=colorAlpha(a,.10);ctx.strokeRect(x+3,y+3,size-6,size-6);
          const phase=Math.sin(x*.017+y*.023-t*3);
          if (phase>.83) {ctx.fillStyle=colorAlpha(theme==='dp'?b:a,.10*phase);ctx.fillRect(x+3,y+3,size-6,size-6);}
        }
      } else if (theme === 'sort' || theme === 'search' || theme === 'structure') {
        const columns = 38, step = w/columns;
        for(let i=0;i<columns;i++) {
          const x=i*step, value=(Math.sin(i*.43+t)+Math.sin(i*.17-t*.8)+2)/4;
          const height=h*(.09+.28*value);
          const grad=ctx.createLinearGradient(x,h-height,x,h);grad.addColorStop(0,colorAlpha(i%2?a:b,.25));grad.addColorStop(1,colorAlpha(a,0));
          ctx.fillStyle=grad;ctx.fillRect(x+step*.19,h-height,step*.62,height);
          line(x+step*.19,h-height,x+step*.81,h-height,colorAlpha(a,.24));
        }
        for(let i=0;i<6;i++) {const y=h*(.40+i*.10);line(0,y,w,y,colorAlpha(b,.06));}
        if (theme==='search') {const x=(Math.sin(t*1.2)*.5+.5)*w;line(x,0,x,h,colorAlpha(a,.26));}
      } else if (theme === 'digits' || theme === 'recursive') {
        const cx=w*.82,cy=h*.38;
        for(let i=1;i<9;i++){ctx.strokeStyle=colorAlpha(i%2?a:b,.13);ctx.beginPath();ctx.ellipse(cx,cy,i*w*.055,i*w*.027, -.44+t*.06,0,Math.PI*2);ctx.stroke();}
        ctx.font='12px monospace';dots.slice(0,40).forEach((p,i)=>{ctx.fillStyle=colorAlpha(i%2?a:b,.22);ctx.fillText(theme==='digits'?String((i+Math.floor(p.p))%10):'·',p.x*w,(p.y*h+Math.sin(t+p.p)*13+h)%h);});
      } else if (theme === 'text') {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        ctx.font = '14px ui-monospace, monospace';
        for (let i = 0; i < 13; i++) {
          const y = h * (i + .5) / 13;
          for (let j = 0; j < 14; j++) {
            const x = w * (j + .5) / 14;
            const index = (identity + i * 13 + j * 7) % chars.length;
            ctx.fillStyle = colorAlpha((i+j)%2 ? a : b, .08+.10*(Math.sin(t+j*.4+i)+1)/2);
            ctx.fillText(chars[index], x, y);
          }
        }
      } else if (theme==='tree') {
        for(let level=0;level<6;level++) {
          const count=2**level,y=h*(.10+.15*level),pY=h*(.10+.15*(level-1));
          for(let j=0;j<count;j++) {
            const x=w*(j+.5)/count+Math.sin(t+j+level)*7;
            if(level>0){const px=w*(Math.floor(j/2)+.5)/(count/2)+Math.sin(t+Math.floor(j/2)+level-1)*7;line(px,pY,x,y,colorAlpha(a,.14));}
            dot(x,y,2.1,colorAlpha(a,.42));
          }
        }
      } else {
        const points = dots.map(p=>({x:p.x*w+Math.sin(t+p.p)*14,y:p.y*h+Math.cos(t+p.p)*12,r:p.r}));
        const dist=Math.min(w,h)*.20;
        for(let i=0;i<points.length;i++){const p=points[i];for(let j=i+1;j<points.length;j++){const q=points[j],d=Math.hypot(p.x-q.x,p.y-q.y);if(d<dist)line(p.x,p.y,q.x,q.y,colorAlpha(i%2?a:b,(1-d/dist)*.19));}dot(p.x,p.y,p.r,colorAlpha(a,.35));}
      }
      for(const p of dots) dot(p.x*w,p.y*h,p.r*.55,colorAlpha(a,.10+(.5+.5*Math.sin(t+p.p))*.18));
    }
    const loop = time => { if(time-last>=33){draw(time);last=time;} frame=requestAnimationFrame(loop); };
    let visible = true;
    const update = () => { cancelAnimationFrame(frame); if(visible && !motion.matches && !document.hidden) frame=requestAnimationFrame(loop); else draw(0); };
    const observer=new ResizeObserver(resize);observer.observe(canvas);resize();update();
    const intersection = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => { visible = entries[0]?.isIntersecting ?? true; update(); }) : null;
    intersection?.observe(canvas);
    motion.addEventListener('change',update);document.addEventListener('visibilitychange',update);window.addEventListener('pointermove',move,{passive:true});
    return()=>{cancelAnimationFrame(frame);observer.disconnect();intersection?.disconnect();motion.removeEventListener('change',update);document.removeEventListener('visibilitychange',update);window.removeEventListener('pointermove',move);};
  },[name,theme,colors]);
  return <div className={'program-atmosphere '+className} style={{'--theme-accent':colors[0]}} aria-hidden="true"><canvas ref={ref}/></div>;
}
