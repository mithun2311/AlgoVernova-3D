import { createRecorder } from '../engine/recorder.js';
import { buildGraph, adjMatrix, nodeLabels, mat } from '../engine/graphs.js';
import { listing } from './listing.js';
import '../engine/kinds4.js';

export default [{
  name: 'Graph Diameter, Radius & Center',
  kind: 'graph', group: 'Graphs',
  def: '6 | 0-1, 1-2, 2-3, 3-4, 2-5 | 0',
  hint: 'Run BFS from every vertex, beginning at the chosen start. Count hops, ignoring edge weights. The largest distance in a row is the eccentricity of its source.',
  meta: { time: 'O(V³)', space: 'O(V²)', concept: 'The diameter is the maximum eccentricity. The radius is the minimum. All vertices attaining that minimum form the center. This example requires a connected graph.' },
  ...listing([
    [null, 'void metrics(int g[N][N], int n, int start) {\n  int d[N][N], ecc[N], radius=n, diameter=0;', 'static void metrics(int[][] g, int start) {\n  int n=g.length, radius=n, diameter=0;\n  int[][] d=new int[n][n]; int[] ecc=new int[n];', 'from collections import deque\ndef metrics(g, start):\n    n = len(g)\n    d = [[-1]*n for _ in range(n)]\n    ecc = [0]*n'],
    [null,'  for (int i=0; i<n; i++) {\n    int s=(start+i)%n, q[N], h=0, t=0;\n    for (int j=0; j<n; j++) d[s][j]=-1;', '  for (int i=0; i<n; i++) {\n    int s=(start+i)%n; Arrays.fill(d[s],-1);\n    Queue<Integer> q=new ArrayDeque<>();','    for i in range(n):\n        s = (start+i)%n'],
    ['source','    d[s][s]=0; q[t++]=s;','    d[s][s]=0; q.add(s);','        d[s][s] = 0\n        q = deque([s])'],
    [null,'    while (h<t) {\n      int u=q[h++];\n      for (int v=0; v<n; v++)\n        if (g[u][v] && d[s][v]<0) {','    while (!q.isEmpty()) {\n      int u=q.remove();\n      for (int v=0; v<n; v++)\n        if (g[u][v]!=0 && d[s][v]<0) {','        while q:\n            u = q.popleft()\n            for v in range(n):\n                if g[u][v] and d[s][v]<0:'],
    ['discover','          d[s][v]=d[s][u]+1; q[t++]=v;\n        }\n    }','          d[s][v]=d[s][u]+1; q.add(v);\n        }\n    }','                    d[s][v] = d[s][u]+1\n                    q.append(v)'],
    [null,'    ecc[s]=0;\n    for(int j=0;j<n;j++) {','    for(int j=0;j<n;j++) {',null],
    ['disconnected','      if (d[s][j]<0) return;','      if (d[s][j]<0) return;', '        if -1 in d[s]: return None'],
    ['eccentricity','      if(d[s][j]>ecc[s]) ecc[s]=d[s][j];\n    }\n    if(ecc[s]<radius) radius=ecc[s];\n    if(ecc[s]>diameter) diameter=ecc[s];\n  }','      ecc[s]=Math.max(ecc[s],d[s][j]);\n    }\n    radius=Math.min(radius,ecc[s]);\n    diameter=Math.max(diameter,ecc[s]);\n  }','        ecc[s] = max(d[s])\n    radius = min(ecc)'],
    ['done','  printf("%d %d ", diameter,radius);\n  for(int i=0;i<n;i++) if(ecc[i]==radius) printf("%d ",i);\n}', '  System.out.println(diameter+" "+radius);\n  for(int i=0;i<n;i++) if(ecc[i]==radius) System.out.println(i);\n}', '    return max(ecc), radius, [i for i in range(n) if ecc[i]==radius]'],
  ]),
  run({ n, edges, start }) {
    const graph = buildGraph(n,edges,false);
    const g = adjMatrix(n,edges,false);
    const { push, steps } = createRecorder();
    const d = Array.from({length:n},()=>Array(n).fill(-1));
    const ecc = Array(n).fill(null);
    const table = active => mat('Pairwise distances in hops',nodeLabels(n),nodeLabels(n),d.map(row=>row.map(x=>x<0?'–':x)),{active});
    for (let i=0;i<n;i++) {
      const s = (start+i)%n;
      const queue = [s], visited = [s], treeEdges = [];
      d[s][s] = 0;
      const state = { graph, visited, treeEdges };
      push('source',{...state, active:[s], matrix:table([s,s]), vars:{s}, note:'Start a new distance row at '+s+'.'});
      while (queue.length) {
        const u = queue.shift();
        for (let v=0;v<n;v++) {
          if (!g[u][v] || d[s][v]>=0) continue;
          d[s][v] = d[s][u]+1;
          queue.push(v);
          visited.push(v);
          treeEdges.push([u,v]);
          push('discover',{...state, active:[u,v], edges:[[u,v]], matrix:table([s,v]), vars:{s,u,v,distance:d[s][v]}, note:'Reach '+v+' from '+s+' in '+d[s][v]+' hops.'});
        }
      }
      if (visited.length<n) {
        push('disconnected',{...state,matrix:table(),vars:{connected:false},note:'Some vertices are unreachable. This graph has no finite diameter.'});
        return steps;
      }
      ecc[s] = Math.max(...d[s]);
      push('eccentricity',{...state, matrix:table(), vars:{s,ecc:[...ecc]},note:'The farthest vertex from '+s+' is '+ecc[s]+' hops away.'});
    }
    const diameter = Math.max(...ecc), radius = Math.min(...ecc);
    const center = ecc.flatMap((e,i)=>e===radius?[i]:[]);
    push('done',{graph,matrix:table(),active:center,vars:{diameter,radius,center},note:'Diameter '+diameter+', radius '+radius+'. Center vertices are '+center.join(', ')+'.'});
    return steps;
  },
}];
