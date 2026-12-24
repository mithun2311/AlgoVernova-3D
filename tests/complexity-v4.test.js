import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { getComplexity, hasComplexity } from '../src/engine/complexity.js';
import { PLAYBACK_RATES,readPlaybackRate } from '../src/engine/playback.js';
import { CUSTOM_TEMPLATES } from '../src/custom/presets.js';
import { analyzeCustom } from '../src/custom/complexity.js';
import { runCustomCode } from '../src/custom/stepper.js';
import { parseCustomCode } from '../src/custom/parser.js';
import { getSkin } from '../src/skins/skins.js';

const algorithms = (await Promise.all(readdirSync(new URL('../src/algos/',import.meta.url)).filter(name=>name.startsWith('phase')).map(name=>import('../src/algos/'+name)))).flatMap(m=>m.default);
test('all library programs have explicit implementation complexity explanations',()=>{
  for(const a of algorithms) {
    assert.ok(hasComplexity(a.name),a.name);
    const b=getComplexity(a.name);
    assert.ok(b.timeWhy.length>35 && b.spaceWhy.length>35,a.name);
  }
  assert.equal(algorithms.length,70);
  assert.equal(getComplexity('Prim (minimum spanning tree)').time,'O(V²)');
  assert.equal(getComplexity('Prefix Sum').space,'O(1)');
  assert.equal(getComplexity('Quick Sort').space,'O(n)');
});
test('all starter programs have exact complexity entries in all three languages',()=>{
  for(const t of CUSTOM_TEMPLATES) for(const lang of ['c','java','py']){
    const a=analyzeCustom({code:t.code[lang],lang,inputKind:t.inputKind,ast:parseCustomCode(t.code[lang],lang)});
    assert.equal(a.status,'Verified starter analysis',t.id+lang);
    assert.notEqual(a.time,'Not determined',t.id+lang);
  }
});
test('structural custom analysis updates after edits and avoids fabricated bounds',()=>{
 const analyze=(code,lang='py',inputKind='number')=>analyzeCustom({code,lang,inputKind,ast:parseCustomCode(code,lang)});
 assert.equal(analyze('def f(n):\n    return n+1').time,'O(1)');
 assert.equal(analyze('def f(n):\n    s=0\n    for i in range(n):\n        s+=i\n    return s').time,'O(n)');
 assert.equal(analyze('def f(n):\n    s=0\n    for i in range(n):\n        for j in range(n):\n            s+=i+j\n    return s').time,'O(n^2)');
 assert.equal(analyze('int f(int n) { int s=0; for(int i=0;i<n;i++) s+=i; return s; }','c').time,'O(n)');
 assert.equal(analyze('def f(n):\n    while n > 0:\n        n = n // 2\n    return n').time,'O(log n)');
 assert.equal(analyze('def f(n):\n    while n > 0:\n        n = n % 7\n    return n').time,'Not determined');
 assert.equal(analyze('def f(n):\n    a=[0]*n\n    return a').space,'O(n)');
 assert.equal(analyze('def f(n):\n    if n <= 1:\n        return 1\n    return f(n-1)+f(n-2)').time,'O(2^n)');
});
test('library digit blocks represent true operands and state including trailing zeros',()=>{
 const a=algorithms.find(a=>a.name==='Sum of Digits & Reverse Number');
 for(const n of [0,64,1205,1200]) {
   const steps=a.run({n});
   assert.ok(steps.every(s=>s.number.input===n && Array.isArray(s.arithmetic)));
   const rev=Number(String(n).split('').reverse().join(''));
   assert.equal(steps.at(-1).vars.rev,rev);
   assert.equal(steps.at(-1).vars.n,0);
   for(const step of steps)for(const op of step.arithmetic) {
      const expect=op.operator==='%'?op.left%op.right:op.operator==='/'?Math.trunc(op.left/op.right):op.operator==='*'?op.left*op.right:op.left+op.right;
      assert.equal(op.result,expect);
   }
 }
});
test('custom reverse number runs correctly for all three languages incl negative and trailing zeros',()=>{
 const t=CUSTOM_TEMPLATES.find(x=>x.id==='reverse-number');
 for(const [lang,code] of Object.entries(t.code))for(const n of [0,64,1200,-1200,1001]) {
   const steps=runCustomCode({lang,code,inputKind:'number',inputText:String(n)}).steps;
   const rev=Math.sign(n)*Number(String(Math.abs(n)).split('').reverse().join(''));
   assert.equal(steps.at(-1).number.result,rev);
 }
});
test('Normal mode display label preserves old share links and caps speeds',()=>{
 assert.deepEqual(PLAYBACK_RATES,[0.5,1,1.5,2,2.5,3]);
 assert.equal(readPlaybackRate(new URLSearchParams('rate=6')),3);
 assert.equal(readPlaybackRate(new URLSearchParams('speed=10')),3);
 assert.equal(getSkin('exam').name,'Normal');
});

test('old and new custom links are readable and code is not in HTTP query', async()=>{
 const {readShareParams,buildShareUrl}=await import('../src/engine/share.js');
 globalThis.window={location:{href:'https://example.com/'}};
 const url=new URL(buildShareUrl({mode:'custom',code:'print(123)',input:'42',lang:'py',rate:3}));
 assert.equal(url.search,'?mode=custom');
 assert.equal(readShareParams(url).get('code'),'print(123)');
 assert.equal(readShareParams(new URL('https://example.com/?mode=custom&code=print%281%29')).get('code'),'print(1)');
 delete globalThis.window;
});
