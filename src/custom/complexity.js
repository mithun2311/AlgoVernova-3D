import { CUSTOM_TEMPLATES } from './presets.js';
import { getComplexity, unpackComplexity } from '../engine/complexity.js';

const templateBounds = {
  'reverse-number': ['O(d)', 'O(1)', 'One decimal digit is extracted, appended to the reversed value and removed in each iteration. d is the number of digits: O(log |n|) for nonzero n.', 'Only a digit, sign, remaining number and result are needed, under fixed-width arithmetic.'],
  'sum-digits': ['O(d)', 'O(1)', 'Each pass removes one decimal digit, so d digits require d iterations.', 'The total and remaining number occupy constant working space.'],
  bubble: ['O(n²)', 'O(1)', 'The outer pass and shrinking inner scan perform n(n−1)/2 comparisons; this template has no early exit.', 'All swaps take place in the input array.'],
  selection: getComplexity('Selection Sort'),
  insertion: getComplexity('Insertion Sort'),
  linear: getComplexity('Linear Search'),
  binary: getComplexity('Binary Search'),
  reverse: getComplexity('Reverse Array'),
  recursion: ['O(n)', 'O(n)', 'Each recursive call handles one additional element and reduces the remaining input by one; there are n calls.', 'A recursive frame is kept for each element until the base case returns.'],
  bfs: getComplexity('BFS (Breadth-First Search)'),
  dfs: getComplexity('DFS (Depth-First Search)'),
  graph: ['O(V)', 'O(V)', 'A single adjacency-matrix row of V vertices is examined, not the whole graph.', 'The visited array contains V entries. Input matrix memory is excluded.'],
};
function nodes(node) {
  if (!node || typeof node !== 'object') return [];
  if (Array.isArray(node)) return node.flatMap(nodes);
  return [...(node.type ? [node] : []), ...Object.values(node).flatMap(nodes)];
}
const literal = n => n?.type === 'Literal' && typeof n.value === 'number';
const ident = n => n?.type === 'Ident' ? n.name : null;
const unknown = (reason, space = 'Not determined', spaceWhy = 'Inspect allocations, aliasing and recursive call depth; a single trace cannot prove a memory bound.') => ({
  time: 'Not determined', space, timeWhy: reason, spaceWhy, status: 'Needs review',
  assumptions: 'Arbitrary program complexity cannot always be inferred. Observations below describe only the tested input.',
});
const loopTypes = new Set(['ForStmt','RangeForStmt','ForEachStmt','WhileStmt']);
const builtin = new Set(['len','abs','Math.abs','min','max','Math.min','Math.max','int','bool','print','printf','System.out.print','System.out.println']);
// Structural, intentionally conservative estimates for the supported AST.
// Never infer a bound from a single run or a function name.
export function analyzeCustom({ code, lang, inputKind, ast, error }) {
  if (error || !ast) return unknown(error ? 'Fix the execution error, then run the code to analyze it.' : 'Run your code to analyze its loops, calls and allocations.');
  const exact = CUSTOM_TEMPLATES.find(t => t.inputKind === inputKind && t.code[lang] === code);
  if (exact) {
    const bound = templateBounds[exact.id] || getComplexity(exact.label);
    return { ...(Array.isArray(bound) ? unpackComplexity(bound) : bound), status: 'Verified starter analysis' };
  }
  const all = nodes(ast);
  const functions = all.filter(n => n.type === 'FuncDecl');
  const entry = functions.find(n=>n.name==='main') || functions.at(-1);
  const calls = all.filter(n=>n.type==='CallExpr');
  const alloc = all.filter(n=>n.type==='NewArray' || n.type==='ArrayLiteral' || (n.type==='VarDecl' && n.isArray));
  const selfCalls = entry ? calls.filter(n => n.callee === entry.name) : [];
  if (selfCalls.length || calls.some(n => !builtin.has(n.callee))) {
    if (functions.length===1 && selfCalls.length===2 && !alloc.length && !all.some(n=>loopTypes.has(n.type)) &&
        all.some(n=>n.type==='IfStmt') && selfCalls.every(call=>call.args[0]?.type==='BinaryExpr' && call.args[0].op==='-' && ident(call.args[0].left)===entry.params[0]?.name && literal(call.args[0].right) && call.args[0].right.value>0)) {
      return {time:'O(2^n)',space:'O(n)',timeWhy:'Two recursive branches each reduce n by a positive constant; the call tree has at most exponential size.',spaceWhy:'Only one root-to-leaf chain of up to n recursive frames is active at a time.',status:'Conditional estimate',assumptions:'Assumes a reachable base case, constant nonrecursive work and no memoization. O(2^n) is an upper bound, not necessarily tight.'};
    }
    const scalarRec = functions.length===1 && selfCalls.length===1 && !alloc.length && !all.some(n=>loopTypes.has(n.type));
    const arg = selfCalls[0]?.args?.[0];
    const param = entry?.params?.[0]?.name;
    if (scalarRec && arg?.type==='BinaryExpr' && ident(arg.left)===param && literal(arg.right) && arg.right.value>0 && ['-','/','//'].includes(arg.op) && all.some(n=>n.type==='IfStmt')) {
      const log = arg.op !== '-' && arg.right.value>1;
      if (arg.op==='-' || log) return {
        time: log?'O(log n)':'O(n)', space:log?'O(log n)':'O(n)',
        timeWhy: 'A single recursive call reduces the first argument '+(log?'by a constant factor.':'by a positive constant.'),
        spaceWhy: 'Each recursive call keeps a frame alive until the base case terminates.',
        status:'Conditional estimate', assumptions:'Assumes a reachable base case, positive input n, integer progress and constant work per call. Verify these conditions for your code.',
      };
    }
    return unknown('Function calls or recursion need a call-graph/recurrence analysis. The current analyzer cannot establish a safe bound for this source.');
  }
  const loops = all.filter(n=>loopTypes.has(n.type));
  const allocationSizes = new Map();
  const arrayMults = all.filter(n=>n.type==='BinaryExpr' && n.op==='*' && (n.left?.type==='ArrayLiteral'||n.right?.type==='ArrayLiteral'));
  const simpleSize = n => literal(n) ? 0 : n?.type==='Ident' || (n?.type==='MemberExpr'&&n.property==='length') || (n?.type==='CallExpr'&&n.callee==='len') ? 1 : -1;
  for(const a of [...alloc,...arrayMults]) {
    let size = 0;
    if(a.type==='NewArray') {size=simpleSize(a.size);if(a.columns) {const cols=simpleSize(a.columns);size=(size<0||cols<0)?-1:size+cols;}}
    if(a.type==='VarDecl'&&a.size) size=simpleSize(a.size);
    if(a.type==='BinaryExpr') size=simpleSize(a.left.type==='ArrayLiteral'?a.right:a.left);
    allocationSizes.set(a,size);
  }
  const uncertainAllocation = [...allocationSizes.values()].some(n=>n<0);
  const maxAllocation = Math.max(0,...allocationSizes.values());
  const allocatedInLoop = loops.some(loop=>nodes(loop.body).some(n=>(allocationSizes.get(n)||0)>0));
  const space = uncertainAllocation || allocatedInLoop ? 'Depends on allocation' : maxAllocation===2 ? 'O(n²)' : maxAllocation===1 ? 'O(n)' : 'O(1)';
  const spaceWhy = uncertainAllocation || allocatedInLoop ? 'The source creates arrays with complex sizes or inside loops. Peak memory depends on allocation lifetimes and references.' : maxAllocation ? 'Input-dependent array storage dominates working memory, assuming a fixed number of live arrays and dimensions bounded by n.' : 'No input-dependent array allocation or recursive calls were detected; scalar variables and fixed-size literals occupy constant working memory. Assumes helpers and output are not retained.';
  if (uncertainAllocation) return unknown('An allocation has a complex size expression. Manually evaluate initialization costs and loop bounds.',space,spaceWhy);
  const roots = ast.body.filter(n=>n.type!=='FuncDecl');
  if (entry) roots.push(entry.body);
  let failed = false; const reasons = [];
  // Each complexity term is [linear exponent, logarithmic exponent].
  const max = (a,b) => a[0] > b[0] || (a[0]===b[0]&&a[1]>=b[1]) ? a:b;
  const plus = (a,b) => [a[0]+b[0],a[1]+b[1]];
  const scalarExpr = n => literal(n) || n?.type==='Ident' || (n?.type==='MemberExpr'&&n.property==='length') ||
    (n?.type==='CallExpr'&&n.callee==='len') || (n?.type==='BinaryExpr' && ['+','-'].includes(n.op) && scalarExpr(n.left)&&scalarExpr(n.right));
  function loopBound(n) {
    if (n.type==='ForEachStmt' && n.iterable?.type==='Ident') { reasons.push('A for-each traverses its input once.'); return [1,0]; }
    if(n.type==='RangeForStmt' && n.rangeArgs.every(scalarExpr) && (n.rangeArgs.length<3 || literal(n.rangeArgs[2]) && n.rangeArgs[2].value!==0)) {
      const fixed=n.rangeArgs.every(literal);reasons.push(fixed?'A literal range has fixed size.':'A range scales with its bound.'); return [fixed?0:1,0];
    }
    if(n.type==='ForStmt') {
      const test=n.test, update=n.update?.expr || n.update, init=n.init;
      const v=ident(test?.left);
      const updateVar=ident(update?.argument)||ident(update?.target);
      const forward = ['<','<='].includes(test?.op), backward = ['>','>='].includes(test?.op);
      const inc = update?.op==='++'||(update?.op==='+='&&literal(update.value)&&update.value.value>0);
      const dec = update?.op==='--'||(update?.op==='-='&&literal(update.value)&&update.value.value>0);
      const start=init?.init||init?.value;
      if(v && v===updateVar && scalarExpr(start) && scalarExpr(test.right) && ((forward&&inc)||(backward&&dec))) {
        const fixed=literal(test.right)&&literal(start);reasons.push(fixed?'A counted loop has constant bounds.':'A counted loop advances by a fixed positive step.');return [fixed?0:1,0];
      }
    }
    if(n.type==='WhileStmt') {
      const v=ident(n.test?.left), rhs=n.test?.right;
      // Only direct unconditional updates within the loop, not an incidental nested assignment.
      const body=n.body?.stmts||[];
      const updates=body.filter(x=>x.type==='Assign'&&ident(x.target)===v);
      const op=updates[0], value=op?.value;
      if(v && literal(rhs) && updates.length===1 && !nodes(n.body).some(x=>x.type==='ContinueStmt')) {
        const division=['/=','//='].includes(op.op) || (op.op==='=' && value?.type==='BinaryExpr' && ['/','//'].includes(value.op) && ident(value.left)===v);
        const factor=['/=','//='].includes(op.op)?value:value?.right;
        if(division && literal(factor) && factor.value>1 && ['>','>=','!='].includes(n.test.op) && rhs.value>=0) {
          reasons.push('A while-loop repeatedly divides its control variable by a constant greater than one.');return [0,1];
        }
        if (op.op==='-=' && literal(value)&&value.value>0&&['>','>='].includes(n.test.op)) {reasons.push('A while-loop subtracts a fixed positive amount each iteration.');return [1,0];}
      }
    }
    failed=true;return [0,0];
  }
  function cost(n) {
    if(!n || typeof n!=='object')return [0,0];
    if(Array.isArray(n))return n.reduce((a,b)=>max(a,cost(b)),[0,0]);
    if(loopTypes.has(n.type)) return plus(loopBound(n),cost(n.body));
    return Object.values(n).reduce((a,b)=>max(a,cost(b)),[Math.max(0,allocationSizes.get(n)||0),0]);
  }
  const [l,g]=cost(roots);
  if(failed)return unknown('A loop has a data-dependent or unrecognized termination rule. Its asymptotic iteration count needs manual review.',space,spaceWhy);
  const format = (l,g)=>'O('+([l===1?'n':l>1?'n^'+l:'',g===1?'log n':g>1?'(log n)^'+g:''].filter(Boolean).join(' · ')||'1')+')';
  return {
    time:format(l,g),space,
    timeWhy:loops.length ? [...new Set(reasons)].join(' ')+' Nested loops multiply bounds; consecutive blocks use the largest growth rate.' : maxAllocation ? 'Initializing an input-dependent array requires work proportional to its size.' : 'No loops or user-defined calls were detected. A fixed number of operations is executed.',
    spaceWhy,status:'Structural estimate',
    assumptions:'Conditional upper-growth estimate: n denotes the largest input-dependent bound. Assumes loop bounds scale no faster than n, progress is not changed by the body, fixed-width scalar operations, constant-cost helpers and terminating execution. Verify data-dependent behavior and output costs.',
  };
}
