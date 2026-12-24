// Transform recorded data into a view model; never infer a calculation from a label.
const SYMBOLS = { '*': '×', '/': '÷', '//': '÷', '-': '−' };
const digitString = value => String(value).replaceAll('-', '−');
export function expressionLabel(operation) {
  return operation ? `${operation.left} ${SYMBOLS[operation.operator] || operation.operator} ${operation.right} = ${operation.result}` : '';
}

export function numberVisual(step, prev) {
  const arithmetic = (step.arithmetic || []).filter(op =>
    [op.left, op.right, op.result].every(Number.isFinite));
  const op = arithmetic.at(-1);
  const vars = Object.entries(step.vars || {}).filter(([, v]) => Number.isFinite(v));
  const changed = vars.filter(([name, v]) => !Object.is(prev?.vars?.[name], v));
  const final = step.mark === 'done';
  // On the final step prefer a real returned value or a named result register, not an inferred result.
  const named = vars.find(([name]) => /^(rev|reversed|reversed_number|result)$/i.test(name)) || vars.find(([name]) => /^(sum|total|fact|product)$/i.test(name));
  const register = final ? named || changed.at(-1) || vars.at(-1) :
    changed.at(-1) || vars.find(([name]) => name === 'n') || vars[0];
  let caption = 'Original input', labels = [], colors = {}, active = [];
  const append = (value, color) => {
    for (const char of digitString(value)) {
      colors[labels.length] = color;
      labels.push(char);
    }
  };
  if (op) {
    caption = op.operator === '%' && op.right === 10 ? 'Extract the last digit' :
      op.integerDivision ? 'Integer division' : 'Current calculation';
    append(op.left, 'idle');
    if (op.operator === '%' && op.right === 10) {
      colors[labels.length - 1] = 'active';
      active.push(labels.length - 1);
    }
    append(SYMBOLS[op.operator] || op.operator, 'other');
    append(op.right, 'second');
    append('=', 'other');
    const resultStart = labels.length;
    append(op.result, 'sorted');
    if (!active.length) active = Array.from({length: labels.length - resultStart}, (_, i) => resultStart + i).slice(0, 2);
    if (labels.length > 18) {
      // The exact equation remains visible in the calculation detail below the canvas.
      labels = []; colors = {}; active = [];
      append(op.result, 'sorted');
      caption = 'Calculation result';
    }
  } else {
    const value = final && Number.isFinite(step.number?.result) ? step.number.result :
      register && step.mark !== 'init' ? register[1] : step.number?.input;
    caption = final && Number.isFinite(step.number?.result) ? 'Returned value' :
      register && step.mark !== 'init' ? register[0] : 'Original input';
    append(value ?? 0, final ? 'sorted' : 'idle');
    if (step.mark === 'loop' && labels.length && Number.isSafeInteger(value)) {
      colors[labels.length - 1] = 'active';
      active = [labels.length - 1];
    }
  }
  return { caption, expression: expressionLabel(op), stage: {
    arr: labels.map(c => /^\d$/.test(c) ? Number(c) : 0),
    labels: Object.fromEntries(labels.map((c, i) => [i, c])),
    colors, active, swap: [], sorted: [], tiles: true,
  }};
}

export function arrayVisual(step, prev) {
  const meta = step.arrayTrace;
  const vars = Object.entries(step.vars || {}).filter(([, v]) => typeof v === 'number' || typeof v === 'boolean');
  const changes = meta?.changes || vars.filter(([name, value]) => prev && !Object.is(prev.vars?.[name], value))
    .map(([name, value]) => ({ name, before: prev.vars?.[name], value }));
  const indices = (meta?.reads || step.active || []).filter(i => Number.isInteger(i) && i >= 0 && i < step.arr.length);
  return {
    name: meta?.name || (step.scalarStage ? 'Scalar state' : 'Array'),
    indices, iteration: meta?.iteration,
    writes: !step.scalarStage && prev?.arr?.length === step.arr.length ? step.arr.flatMap((value, index) =>
      Object.is(value, prev.arr[index]) ? [] : [{ index, before: prev.arr[index], value }]) : [],
    changes: changes.filter(change => change.before !== undefined).slice(0, 5),
    equations: (step.arithmetic || []).filter(op => [op.left, op.right, op.result].every(Number.isFinite)).map(expressionLabel),
    final: step.mark === 'done',
    state: vars,
    returned: meta?.returned,
  };
}
