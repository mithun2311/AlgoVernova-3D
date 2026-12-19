import { listing } from './listing.js';
import { createRecorder } from '../engine/recorder.js';
import { mat, nodeLabels } from '../engine/graphs.js';

function subsequence(name, increasing, sum = false) {
  const op = increasing ? '<' : '>';
  const initial = sum ? 'a[i]' : '1';
  const test = 'a[j] '+op+' a[i]';
  const extend = 'dp[j] + '+initial;
  return {
    name, kind: 'array', group: 'Dynamic programming', def: '3, 1, 5, 2, 6, 4, 9',
    hint: 'Find the maximum '+(sum?'sum':'length')+' of a nonempty strictly '+(increasing?'increasing':'decreasing')+' subsequence. Skipping positions is allowed.',
    meta: { time: 'O(n²)', space: 'O(n)', concept: 'dp[i] is the best score for a subsequence ending exactly at i. Try every valid predecessor j, then take the best ending position.' },
    ...listing([
      [null,'int solve(int a[], int n) {\n  int dp[20]; int best = a[0];','static int solve(int[] a) {\n  int n=a.length, best=a[0]; int[] dp=new int[n];','def solve(a):\n    dp = [0] * len(a)\n    best = a[0]'],
      [null,'  for (int i=0;i<n;i++) {','  for (int i=0;i<n;i++) {','    for i in range(len(a)):'],
      ['init','    dp[i] = '+initial+';', '    dp[i] = '+initial+';', '        dp[i] = '+initial],
      [null,'    for (int j=0;j<i;j++)','    for (int j=0;j<i;j++)','        for j in range(i):'],
      ['check','      if ('+test+')','      if ('+test+')','            if '+test+':'],
      ['extend','        if ('+extend+' > dp[i]) dp[i] = '+extend+';','        dp[i] = Math.max(dp[i], '+extend+');','                dp[i] = max(dp[i], '+extend+')'],
      ['best','    if (i==0 || dp[i]>best) best=dp[i];\n  }','    if (i==0 || dp[i]>best) best=dp[i];\n  }','        if i == 0 or dp[i] > best: best = dp[i]'],
      ['done','  return best;\n}', '  return best;\n}', '    return best'],
    ]),
    run({arr}) {
      const { push, steps } = createRecorder();
      const dp = Array(arr.length).fill('');
      let best = arr[0];
      function emit(mark, note, i, j) {
        const active = [i,j].filter(k=>k!=null);
        push(mark, {arr, active, note, vars:{best, ...(i!=null && {i}), ...(j!=null && {j}), dp:[...dp]},
          matrix:mat('Best score by ending position',nodeLabels(arr.length),['input','dp'],[arr,dp],
            {active:i==null?null:[1,i],sources:j==null?[]:[[1,j]]})});
      }
      for (let i=0;i<arr.length;i++) {
        const score = sum ? arr[i] : 1;
        dp[i]=score;
        emit('init','Start a subsequence at index '+i+' with score '+score+'.',i);
        for (let j=0;j<i;j++) {
          const valid = increasing ? arr[j]<arr[i] : arr[j]>arr[i];
          emit('check',arr[j]+' '+op+' '+arr[i]+' is '+valid+'.',i,j);
          if (valid) {
            dp[i]=Math.max(dp[i],dp[j]+score);
            emit('extend','Compare the current score with '+dp[j]+' + '+score+'. Keep '+dp[i]+'.',i,j);
          }
        }
        best = i===0 ? dp[i] : Math.max(best, dp[i]);
        emit('best','The best score so far is '+best+'.',i);
      }
      emit('done','The maximum '+(sum?'sum':'length')+' is '+best+'.');
      return steps;
    },
  };
}

const comb = {
  name: 'Comb Sort', kind:'array', group:'Sorting', def:'9, 2, 7, 1, 5, 3',
  hint:'Compare elements separated by a shrinking gap. Finish with gap one and repeat until a pass makes no swaps.',
  meta:{time:'O(n²)',space:'O(1)',concept:'Long-range swaps move small elements toward the front early. The final adjacent pass checks that every pair is in order.'},
  ...listing([
    ['init','void comb(int a[], int n) {\n  int gap=n, changed=1;', 'static void comb(int[] a) {\n  int n=a.length, gap=n, changed=1;', 'def comb(a):\n    gap, changed = len(a), True'],
    [null,'  while (gap>1 || changed) {', '  while (gap>1 || changed) {', '    while gap>1 or changed:'],
    ['gap','    gap=gap*10/13; if (gap<1) gap=1;\n    changed=0;', '    gap=Math.max(1,gap*10/13);\n    changed=0;', '        gap = max(1, gap*10//13)\n        changed = False'],
    [null,'    for(int i=0;i+gap<n;i++) {\n      int j=i+gap;', '    for(int i=0;i+gap<n;i++) {\n      int j=i+gap;', '        for i in range(len(a)-gap):\n            j = i+gap'],
    ['compare','      if (a[i]>a[j]) {','      if (a[i]>a[j]) {','            if a[i]>a[j]:'],
    ['swap','        int t=a[i]; a[i]=a[j]; a[j]=t;\n        changed=1;\n      }\n    }','        int t=a[i]; a[i]=a[j]; a[j]=t;\n        changed=1;\n      }\n    }','                a[i],a[j] = a[j],a[i]\n                changed = True'],
    ['done','  }\n}', '  }\n}', '    return a'],
  ]),
  run({arr}) {
    const {push,steps}=createRecorder();
    const a=[...arr];
    let gap=a.length,changed=true;
    push('init',{arr:a,vars:{gap},note:'Start with the length of the array.'});
    while (gap>1 || changed) {
      gap=Math.max(1,Math.floor(gap*10/13));
      changed=false;
      push('gap',{arr:a,vars:{gap},note:'Set the gap to '+gap+'.'});
      for(let i=0;i+gap<a.length;i++){
        const j=i+gap;
        const state={arr:a,vars:{i,j,gap},active:[i,j]};
        push('compare',{...state,note:'Compare '+a[i]+' and '+a[j]+'.'});
        if(a[i]>a[j]){
          [a[i],a[j]]=[a[j],a[i]];
          changed=true;
          push('swap',{...state,swap:[i,j],note:'Exchange the two out-of-order elements.'});
        }
      }
    }
    push('done',{arr:a,sorted:a.map((_,i)=>i),note:'No adjacent pair is out of order.'});
    return steps;
  },
};

export default [
  subsequence('Longest Increasing Subsequence', true),
  subsequence('Longest Decreasing Subsequence', false),
  subsequence('Maximum Sum Increasing Subsequence', true, true),
  comb,
];
