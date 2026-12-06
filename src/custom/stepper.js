// Step-by-step AST interpreter for Custom Code mode.
// Executes the shared AST and records line numbers, variables, array/graph states, and call stack
// into the exact step format consumed by CodeView, Stage, Watch, CallStackPanel, MatrixPanel, and TraceTable.
import { createRecorder } from '../engine/recorder.js';
import { getInputKind } from '../engine/input.js';
import { buildGraph, adjMatrix, nodeLabels, mat } from '../engine/graphs.js';
import { CustomCodeError } from './ast.js';
import { parseCustomCode } from './parser.js';

const MAX_CUSTOM_STEPS = 3000;
const MAX_RECURSION = 35;

class ReturnSignal {
  constructor(value) {
    this.value = value;
  }
}
class BreakSignal {}
class ContinueSignal {}

function toBool(v) {
  return Boolean(v);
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

  if (inputKind === 'array' || inputKind === 'arrayTarget') {
    primaryArr = parsedInput.arr; // same object the entry function receives, so the stage sees every swap
    globalScope.set('a', primaryArr);
    globalScope.set('arr', primaryArr);
    globalScope.set('n', primaryArr.length);
    if (inputKind === 'arrayTarget') {
      globalScope.set('target', parsedInput.target);
    }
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
    primaryArr = [parsedInput.n];
  }

  // Per-step visual trackers reset before evaluating each statement
  let stepReads = [];
  let stepEdges = [];
  let pendingTemp = null; // tracks `t = a[i]` for C/Java 3-line swap detection

  function activeScope() {
    return frameStack.length > 0 ? frameStack[frameStack.length - 1] : globalScope;
  }

  function lookupScope(name) {
    for (let k = frameStack.length - 1; k >= 0; k--) {
      if (frameStack[k].has(name)) return frameStack[k];
    }
    if (globalScope.has(name)) return globalScope;
    return null;
  }

  function getVar(line, name) {
    const sc = lookupScope(name);
    if (!sc) {
      throw new CustomCodeError(line, `Variable "${name}" is used before being defined.`, 'Runtime Error');
    }
    return sc.get(name);
  }

  function setVar(name, val, declareLocal = false) {
    if (declareLocal) {
      activeScope().set(name, val);
      return;
    }
    const sc = lookupScope(name);
    if (sc) sc.set(name, val);
    else activeScope().set(name, val);
  }

  function collectVars() {
    const out = {};
    const mergeScope = (sc) => {
      for (const [k, v] of sc.entries()) {
        if (Array.isArray(v)) {
          // Show small 1D helper arrays in watch if not the primary stage array
          if (v !== primaryArr && (!graphCtx || v !== graphCtx.adj) && v.length <= 10 && !Array.isArray(v[0])) {
            out[k] = [...v];
          }
        } else {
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
    const vars = collectVars();
    const uniqReads = [...new Set(stepReads)];
    const active = extra.active !== undefined ? extra.active : uniqReads;
    const swap = extra.swap || [];

    let arrForStage = null;
    let graphForStage = null;
    let matrixForStage = null;

    if (graphCtx) {
      graphForStage = graphCtx.graph;
      const labels = nodeLabels(graphCtx.n);
      matrixForStage = mat('Adjacency matrix g', labels, labels, graphCtx.adj, { corner: 'u \\ v' });
    } else if (inputKind === 'number') {
      const numEntries = Object.entries(vars).filter(
        ([, v]) => typeof v === 'number' && Number.isFinite(v)
      );
      if (extra.finalDigits) {
        arrForStage = extra.finalDigits;
      } else if (numEntries.length > 1) {
        arrForStage = numEntries.slice(0, 6).map(([, v]) => Math.max(0, v));
        extra.labels = Object.fromEntries(numEntries.slice(0, 6).map(([k, v], idx) => [idx, `${k}:${v}`]));
        const palette = ['cons', 'active', 'vowel', 'second', 'other', 'sorted'];
        extra.colors = Object.fromEntries(numEntries.slice(0, 6).map((_, idx) => [idx, palette[idx % palette.length]]));
      } else {
        const val = numEntries.length === 1 ? Math.abs(numEntries[0][1]) : Math.abs(parsedInput.n);
        const digits = String(Math.trunc(val)).split('').map(Number);
        arrForStage = digits.length > 0 ? digits : [0];
        extra.labels = Object.fromEntries(arrForStage.map((d, idx) => [idx, String(d)]));
      }
    } else if (primaryArr) {
      arrForStage = [...primaryArr];
    } else {
      // Fallback visual bars when tracing pure scalar functions
      const nums = Object.values(vars).filter((x) => typeof x === 'number' && Number.isFinite(x));
      if (nums.length > 0) arrForStage = nums.slice(0, 8);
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
      visited: graphCtx ? findVisitedNodes() : [],
      matrix: matrixForStage,
      stack: callStack.length > 0 ? [...callStack] : null,
      note: `Line ${line}: ${note}`,
    });
    // Attach 1-based line number directly onto the recorded step
    recorder.steps[recorder.steps.length - 1].line = line;
  }

  function resetStepTrackers() {
    stepReads = [];
    stepEdges = [];
  }

  function evalExpr(node) {
    switch (node.type) {
      case 'Literal':
        return node.value;

      case 'ArrayLiteral':
        return node.elements.map((el) => evalExpr(el));

      case 'NewArray': {
        const sz = evalExpr(node.size);
        if (typeof sz !== 'number' || !Number.isInteger(sz) || sz < 0 || sz > 60) {
          throw new CustomCodeError(node.line, `Invalid array size (${sz}). Size must be an integer between 0 and 60.`, 'Runtime Error');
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
        const idx = evalExpr(node.index);
        if (!Array.isArray(obj)) {
          throw new CustomCodeError(node.line, 'Indexing "[...]" can only be used on an array.', 'Runtime Error');
        }
        if (typeof idx !== 'number' || !Number.isInteger(idx)) {
          throw new CustomCodeError(node.line, `Array index must be an integer, got ${fmtShort(idx)}.`, 'Runtime Error');
        }
        if (idx < 0 || idx >= obj.length) {
          throw new CustomCodeError(
            node.line,
            `Array index out of bounds: tried index ${idx}, valid indices are 0 to ${obj.length - 1}.`,
            'Runtime Error'
          );
        }
        if (obj === primaryArr) {
          stepReads.push(idx);
        } else if (graphCtx && node.object.type === 'IndexExpr' && node.object.object.type === 'Ident' && node.object.object.name === 'g') {
          const u = evalExpr(node.object.index);
          if (Number.isInteger(u) && obj[idx]) {
            stepEdges.push([u, idx]);
          }
        }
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
          if (!Array.isArray(obj) || idx < 0 || idx >= obj.length) {
            throw new CustomCodeError(node.line, `Array index ${idx} out of bounds.`, 'Runtime Error');
          }
          if (obj === primaryArr) stepReads.push(idx);
          const oldVal = obj[idx];
          obj[idx] = oldVal + delta;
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
          case '+': return l + r;
          case '-': return l - r;
          case '*': return l * r;
          case '/':
            if (r === 0) throw new CustomCodeError(node.line, 'Division by zero.', 'Runtime Error');
            return lang === 'py' ? l / r : Math.trunc(l / r);
          case '//':
            if (r === 0) throw new CustomCodeError(node.line, 'Integer division by zero.', 'Runtime Error');
            return Math.floor(l / r);
          case '%':
            if (r === 0) throw new CustomCodeError(node.line, 'Modulo by zero.', 'Runtime Error');
            return l % r;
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

    if (name === 'len') {
      if (args.length !== 1 || !Array.isArray(args[0])) {
        throw new CustomCodeError(node.line, 'len() expects a single list/array argument.', 'Runtime Error');
      }
      return args[0].length;
    }
    if (name === 'min' || name === 'Math.min') {
      if (args.length < 1) throw new CustomCodeError(node.line, `${name}() needs at least 1 argument.`, 'Runtime Error');
      return Math.min(...args);
    }
    if (name === 'max' || name === 'Math.max') {
      if (args.length < 1) throw new CustomCodeError(node.line, `${name}() needs at least 1 argument.`, 'Runtime Error');
      return Math.max(...args);
    }
    if (name === 'abs' || name === 'Math.abs') {
      if (args.length !== 1) throw new CustomCodeError(node.line, `${name}() expects 1 argument.`, 'Runtime Error');
      return Math.abs(args[0]);
    }
    if (name === 'int') return Math.trunc(Number(args[0] || 0));
    if (name === 'bool') return Boolean(args[0]);

    const fn = funcs.get(name);
    if (!fn) {
      throw new CustomCodeError(node.line, `Unknown function "${name}".`, 'Unsupported Construct');
    }
    return invokeFunc(fn, args, node.line);
  }

  function invokeFunc(fn, argVals, callLine) {
    if (callStack.length >= MAX_RECURSION) {
      throw new CustomCodeError(
        callLine,
        `Recursion depth exceeded ${MAX_RECURSION} calls (possible infinite recursion). Check your base case.`,
        'Runtime Error'
      );
    }
    const local = new Map();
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
    callStack.push(frameLabel);
    frameStack.push(local);

    resetStepTrackers();
    record('call', fn.line, `Enter ${frameLabel}.`);

    let retVal = undefined;
    try {
      execBlock(fn.body);
    } catch (sig) {
      if (sig instanceof ReturnSignal) {
        retVal = sig.value;
      } else {
        throw sig;
      }
    } finally {
      frameStack.pop();
      callStack.pop();
    }
    return retVal;
  }

  function assignTarget(line, target, op, val) {
    if (target.type === 'Ident') {
      const next = op === '=' ? val : applyCompound(line, getVar(line, target.name), op, val);
      setVar(target.name, next, false);
      return { desc: `${target.name} = ${fmtShort(next)}`, swapIndices: null };
    }
    if (target.type === 'IndexExpr') {
      const obj = evalExpr(target.object);
      const idx = evalExpr(target.index);
      if (!Array.isArray(obj)) {
        throw new CustomCodeError(line, 'Indexed assignment requires an array.', 'Runtime Error');
      }
      if (idx < 0 || idx >= obj.length) {
        throw new CustomCodeError(line, `Array index ${idx} out of bounds (0..${obj.length - 1}).`, 'Runtime Error');
      }
      if (obj === primaryArr) stepReads.push(idx);
      const next = op === '=' ? val : applyCompound(line, obj[idx], op, val);
      obj[idx] = next;

      // Detect completion of C/Java 3-step swap: t = a[i]; a[i] = a[j]; a[j] = t;
      let swapIndices = null;
      if (
        obj === primaryArr &&
        pendingTemp &&
        pendingTemp.value === next &&
        pendingTemp.index !== idx
      ) {
        swapIndices = [pendingTemp.index, idx];
        pendingTemp = null;
      }
      const arrLabel = target.object.type === 'Ident' ? target.object.name : 'arr';
      return { desc: `${arrLabel}[${idx}] = ${fmtShort(next)}`, swapIndices };
    }
    throw new CustomCodeError(line, 'Invalid assignment target.', 'Syntax Error');
  }

  function applyCompound(line, cur, op, rhs) {
    switch (op) {
      case '+=': return cur + rhs;
      case '-=': return cur - rhs;
      case '*=': return cur * rhs;
      case '/=':
        if (rhs === 0) throw new CustomCodeError(line, 'Division by zero.', 'Runtime Error');
        return lang === 'py' ? cur / rhs : Math.trunc(cur / rhs);
      case '%=':
        if (rhs === 0) throw new CustomCodeError(line, 'Modulo by zero.', 'Runtime Error');
        return cur % rhs;
      default: return rhs;
    }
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
          if (!primaryArr && !graphCtx && arrVal.length > 0) {
            primaryArr = arrVal;
            primaryArrName = stmt.name;
          }
          record('init', stmt.line, `Declare array ${stmt.name} = [${arrVal.join(', ')}].`);
        } else {
          const val = stmt.init ? evalExpr(stmt.init) : 0;
          setVar(stmt.name, val, true);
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
          record('init', stmt.line, `${stmt.name} = ${fmtShort(val)}.`);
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
        const { desc, swapIndices } = assignTarget(stmt.line, stmt.target, stmt.op, val);
        if (swapIndices) {
          record('swap', stmt.line, `Complete swap at indices ${swapIndices[0]} and ${swapIndices[1]} (${desc}).`, {
            swap: swapIndices,
          });
        } else {
          record('assign', stmt.line, `${desc}.`);
        }
        return;
      }

      case 'Swap': {
        const [t0, t1] = [stmt.left, stmt.right];
        const v0 = evalExpr(stmt.values[0]);
        const v1 = evalExpr(stmt.values[1]);
        resetStepTrackers();
        let idx0 = null;
        let idx1 = null;
        if (t0.type === 'IndexExpr') idx0 = evalExpr(t0.index);
        if (t1.type === 'IndexExpr') idx1 = evalExpr(t1.index);
        const r0 = assignTarget(stmt.line, t0, '=', v0);
        const r1 = assignTarget(stmt.line, t1, '=', v1);
        const isArrSwap =
          t0.type === 'IndexExpr' &&
          t1.type === 'IndexExpr' &&
          idx0 !== null &&
          idx1 !== null &&
          idx0 !== idx1;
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
          record('loop', stmt.line, `For-each ${stmt.variable} = ${fmtShort(arr[idx])} (index ${idx}).`);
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

      case 'ReturnStmt': {
        const val = stmt.value ? evalExpr(stmt.value) : undefined;
        record('return', stmt.line, val !== undefined ? `Return ${fmtShort(val)}.` : 'Return from function.');
        throw new ReturnSignal(val);
      }

      case 'BreakStmt':
        record('break', stmt.line, 'Break out of loop.');
        throw new BreakSignal();

      case 'ContinueStmt':
        record('continue', stmt.line, 'Continue to next loop iteration.');
        throw new ContinueSignal();

      case 'ExprStmt': {
        const val = evalExpr(stmt.expr);
        record('step', stmt.line, `Evaluated expression (${fmtShort(val)}).`);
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
          break;
        }
        throw sig;
      }
    }
  } else if (funcs.size > 0) {
    const entry = funcs.get('main') || [...funcs.values()][funcs.size - 1];
    const boundArgs = bindEntryArgs(entry, parsedInput, inputKind, graphCtx, lang);
    finalResult = invokeFunc(entry, boundArgs, entry.line);
  } else {
    throw new CustomCodeError(1, 'No executable statements or functions found.', 'Syntax Error');
  }

  const lastLine = recorder.steps.length > 0 ? recorder.steps[recorder.steps.length - 1].line : 1;
  resetStepTrackers();
  const doneNote =
    finalResult !== undefined
      ? `Finished execution. Returned ${fmtShort(finalResult)}.`
      : primaryArr
      ? `Finished execution. Final array: [${primaryArr.join(', ')}].`
      : 'Finished execution.';
  let finalDigits = null;
  if (inputKind === 'number' && finalResult !== undefined && typeof finalResult === 'number') {
    finalDigits = String(Math.trunc(Math.abs(finalResult))).split('').map(Number);
    primaryArr = finalDigits;
  }
  record('done', lastLine, doneNote, {
    finalDigits,
    sorted: primaryArr ? primaryArr.map((_, k) => k) : [],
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
    const lower = p.name.toLowerCase();
    const positional = lang === 'py' && idx === 0 && !SCALAR_PARAM_NAMES.has(lower);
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
