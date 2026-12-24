// Step-by-step AST interpreter for Custom Code mode.
// Executes the shared AST and records line numbers, variables, array/graph states, and call stack
// into the exact step format consumed by CodeView, Stage, Watch, CallStackPanel, MatrixPanel, and TraceTable.
import { createRecorder } from '../engine/recorder.js';
import '../engine/kinds4.js';
import { getInputKind } from '../engine/input.js';
import { buildGraph, adjMatrix, nodeLabels, mat } from '../engine/graphs.js';
import { CustomCodeError } from './ast.js';
import { parseCustomCode } from './parser.js';

const MAX_CUSTOM_STEPS = 3000;
const MAX_RECURSION = 35;

class ReturnSignal {
  constructor(value, info) {
    this.value = value;
    this.info = info;
  }
}
class BreakSignal {}
class ContinueSignal {}

function toBool(v) {
  return Array.isArray(v)?v.length>0:Boolean(v);
}

function fmtShort(v) {
  if (v === null || v === undefined) return 'none';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (Array.isArray(v)) return '[' + v.join(', ') + ']';
  return String(v);
}

export function runCustomCode({ code, lang, inputKind, inputText }) {
  const ast = parseCustomCode(code, lang);
  const parsedInput = getInputKind(inputKind).parse(inputText);

  const recorder = createRecorder(MAX_CUSTOM_STEPS);
  const funcs = new Map();
  const topStmts = [];
  for (const node of ast.body) {
    if (node.type === 'FuncDecl') funcs.set(node.name, node);
    else topStmts.push(node);
  }

  // Runtime environment scopes
  const globalScope = new Map();
  const callStack = [];
  const frameStack = [];

  let primaryArr = null;
  let primaryArrName = 'a';
  let graphCtx = null;
  let grid = parsedInput.matrix;
  let output = '';
  const rawInputLines=String(inputText||'').split(/\r?\n/);
  let inputCursor=0;
  // Capture real return events, never infer results from a variable's name.
  const copyValue = v => Array.isArray(v) ? v.map(copyValue) : v;
  const returnsByCall = new WeakMap();
  let lastRootReturn = null;
  let lastRootBinding = null;
  let lastPrinted = null;
  const computedScopes = new WeakMap();
  const compoundTargets=new Set();
  function scan(node){
    if(!node||typeof node!=='object')return;
    if(node.type==='Assign'&&node.op!=='='&&node.target?.type==='Ident')compoundTargets.add(node.target.name);
    for(const child of Object.values(node))scan(child);
  }
  scan(ast);
  function computed(name,value,expr,op='='){
    const scope=lookupScope(name) || activeScope();
    let map=computedScopes.get(scope);
    const prior=map?.has(name);
    const calculating=compoundTargets.has(name)||expr?.type==='BinaryExpr'||expr?.type==='CallExpr'||expr?.type==='IndexExpr'||op!=='=';
    if((prior||calculating) && (Number.isFinite(value)||typeof value==='boolean'||typeof value==='string'||(Array.isArray(value)&&value.length<=60))) {
      if(!map){map=new Map();computedScopes.set(scope,map);}
      map.delete(name);map.set(name,{name,value:copyValue(value),kind:'computed',functionName:currentFunction()});
    }else if(prior)map.delete(name);
  }
  function currentRegisters(){
    const scope=activeScope(), m=computedScopes.get(scope);
    return m ? [...m.values()].slice(-3).map(info=>({...info,value:copyValue(info.value)})) : [];
  }
  const currentFunction = () => callStack.at(-1)?.split('(')[0] || null;
  function bindReturn(expr, name, value) {
    const info = expr?.type === 'CallExpr' ? returnsByCall.get(expr) : null;
    if (!info) return null;
    const binding = { ...info, name, kind: 'assignment', value: copyValue(value) };
    if (!frameStack.length) {
      lastRootReturn = binding;
      lastRootBinding = { name, value };
    }
    return binding;
  }
  function watchArray(name, value) {
    if (graphCtx || !Array.isArray(value) || !value.length) return;
    if (!grid && value.every(row => Array.isArray(row) && row.length === value[0].length &&
      row.length && row.every(x => typeof x === 'boolean' || Number.isFinite(x)))) {
      grid = value;
    } else if (!grid && (!primaryArr || primaryArrName === name) &&
      value.every(x => Number.isFinite(x))) {
      primaryArr = value;
      primaryArrName = name;
    }
  }
  let cells = [], written = null;
  function trackCell(row, col, write = false) {
    if (!grid) return;
    const r = grid.indexOf(row);
    if (r < 0) return;
    if (write) written = [r, col];
    else cells.push([r, col]);
  }

  if (inputKind === 'array' || inputKind === 'arrayTarget') {
    primaryArr = parsedInput.arr; // same object the entry function receives, so the stage sees every swap
    globalScope.set('a', primaryArr);
    globalScope.set('arr', primaryArr);
    globalScope.set('n', primaryArr.length);
    if (inputKind === 'arrayTarget') {
      globalScope.set('target', parsedInput.target);
    }
  } else if (grid) {
    for (const name of ['a', 'matrix', 'mat']) globalScope.set(name, grid);
    globalScope.set('rows', grid.length);
    globalScope.set('cols', grid[0].length);
  } else if (inputKind === 'graph') {
    const { n, edges, start } = parsedInput;
    const graphObj = buildGraph(n, edges, false);
    const adj = adjMatrix(n, edges, false);
    graphCtx = { graph: graphObj, adj, n, start };
    globalScope.set('g', adj);
    globalScope.set('n', n);
    globalScope.set('start', start);
    globalScope.set('s', start);
  } else if (inputKind === 'number') {
    globalScope.set('n', parsedInput.n);
  }

  // Per-step visual trackers reset before evaluating each statement
  let stepReads = [];
  const iterationStack = [];
  let stepEdges = [];
  let arithmetic = [];
  let pendingTemp = null; // tracks `t = a[i]` for C/Java 3-line swap detection

  function activeScope() {
    return frameStack.length > 0 ? frameStack[frameStack.length - 1] : globalScope;
  }

  function lookupScope(name) {
    // A recursive call has its own locals. Only explicit arguments (including
    // shared arrays) and globals are visible across function boundaries.
    const local = activeScope();
    if (local.has(name)) return local;
    if (globalScope.has(name)) return globalScope;
    return null;
  }

  function getVar(line, name) {
    const sc = lookupScope(name);
    if (!sc || sc.get(name)===undefined) {
      throw new CustomCodeError(line, `Variable "${name}" is used before being defined. Initialize it before reading or updating it (for example, ${name} = 0 for a sum).`, 'Runtime Error');
    }
    return sc.get(name);
  }

  function setVar(name, val, declareLocal = false) {
    if (declareLocal || (lang === 'py' && frameStack.length)) {
      activeScope().set(name, val);
      return;
    }
    const sc = lookupScope(name);
    if (sc) sc.set(name, val);
    else activeScope().set(name, val);
  }

  function collectVars() {
    const out = Object.create(null);
    const mergeScope = (sc) => {
      for (const [k, v] of sc.entries()) {
        if (Array.isArray(v)) {
          // Show small 1D helper arrays in watch if not the primary stage array
          if (v !== primaryArr && (!graphCtx || v !== graphCtx.adj) && v.length <= 10 && !Array.isArray(v[0])) {
            out[k] = [...v];
          }
        } else if (v !== undefined) {
          out[k] = v;
        }
      }
    };
    if (frameStack.length > 0) {
      mergeScope(frameStack[frameStack.length - 1]);
    } else {
      mergeScope(globalScope);
    }
    return out;
  }

  function findVisitedNodes() {
    if (!graphCtx) return [];
    const sc = activeScope();
    const vis = sc.get('vis') || sc.get('visited') || globalScope.get('vis') || globalScope.get('visited');
    if (!Array.isArray(vis)) return [];
    const out = [];
    for (let i = 0; i < Math.min(vis.length, graphCtx.n); i++) {
      if (vis[i]) out.push(i);
    }
    return out;
  }

  function record(mark, line, note, extra = {}) {
    if (recorder.steps.length >= MAX_CUSTOM_STEPS) {
      throw new CustomCodeError(
        line,
        `Execution stopped after ${MAX_CUSTOM_STEPS} steps (possible infinite loop). Check your loop condition.`,
        'Runtime Error'
      );
    }
    const previous = recorder.steps.at(-1);
    const vars = mark === 'done' ? { ...previous?.vars, ...collectVars() } : collectVars();
    const iteration = [...iterationStack].reverse().find(item => item.array === primaryArr);
    const uniqReads = [...new Set([...stepReads, ...(iteration && mark !== 'done' ? [iteration.index] : [])])];
    const active = extra.active ?? uniqReads;
    if (graphCtx && !active.length && mark !== 'done') {
      const u = vars.u ?? vars.start;
      if (Number.isInteger(u) && u >= 0 && u < graphCtx.n) active.push(u);
    }
    const swap = extra.swap || [];

    let arrForStage = null;
    let graphForStage = null;
    let matrixForStage = null;

    if (grid) {
      matrixForStage = mat('Matrix', nodeLabels(grid[0].length), nodeLabels(grid.length), grid, {
        stage: true, active: written ?? cells.at(-1), sources: written ? cells : cells.slice(0,-1),
        action: written ? 'Write' : cells.length ? 'Read' : '',
      });
    } else if (graphCtx) {
      graphForStage = graphCtx.graph;
      const labels = nodeLabels(graphCtx.n);
      matrixForStage = mat('Adjacency matrix g', labels, labels, graphCtx.adj, { corner: 'u \\ v' });
    } else if (primaryArr) {
      arrForStage = [...primaryArr];
    } else if (inputKind !== 'number') {
      // Fallback visual bars when tracing pure scalar functions
      const numbers = Object.entries(vars).filter(([, value]) => Number.isFinite(value)).slice(0, 8);
      if (numbers.length) arrForStage = numbers.map(([, value]) => value);
    }

    recorder.push(mark, {
      vars,
      arr: arrForStage,
      active,
      swap,
      sorted: extra.sorted || [],
      colors: extra.colors || null,
      labels: extra.labels || {},
      doneLabel: extra.doneLabel || '',
      graph: graphForStage,
      edges: extra.edges !== undefined ? extra.edges : stepEdges,
      visited: graphCtx && mark === 'done' ? recorder.steps.at(-1)?.visited : findVisitedNodes(),
      matrix: matrixForStage,
      stack: callStack.length > 0 ? [...callStack] : null,
      note: `Line ${line}: ${note}`,
    });
    // Attach 1-based line number directly onto the recorded step
    const snapshot = recorder.steps.at(-1);
    snapshot.line = line;
    if (output) { snapshot.output = output; output = ''; }
    snapshot.arithmetic = [...arithmetic];
    snapshot.resultRegisters = currentRegisters();
    if (extra.register) snapshot.resultRegisters = [extra.register];
    if (extra.returnInfo) snapshot.returnInfo = { ...extra.returnInfo, value: copyValue(extra.returnInfo.value) };
    if (primaryArr && !graphCtx && !grid) {
      const scalarChanges = Object.entries(vars)
        .filter(([name, value]) => Number.isFinite(value) && Number.isFinite(previous?.vars?.[name]) && !Object.is(value, previous.vars[name]))
        .map(([name, value]) => ({ name, before: previous.vars[name], value }));
      snapshot.arrayTrace = {
        name: primaryArrName,
        reads: uniqReads.filter(index => index >= 0 && index < primaryArr.length),
        iteration: iteration && mark !== 'done' ? { index: iteration.index, variable: iteration.variable, value: iteration.value } : null,
        changes: scalarChanges,
        returned: extra.returnInfo?.value ?? extra.result,
      };
    }
    if (!primaryArr && !graphCtx && !grid && !snapshot.number && arrForStage) {
      snapshot.scalarStage = true;
      snapshot.labels = Object.fromEntries(Object.entries(vars).filter(([, value]) => Number.isFinite(value)).slice(0, 8).map(([name, value], index) => [index, name + ': ' + value]));
    }
    if (inputKind === 'number') {
      snapshot.number = { input: parsedInput.n, result: extra.result ?? extra.returnInfo?.value };
    }
  }

  function resetStepTrackers() {
    cells = [];
    written = null;
    stepReads = [];
    stepEdges = [];
    arithmetic = [];
  }

  function calculate(line, operator, left, right) {
    let result;
    if(lang==='py'&&operator==='+'&&Array.isArray(left)&&Array.isArray(right)){
      if(left.length+right.length>60)throw new CustomCodeError(line,'List limit is 60 elements.','Runtime Error');
      return left.concat(right);
    }
    if(operator==='+'&&((lang==='py'&&typeof left==='string'&&typeof right==='string')||(lang==='java'&&(typeof left==='string'||typeof right==='string')))){
      left=String(left);right=String(right);
      if(left.length+right.length>4000)throw new CustomCodeError(line,'String limit is 4000 characters.','Runtime Error');
      return left+right;
    }
    if(![left,right].every(v=>typeof v==='boolean'||Number.isFinite(v))){
      throw new CustomCodeError(line,`Invalid operands for ${operator}.`,'Runtime Error');
    }
    left=Number(left);right=Number(right);
    if (operator === '+') result = left + right;
    else if (operator === '-') result = left - right;
    else if (operator === '*') result = left * right;
    else {
      if (right === 0) {
        const operation = operator === '%' ? 'Modulo' : 'Division';
        throw new CustomCodeError(line, `${operation} by zero.`, 'Runtime Error');
      }
      if (operator === '%') {
        result = left % right;
        if (lang === 'py' && result && (result < 0) !== (right < 0)) result += right;
      } else if (operator === '//') result = Math.floor(left / right);
      else result = lang === 'py' ? left / right : Math.trunc(left / right);
    }
    if(!Number.isFinite(result) || Number.isInteger(result)&&!Number.isSafeInteger(result))throw new CustomCodeError(line,'Numeric result exceeds supported precision.','Runtime Error');
    if (Object.is(result, -0)) result = 0;
    if ([left, right, result].every(Number.isFinite)) {
      arithmetic.push({ operator, left, right, result, integerDivision: operator === '//' || (operator === '/' && lang !== 'py') });
    }
    return result;
  }

  function evalExpr(node) {
    switch (node.type) {
      case 'Literal':
        return node.value;

      case 'ArrayLiteral':
        if(node.elements.length>60)throw new CustomCodeError(node.line,'Array/list limit is 60 elements.','Runtime Error');
        return node.elements.map((el) => evalExpr(el));

      case 'NewArray': {
        const sz = evalExpr(node.size);
        if (typeof sz !== 'number' || !Number.isInteger(sz) || sz < 0 || sz > 60) {
          throw new CustomCodeError(node.line, `Invalid array size (${sz}). Size must be an integer between 0 and 60.`, 'Runtime Error');
        }
        if (node.columns) {
          const columns = evalExpr(node.columns);
          if (!Number.isInteger(columns) || columns < 1 || columns > 60 || sz * columns > 1024) {
            throw new CustomCodeError(node.line, 'Matrix columns must be between 1 and 60 with at most 1024 cells.', 'Runtime Error');
          }
          return Array.from({ length: sz }, () => Array(columns).fill(0));
        }
        return new Array(sz).fill(0);
      }

      case 'Ident':
        return getVar(node.line, node.name);

      case 'MemberExpr': {
        const obj = evalExpr(node.object);
        if (node.property === 'length' && Array.isArray(obj)) {
          return obj.length;
        }
        throw new CustomCodeError(node.line, `Unsupported property ".${node.property}".`, 'Unsupported Construct');
      }

      case 'IndexExpr': {
        const obj = evalExpr(node.object);
        let idx = evalExpr(node.index);
        if(lang==='py'&&Array.isArray(obj)&&Number.isInteger(idx)&&idx<0)idx+=obj.length;
        if (!Array.isArray(obj)) {
          throw new CustomCodeError(node.line, 'Indexing "[...]" can only be used on an array.', 'Runtime Error');
        }
        if (typeof idx !== 'number' || !Number.isInteger(idx)) {
          throw new CustomCodeError(node.line, `Array index must be an integer, got ${fmtShort(idx)}.`, 'Runtime Error');
        }
        if (!Number.isInteger(idx) || idx < 0 || idx >= obj.length) {
          throw new CustomCodeError(
            node.line,
            `Array index out of bounds: tried index ${idx}, valid indices are 0 to ${obj.length - 1}.`,
            'Runtime Error'
          );
        }
        if (obj === primaryArr) {
          stepReads.push(idx);
        } else if (graphCtx && obj[idx]) {
          // Identify the row by reference. Evaluating g[i++] again would advance i twice.
          const u = graphCtx.adj.indexOf(obj);
          if (u >= 0) {
            stepEdges.push([u, idx]);
            stepReads.push(u, idx);
          }
        }
        trackCell(obj, idx);
        return obj[idx];
      }

      case 'UnaryExpr': {
        const v = evalExpr(node.argument);
        if (node.op === '-') return -v;
        if (node.op === '+') return +v;
        if (node.op === '!' || node.op === 'not') return !toBool(v);
        return v;
      }

      case 'UpdateExpr': {
        const delta = node.op === '++' ? 1 : -1;
        if (node.argument.type === 'Ident') {
          const oldVal = getVar(node.line, node.argument.name);
          const nextVal = oldVal + delta;
          setVar(node.argument.name, nextVal, false);
          return node.prefix ? nextVal : oldVal;
        }
        if (node.argument.type === 'IndexExpr') {
          const obj = evalExpr(node.argument.object);
          const idx = evalExpr(node.argument.index);
          if (!Array.isArray(obj) || obj === grid || !Number.isInteger(idx) || idx < 0 || idx >= obj.length) {
            throw new CustomCodeError(node.line, `Array index ${idx} out of bounds.`, 'Runtime Error');
          }
          if (obj === primaryArr) stepReads.push(idx);
          const oldVal = obj[idx];
          obj[idx] = oldVal + delta;
          trackCell(obj, idx, true);
          return node.prefix ? obj[idx] : oldVal;
        }
        throw new CustomCodeError(node.line, 'Invalid target for ++ / --.', 'Syntax Error');
      }

      case 'BinaryExpr': {
        if (node.op === '&&' || node.op === 'and') {
          return toBool(evalExpr(node.left)) && toBool(evalExpr(node.right));
        }
        if (node.op === '||' || node.op === 'or') {
          return toBool(evalExpr(node.left)) || toBool(evalExpr(node.right));
        }
        const l = evalExpr(node.left);
        const r = evalExpr(node.right);
        switch (node.op) {
          case '+':
          case '-':
          case '*':
          case '/':
          case '//':
          case '%':
            return calculate(node.line, node.op, l, r);
          case '==': return l === r;
          case '!=': return l !== r;
          case '<': return l < r;
          case '<=': return l <= r;
          case '>': return l > r;
          case '>=': return l >= r;
          default:
            throw new CustomCodeError(node.line, `Unsupported operator "${node.op}".`, 'Unsupported Construct');
        }
      }

      case 'TernaryExpr':
        return toBool(evalExpr(node.test)) ? evalExpr(node.consequent) : evalExpr(node.alternate);

      case 'CallExpr':
        return evalCall(node);

      default:
        throw new CustomCodeError(node.line, `Unsupported expression "${node.type}".`, 'Unsupported Construct');
    }
  }

  function evalCall(node) {
    const args = node.args.map((a) => evalExpr(a));
    const name = node.callee;
    const fail = message => { throw new CustomCodeError(node.line,message,'Runtime Error'); };
    const list = (v,label=name) => {
      if(!Array.isArray(v))fail(label+' expects a list or array.');
      return v;
    };
    const numeric = (values,label=name) => {
      if (!values.every(v=>Number.isFinite(v)||typeof v==='boolean')) fail(label+' expects numeric values.');
      return values.map(Number);
    };
    const contains=(value,target,seen=new Set())=>{if(value===target)return true;if(!Array.isArray(value)||seen.has(value))return false;seen.add(value);return value.some(v=>contains(v,target,seen));};
    const limit = (v) => {if(v.length>60)fail('List limit is 60 elements in the visual interpreter.');return v;};
    const sorted = values => {
      // Stable merge sort gives a known O(n log n) implementation bound.
      if(values.length<2)return values.slice();
      const mid=values.length>>1,a=sorted(values.slice(0,mid)),b=sorted(values.slice(mid));
      let i=0,j=0;const out=[];
      while(i<a.length&&j<b.length)out.push(a[i]<=b[j]?a[i++]:b[j++]);
      return out.concat(a.slice(i),b.slice(j));
    };
    if(lang==='py'&&name==='sum'){
      if(args.length<1||args.length>2)fail('sum() expects an iterable and optional start value.');
      const a=list(args[0]), values=numeric(a), start=args.length===2?numeric([args[1]])[0]:0;
      let total=start;
      for(let i=0;i<values.length;i++){
        resetStepTrackers();if(a===primaryArr)stepReads.push(i);
        total=calculate(node.line,'+',total,values[i]);
        record('builtin',node.line,`sum(): add element ${i}; running total = ${total}.`,{register:{name:'sum()',value:total,kind:'computed'}});
      }
      return total;
    }
    if(lang==='py'&&name==='range'){
      if(args.length<1||args.length>3||!args.every(Number.isInteger))fail('range() requires one to three integer arguments.');
      const [start,stop,step]=args.length===1?[0,args[0],1]:[args[0],args[1],args[2]??1];
      if(!step)fail('range() step cannot be zero.');
      const out=[];for(let i=start;step>0?i<stop:i>stop;i+=step){out.push(i);limit(out);}return out;
    }
    if(lang==='py'&&['sorted','reversed','list','any','all'].includes(name)){
      if(name==='list'&&!args.length)return [];
      if(args.length!==1)fail(name+'() expects one argument.');
      const a=list(args[0]);
      if(name==='sorted')return sorted(numeric(a));
      if(name==='reversed')return a.slice().reverse();
      if(name==='any')return a.some(toBool);
      if(name==='all')return a.every(toBool);
      return limit(a.slice());
    }
    if(['Arrays.sort','Arrays.fill'].includes(name)){
      if(args.length!==(name==='Arrays.sort'?1:2))fail(name+' has an invalid argument count.');
      const a=list(args[0]);if(name==='Arrays.sort')a.splice(0,a.length,...sorted(numeric(a)));else a.fill(args[1]);
      return undefined;
    }
    if(lang==='py'&&/^[A-Za-z_]\w*\.(append|extend|pop|reverse|sort|count|index|clear|copy)$/.test(name)){
      const [variable,method]=name.split('.'),a=list(getVar(node.line,variable),name);
      if(['append','extend','count','index'].includes(method)&&args.length!==1)fail(name+' expects one argument.');
      if(['reverse','sort','clear','copy'].includes(method)&&args.length)fail(name+' does not accept arguments in this interpreter.');
      if(method==='append'){if(contains(args[0],a))fail('Recursive list references are unsupported.');limit([...a,args[0]]);a.push(args[0]);watchArray(variable,a);return undefined;}
      if(method==='extend'){const b=list(args[0]);if(b.some(v=>contains(v,a)))fail('Recursive list references are unsupported.');limit([...a,...b]);a.push(...b);watchArray(variable,a);return undefined;}
      if(method==='pop'){if(args.length>1)fail('pop() expects at most one argument.');let i=args[0]??-1;if(i<0)i+=a.length;if(!Number.isInteger(i)||i<0||i>=a.length)fail('pop index out of range.');return a.splice(i,1)[0];}
      if(method==='sort'){a.splice(0,a.length,...sorted(numeric(a)));return undefined;}
      if(method==='reverse'){a.reverse();return undefined;}
      if(method==='clear'){a.length=0;return undefined;}
      if(method==='copy')return a.slice();
      if(method==='count')return a.filter(v=>v===args[0]).length;
      const i=a.indexOf(args[0]);if(i<0)fail('Value is not in list.');return i;
    }

    if (name === 'print' || name === 'System.out.print' || name === 'System.out.println') {
      if(args.length===1)lastPrinted={name:'Printed output',value:copyValue(args[0]),kind:'printed'};
      output += args.map(fmtShort).join(' ') + (name === 'System.out.print' ? '' : '\n');
      return undefined;
    }
    if (name === 'printf') {
      if (typeof args[0] !== 'string') throw new CustomCodeError(node.line, 'printf expects a format string.', 'Runtime Error');
      let arg = 1;
      const message = args[0].replace(/%(%|d|i|s)/g, (_, spec) => spec === '%' ? '%' : fmtShort(args[arg++]));
      output += message;
      return message.length;
    }
    if (name === 'len') {
      if (args.length !== 1 || (!Array.isArray(args[0])&&typeof args[0]!=='string')) {
        throw new CustomCodeError(node.line, 'len() expects a single list/array argument.', 'Runtime Error');
      }
      return args[0].length;
    }
    if (name === 'min' || name === 'Math.min') {
      if (args.length < 1) throw new CustomCodeError(node.line, `${name}() needs at least 1 argument.`, 'Runtime Error');
      const values=numeric(args.length===1&&Array.isArray(args[0])?args[0]:args);if(!values.length)fail('min() argument is empty.');return Math.min(...values);
    }
    if (name === 'max' || name === 'Math.max') {
      if (args.length < 1) throw new CustomCodeError(node.line, `${name}() needs at least 1 argument.`, 'Runtime Error');
      const values=numeric(args.length===1&&Array.isArray(args[0])?args[0]:args);if(!values.length)fail('max() argument is empty.');return Math.max(...values);
    }
    if (name === 'abs' || name === 'Math.abs') {
      if (args.length !== 1) throw new CustomCodeError(node.line, `${name}() expects 1 argument.`, 'Runtime Error');
      return Math.abs(args[0]);
    }
    if (name === 'int'||name==='float'){
      if(args.length>1)fail(name+'() expects at most one argument.');
      const v=args.length?args[0]:0;
      if(!(Number.isFinite(v)||typeof v==='boolean'||typeof v==='string'&&v.trim()!==''))fail('Invalid value for '+name+'().');
      if(name==='int'&&typeof v==='string'&&!/^[+-]?\d+$/.test(v.trim()))fail('Invalid integer literal.');
      const result=Number(v);if(!Number.isFinite(result)||Number.isInteger(result)&&!Number.isSafeInteger(result))fail('Invalid or unsupported numeric value.');
      return name==='int'?Math.trunc(result):result;
    }
    if(name==='str'){if(args.length>1)fail('str() expects at most one argument.');return args.length?fmtShort(args[0]):'';}
    if(name==='bool'){if(args.length>1)fail('bool() expects at most one argument.');return toBool(args[0]);}
    if(name==='pow'){if(args.length!==2)fail('pow() expects two arguments in this interpreter.');const [a,b]=numeric(args);const v=a**b;if(!Number.isFinite(v)||Number.isInteger(v)&&!Number.isSafeInteger(v))fail('Power result exceeds supported precision.');return v;}
    if(name==='input'){
      if(args.length>1)fail('input() expects at most one prompt.');
      if(inputKind==='none'||inputCursor>=rawInputLines.length||!String(inputText||'').trim())fail('No input available. Select Test Input and enter the required value before running.');
      if(args.length)output+=fmtShort(args[0]);
      return rawInputLines[inputCursor++];
    }

    const fn = funcs.get(name);
    if (!fn) {
      throw new CustomCodeError(node.line, `Unknown function "${name}".`, 'Unsupported Construct');
    }
    return invokeFunc(fn, args, node.line, node);
  }

  function invokeFunc(fn, argVals, callLine, callNode = null) {
    if (callStack.length >= MAX_RECURSION) {
      throw new CustomCodeError(
        callLine,
        `Recursion depth exceeded ${MAX_RECURSION} calls (possible infinite recursion). Check your base case.`,
        'Runtime Error'
      );
    }
    if(argVals.length!==fn.params.length)throw new CustomCodeError(callLine,`Function ${fn.name} expects ${fn.params.length} argument(s), got ${argVals.length}.`,'Runtime Error');
    const local = new Map();
    if(lang==='py'){
      const locals=(node)=>{
        if(!node||typeof node!=='object')return;
        if(node.type==='Assign'&&node.target?.type==='Ident')local.set(node.target.name,undefined);
        if(node.type==='TupleAssign')for(const t of node.targets||[])if(t.type==='Ident')local.set(t.name,undefined);
        if(node.type==='RangeForStmt'||node.type==='ForEachStmt')local.set(node.variable,undefined);
        for(const value of Object.values(node))locals(value);
      };locals(fn.body);
    }
    const labelArgs = [];
    fn.params.forEach((p, idx) => {
      const val = idx < argVals.length ? argVals[idx] : 0;
      local.set(p.name, val);
      if (Array.isArray(val)) {
        if (val === primaryArr) primaryArrName = p.name;
        labelArgs.push(p.name);
      } else {
        labelArgs.push(fmtShort(val));
      }
    });

    const frameLabel = `${fn.name}(${labelArgs.join(', ')})`;
    const callerTrackers = { stepReads, stepEdges, arithmetic, cells, written };
    callStack.push(frameLabel);
    frameStack.push(local);

    resetStepTrackers();
    record('call', fn.line, `Enter ${frameLabel}.`);

    let retVal = undefined, retInfo = null;
    try {
      execBlock(fn.body);
    } catch (sig) {
      if (sig instanceof ReturnSignal) {
        retVal = sig.value;
        retInfo = sig.info;
      } else {
        throw sig;
      }
    } finally {
      frameStack.pop();
      callStack.pop();
      ({ stepReads, stepEdges, arithmetic, cells, written } = callerTrackers);
    }
    if (callNode) {
      if (retInfo) returnsByCall.set(callNode, retInfo);
      else returnsByCall.delete(callNode);
    }
    if (!frameStack.length && retInfo) {
      lastRootReturn = retInfo;
      lastRootBinding = null;
    }
    return retVal;
  }

  function assignTarget(line, target, op, val, source) {
    if (target.type === 'Ident') {
      if(lang!=='py'&&!lookupScope(target.name))throw new CustomCodeError(line,`Variable "${target.name}" has not been declared.`,'Runtime Error');
      const next = op === '=' ? val : applyCompound(line, getVar(line, target.name), op, val);
      setVar(target.name, next, false);
      watchArray(target.name, next);
      computed(target.name,next,source,op);
      return { desc: `${target.name} = ${fmtShort(next)}`, swapIndices: null };
    }
    if (target.type === 'IndexExpr') {
      const obj = evalExpr(target.object);
      let idx = evalExpr(target.index);
      if(lang==='py'&&Array.isArray(obj)&&Number.isInteger(idx)&&idx<0)idx+=obj.length;
      if (!Array.isArray(obj)) {
        throw new CustomCodeError(line, 'Indexed assignment requires an array.', 'Runtime Error');
      }
      if (!Number.isInteger(idx) || idx < 0 || idx >= obj.length) {
        throw new CustomCodeError(line, `Array index ${idx} out of bounds (0..${obj.length - 1}).`, 'Runtime Error');
      }
      if (obj === primaryArr || (graphCtx && (target.object.name === 'vis' || target.object.name === 'visited'))) {
        stepReads.push(idx);
      }
      if (grid && (obj === grid || (grid.includes(obj) && Array.isArray(val)))) {
        throw new CustomCodeError(line, 'Assign one matrix cell at a time.', 'Runtime Error');
      }
      trackCell(obj, idx, true);
      const previous = obj[idx];
      const next = op === '=' ? val : applyCompound(line, previous, op, val);
      obj[idx] = next;

      // Detect completion of C/Java 3-step swap: t = a[i]; a[i] = a[j]; a[j] = t;
      let swapIndices = null;
      if (obj === primaryArr && pendingTemp) {
        const temp = pendingTemp;
        if (idx === temp.index && op === '=' && previous === temp.value && source?.type === 'IndexExpr') {
          const from = stepReads[0];
          if (source.object.type === 'Ident' && lookupScope(source.object.name)?.get(source.object.name) === primaryArr && from !== idx && obj[from] === next) {
            temp.destination = from;
            temp.replacement = next;
          }
        } else if (idx === temp.destination && op === '=' && source?.type === 'Ident' && source.name === temp.varName &&
                   previous === temp.replacement && obj[temp.index] === previous && next === temp.value && next !== previous) {
          swapIndices = [temp.index, idx];
          pendingTemp = null;
        } else if (idx === temp.index || idx === temp.destination) {
          pendingTemp = null;
        }
      }
      const arrLabel = grid?.includes(obj) ? 'matrix[' + grid.indexOf(obj) + ']' : target.object.type === 'Ident' ? target.object.name : 'arr';
      return { desc: `${arrLabel}[${idx}] = ${fmtShort(next)}`, swapIndices };
    }
    throw new CustomCodeError(line, 'Invalid assignment target.', 'Syntax Error');
  }

  function applyCompound(line, cur, op, rhs) {
    return calculate(line, op.slice(0, -1), cur, rhs);
  }

  function execBlock(block) {
    for (const stmt of block.stmts) {
      execStmt(stmt);
    }
  }

  function execStmt(stmt) {
    if (!stmt) return;
    resetStepTrackers();

    switch (stmt.type) {
      case 'Block':
        execBlock(stmt);
        return;

      case 'VarDecl': {
        if (stmt.isArray) {
          let arrVal;
          if (stmt.arrayInit) {
            arrVal = stmt.arrayInit.map((el) => evalExpr(el));
            if (stmt.size) {
              const declared = evalExpr(stmt.size);
              if (typeof declared !== 'number' || !Number.isInteger(declared) || declared < 0 || declared > 60) {
                throw new CustomCodeError(stmt.line, `Invalid array size ${declared} (must be 0..60).`, 'Runtime Error');
              }
              if (arrVal.length > declared) {
                throw new CustomCodeError(stmt.line, `Too many initial values for "${stmt.name}": ${arrVal.length} given but the size is ${declared}.`, 'Runtime Error');
              }
              while (arrVal.length < declared) arrVal.push(0); // like C: the rest is zero
            }
          } else if (stmt.init) {
            const v = evalExpr(stmt.init);
            if (!Array.isArray(v)) throw new CustomCodeError(stmt.line, `Expected array initializer for "${stmt.name}".`, 'Runtime Error');
            arrVal = v;
          } else if (stmt.size) {
            const sz = evalExpr(stmt.size);
            if (typeof sz !== 'number' || sz < 0 || sz > 60) {
              throw new CustomCodeError(stmt.line, `Invalid array size ${sz} (must be 0..60).`, 'Runtime Error');
            }
            arrVal = new Array(sz).fill(0);
          } else {
            arrVal = [];
          }
          setVar(stmt.name, arrVal, true);
          watchArray(stmt.name, arrVal);
          record('init', stmt.line, `Declare array ${stmt.name} = [${arrVal.join(', ')}].`, {returnInfo:bindReturn(stmt.init, stmt.name, arrVal)});
        } else {
          const val = stmt.init ? evalExpr(stmt.init) : frameStack.length ? undefined : 0;
          setVar(stmt.name, val, true);
          watchArray(stmt.name, val);
          computed(stmt.name,val,stmt.init);
          // Track temp copy from primary array (e.g. int t = a[j];) for swap detection
          if (
            stmt.init &&
            stmt.init.type === 'IndexExpr' &&
            stmt.init.object.type === 'Ident' &&
            lookupScope(stmt.init.object.name)?.get(stmt.init.object.name) === primaryArr &&
            stepReads.length === 1
          ) {
            pendingTemp = { varName: stmt.name, index: stepReads[0], value: val };
          }
          record('init', stmt.line, val===undefined?`Declare ${stmt.name} without initialization.`:`${stmt.name} = ${fmtShort(val)}.`, {returnInfo:bindReturn(stmt.init, stmt.name, val)});
        }
        return;
      }

      case 'Assign': {
        const val = evalExpr(stmt.value);
        if (
          stmt.op === '=' &&
          stmt.target.type === 'Ident' &&
          stmt.value.type === 'IndexExpr' &&
          stepReads.length === 1
        ) {
          pendingTemp = { varName: stmt.target.name, index: stepReads[0], value: val };
        }
        const { desc, swapIndices } = assignTarget(stmt.line, stmt.target, stmt.op, val, stmt.value);
        if (swapIndices) {
          record('swap', stmt.line, `Complete swap at indices ${swapIndices[0]} and ${swapIndices[1]} (${desc}).`, {
            swap: swapIndices,
          });
        } else {
          record('assign', stmt.line, `${desc}.`, {returnInfo:stmt.op === '=' && stmt.target.type === 'Ident' ? bindReturn(stmt.value, stmt.target.name, val) : null});
        }
        return;
      }

      case 'Swap': {
        const [t0, t1] = [stmt.left, stmt.right];
        const before = primaryArr?.slice();
        const v0 = evalExpr(stmt.values[0]);
        const v1 = evalExpr(stmt.values[1]);
        let idx0 = null;
        let idx1 = null;
        if (t0.type === 'IndexExpr') idx0 = evalExpr(t0.index);
        if (t1.type === 'IndexExpr') idx1 = evalExpr(t1.index);
        const r0 = assignTarget(stmt.line, t0, '=', v0);
        const r1 = assignTarget(stmt.line, t1, '=', v1);
        const isArrSwap =
          t0.type === 'IndexExpr' &&
          t1.type === 'IndexExpr' &&
          t0.object.type === 'Ident' &&
          t1.object.type === 'Ident' &&
          lookupScope(t0.object.name)?.get(t0.object.name) === primaryArr &&
          lookupScope(t1.object.name)?.get(t1.object.name) === primaryArr &&
          idx0 !== null &&
          idx1 !== null &&
          idx0 !== idx1 &&
          before[idx0] !== before[idx1] &&
          primaryArr[idx0] === before[idx1] &&
          primaryArr[idx1] === before[idx0];
        if (isArrSwap) {
          record('swap', stmt.line, `Swap indices ${idx0} and ${idx1}: ${r0.desc}, ${r1.desc}.`, {
            swap: [idx0, idx1],
          });
        } else {
          record('assign', stmt.line, `Parallel update: ${r0.desc}, ${r1.desc}.`);
        }
        return;
      }

      case 'TupleAssign': {
        const vals = stmt.values.map((v) => evalExpr(v));
        const parts = stmt.targets.map((trg, i) => assignTarget(stmt.line, trg, '=', vals[i]).desc);
        record('assign', stmt.line, `Parallel update: ${parts.join(', ')}.`);
        return;
      }

      case 'IfStmt': {
        const cond = toBool(evalExpr(stmt.test));
        record('compare', stmt.line, `Condition evaluates to ${cond ? 'true' : 'false'}.`);
        if (cond) {
          execBlock(stmt.consequent);
        } else if (stmt.alternate) {
          if (stmt.alternate.type === 'IfStmt') execStmt(stmt.alternate);
          else execBlock(stmt.alternate);
        }
        return;
      }

      case 'WhileStmt': {
        for (;;) {
          resetStepTrackers();
          const cond = toBool(evalExpr(stmt.test));
          record('loop', stmt.line, `While condition is ${cond ? 'true (enter loop)' : 'false (exit loop)'}.`);
          if (!cond) break;
          try {
            execBlock(stmt.body);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        return;
      }

      case 'ForStmt': {
        const declarations = stmt.init?.type === 'Block' ? stmt.init.stmts : [stmt.init];
        const scope = activeScope();
        const previous = declarations.filter(d => d?.type === 'VarDecl')
          .map(({ name }) => ({ name, existed: scope.has(name), value: scope.get(name) }));
        try {
          if (stmt.init) execStmt(stmt.init);
          for (;;) {
            resetStepTrackers();
            const cond = stmt.test ? toBool(evalExpr(stmt.test)) : true;
            record('loop', stmt.line, `For-loop check is ${cond ? 'true' : 'false (exit loop)'}.`);
            if (!cond) break;
            try {
              execBlock(stmt.body);
            } catch (sig) {
              if (sig instanceof BreakSignal) break;
              if (sig instanceof ContinueSignal) {
                if (stmt.update) execStmt(stmt.update);
                continue;
              }
              throw sig;
            }
            if (stmt.update) execStmt(stmt.update);
          }
        } finally {
          for (const { name, existed, value } of previous) {
            if (existed) scope.set(name, value);
            else scope.delete(name);
          }
        }
        return;
      }

      case 'RangeForStmt': {
        const args = stmt.rangeArgs.map((a) => evalExpr(a));
        let start = 0;
        let stop = 0;
        let step = 1;
        if (args.length === 1) {
          stop = args[0];
        } else if (args.length === 2) {
          [start, stop] = args;
        } else {
          [start, stop, step] = args;
        }
        if(![start,stop,step].every(Number.isInteger))throw new CustomCodeError(stmt.line,'range() arguments must be integers.','Runtime Error');
        if (step === 0) {
          throw new CustomCodeError(stmt.line, 'range() step argument must not be zero.', 'Runtime Error');
        }
        for (let cur = start; step > 0 ? cur < stop : cur > stop; cur += step) {
          resetStepTrackers();
          setVar(stmt.variable, cur, false);
          record('loop', stmt.line, `Loop iteration ${stmt.variable} = ${cur}.`);
          try {
            execBlock(stmt.body);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        return;
      }

      case 'ForEachStmt': {
        const arr = evalExpr(stmt.iterable);
        if (!Array.isArray(arr)) {
          throw new CustomCodeError(stmt.line, 'For-each loop expects an array or list.', 'Runtime Error');
        }
        for (let idx = 0; idx < arr.length; idx++) {
          resetStepTrackers();
          setVar(stmt.variable, arr[idx], false);
          if (arr === primaryArr) stepReads.push(idx);
          iterationStack.push({ array: arr, index: idx, variable: stmt.variable, value: arr[idx] });
          try {
            record('loop', stmt.line, `For-each ${stmt.variable} = ${fmtShort(arr[idx])} (index ${idx}).`);
            execBlock(stmt.body);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          } finally {
            iterationStack.pop();
          }
        }
        return;
      }

      case 'ReturnStmt': {
        const val = stmt.value ? evalExpr(stmt.value) : undefined;
        const info = stmt.value && val !== undefined ? {
          name: stmt.value.type === 'Ident' ? stmt.value.name : 'Return value',
          value: copyValue(val), functionName: currentFunction(), kind: 'return',
        } : null;
        record('return', stmt.line, val !== undefined ? `Return ${fmtShort(val)}.` : 'Return from function.', {returnInfo:info, result:val});
        throw new ReturnSignal(val, info);
      }

      case 'BreakStmt':
        record('break', stmt.line, 'Break out of loop.');
        throw new BreakSignal();

      case 'ContinueStmt':
        record('continue', stmt.line, 'Continue to next loop iteration.');
        throw new ContinueSignal();

      case 'ExprStmt': {
        const val = evalExpr(stmt.expr);
        record(output ? 'output' : 'step', stmt.line, output ? 'Write to program output.' : `Evaluated expression (${fmtShort(val)}).`);
        return;
      }

      default:
        throw new CustomCodeError(stmt.line, `Unsupported statement "${stmt.type}".`, 'Unsupported Construct');
    }
  }

  // Entry point execution
  let finalResult = undefined;
  if (topStmts.length > 0) {
    for (const s of topStmts) {
      try {
        execStmt(s);
      } catch (sig) {
        if (sig instanceof ReturnSignal) {
          finalResult = sig.value;
          lastRootReturn = sig.info;
          break;
        }
        throw sig;
      }
    }
  }
  if (funcs.size > 0 && (!topStmts.length || (lang !== 'py' && topStmts.every(stmt => stmt.type === 'VarDecl')))) {
    const entry = funcs.get('main') || [...funcs.values()][funcs.size - 1];
    const boundArgs = bindEntryArgs(entry, parsedInput, inputKind, graphCtx, lang);
    finalResult = invokeFunc(entry, boundArgs, entry.line);
  } else if (!topStmts.length) {
    throw new CustomCodeError(1, 'No executable statements or functions found.', 'Syntax Error');
  }

  const lastLine = recorder.steps.length > 0 ? recorder.steps[recorder.steps.length - 1].line : 1;
  resetStepTrackers();
  // A caller may overwrite its destination after a return. Do not display
  // the old value as the current contents of that variable.
  let finalInfo = lastRootReturn;
  if (finalInfo && lastRootBinding &&
      !Object.is(globalScope.get(lastRootBinding.name), lastRootBinding.value)) {
    finalInfo = { ...finalInfo, name: 'Return value', kind: 'historical' };
  }
  if (finalInfo && lastRootBinding && Array.isArray(lastRootBinding.value) &&
      JSON.stringify(lastRootBinding.value) !== JSON.stringify(finalInfo.value)) {
    finalInfo = { ...finalInfo, name: 'Return value', kind: 'historical' };
  }
  const doneNote =
    finalResult !== undefined
      ? `Finished execution. Returned ${fmtShort(finalResult)}.`
      : finalInfo
      ? `Finished execution. Last recorded function return: ${fmtShort(finalInfo.value)}.`
      : primaryArr
      ? 'Finished execution. See the final program state below.'
      : 'Finished execution.';
  record('done', lastLine, doneNote, {
    result: finalResult,
    returnInfo: finalInfo || lastPrinted,
    sorted: [],
    doneLabel: finalResult !== undefined ? String(finalResult) : 'done!',
  });

  return { steps: recorder.steps, ast };
}

const ARRAY_PARAM_NAMES = new Set(['a', 'arr', 'nums', 'list']);
const SCALAR_PARAM_NAMES = new Set([
  'n', 'len', 'size', 'target', 'key', 'x', 'val', 'k', 'lo', 'low', 'left', 'l', 'hi', 'high', 'right', 'r',
  's', 'start', 'src', 'u', 'v', 'nodes',
]);

// Python parameters have no types, so a name like "data" or "values" is accepted as the array / graph
// when it is the FIRST parameter and is not one of the well-known scalar names.
function bindEntryArgs(fn, parsedInput, inputKind, graphCtx, lang) {
  return fn.params.map((p, idx) => {
    if (p.commandLineArgs) return [];
    if (inputKind === 'none') {
      throw new CustomCodeError(fn.line, 'Choose a Test Input type for the parameters of '+fn.name+'().', 'Input Error');
    }
    const lower = p.name.toLowerCase();
    const positional = lang === 'py' && idx === 0 && !SCALAR_PARAM_NAMES.has(lower);
    if (inputKind === 'matrix') {
      const grid = parsedInput.matrix;
      if (p.is2D || idx === 0 || ['a','mat','matrix'].includes(lower)) return grid;
      if (['cols','columns','c','width'].includes(lower)) return grid[0].length;
      if (['rows','r','height'].includes(lower)) return grid.length;
      return idx === 1 ? grid.length : grid[0].length;
    }
    if (inputKind === 'graph' && graphCtx) {
      if (p.is2D || lower === 'g' || lower === 'graph' || lower === 'adj' || positional) return graphCtx.adj;
      if (lower === 'n' || lower === 'nodes' || lower === 'v') return graphCtx.n;
      if (lower === 's' || lower === 'start' || lower === 'src' || lower === 'u') return graphCtx.start;
      return 0;
    }
    if (inputKind === 'number') {
      return parsedInput.n;
    }
    const arr = parsedInput.arr;
    if (p.isArray || ARRAY_PARAM_NAMES.has(lower) || positional) {
      return arr;
    }
    if (lower === 'n' || lower === 'len' || lower === 'size') return arr.length;
    if (lower === 'target' || lower === 'key' || lower === 'x' || lower === 'val' || lower === 'k') {
      return parsedInput.target !== undefined ? parsedInput.target : arr[0] ?? 0;
    }
    if (lower === 'lo' || lower === 'low' || lower === 'left' || lower === 'l') return 0;
    if (lower === 'hi' || lower === 'high' || lower === 'right' || lower === 'r') return Math.max(0, arr.length - 1);
    return parsedInput.target !== undefined ? parsedInput.target : arr[0] ?? 0;
  });
}
