// An empty slot holds space for a departing digit without drawing a second tile.
const digits = (value) => [...String(value)];

export function digitStage(step) {
  const operation = step.arithmetic.at(-1);
  const { left, right, operator, result, integerDivision } = operation ?? {};
  const value = [result, step.number.result, step.vars.n].find(Number.isFinite) ?? step.number.input;
  let slots = digits(value);
  let moves = {};
  let active = operation ? slots.map((_, i) => i) : [];
  let caption = '';
  let revealAfter = [];
  let colors;

  if (right === 10 && left >= 0 && Number.isSafeInteger(left) &&
      (operator === '%' || (integerDivision && result === Math.trunc(left / 10)))) {
    const source = digits(left);
    const from = source.length - 1;
    const to = from + 2;
    const lastDigit = source.pop();
    const extract = operator === '%';
    slots = [...source];
    if (source.length === 0 && !extract) {
      slots[0] = '0';
      revealAfter = [0];
    }
    if (!revealAfter.length) slots[from] = null;
    slots[from + 1] = null;
    slots[to] = lastDigit;
    moves = { [to]: from };
    active = [to];
    if (!extract) colors = Object.fromEntries([...source.map((_, i) => [i, 'sorted']), [to, 'other']]);
    caption = extract ? 'Move the ones digit out to get the remainder.' : 'Move the ones digit aside. The digits left behind form the quotient.';
  } else if (operator === '+' && left >= 0 && Number.isSafeInteger(left) && left % 10 === 0 &&
             Number.isInteger(right) && right >= 0 && right <= 9 && Number.isSafeInteger(result) &&
             step.arithmetic.some(op => op.operator === '*' && op.right === 10 && op.result === left)) {
    const to = slots.length - 1;
    const from = to + 2;
    slots[from - 1] = null;
    slots[from] = null;
    moves = { [to]: from };
    active = [to];
    caption = 'Slide the extracted digit into the ones place of the reversed number.';
  }
  return {
    arr: Array.from(slots, slot => slot == null ? null : /\d/.test(slot) ? Number(slot) : 0),
    labels: Object.fromEntries(Object.entries(slots).filter(([, slot]) => slot != null)),
    active,
    moves,
    revealAfter,
    colors,
    caption,
    tiles: true,
  };
}
