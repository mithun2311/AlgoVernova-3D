function digitSlots(value) {
  return [...String(value)].map((label) => ({ label, value: /\d/.test(label) ? Number(label) : 0 }));
}

// Only slide source digits when the operation really takes the last digit
// or truncates it. Other calculations show the evaluated result directly.
export function digitStage(step) {
  const operation = step.arithmetic.at(-1);
  const { left, right, operator, result, integerDivision } = operation ?? {};
  const value = [result, step.number.result, step.vars.n].find(Number.isFinite) ?? step.number.input;
  let slots = digitSlots(value);
  let moves = {};
  let active = operation ? slots.map((_, i) => i) : [];
  if (right === 10 && Number.isSafeInteger(left)) {
    const source = digitSlots(left);
    const outputOffset = source.length + 1;
    const extract = operator === '%' && result === left % 10;
    const truncate = integerDivision && result === Math.trunc(left / 10);
    if (extract || truncate) {
      slots = [...source, null, ...slots];
      active = slots.slice(outputOffset).map((_, i) => outputOffset + i);
      moves = Object.fromEntries(active.flatMap((index, i) => {
        const from = extract ? source.length - active.length + i : i;
        return source[from]?.label === slots[index].label ? [[index, from]] : [];
      }));
    }
  }
  return {
    arr: slots.map(slot => slot?.value ?? null),
    labels: Object.fromEntries(slots.flatMap((slot, i) => slot ? [[i, slot.label]] : [])),
    active,
    moves,
    tiles: true,
  };
}
