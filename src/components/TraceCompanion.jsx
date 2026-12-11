const ACTION = {
  call: 'Entering a function',
  compare: 'Checking a condition',
  loop: 'Checking the loop',
  swap: 'Swapping values',
  return: 'Returning a value',
  done: 'Trace complete',
};

export default function TraceCompanion({ skin, step, stepKey }) {
  if (skin.clean) return null;
  return (
    <div className="trace-companion">
      <div className="trace-companion-portrait" key={stepKey}>
        <img src={import.meta.env.BASE_URL + `actors/${skin.id}-companion.webp`} alt="" width="840" height="560" />
      </div>
      <div className="trace-companion-caption">
        <span className="trace-label">{skin.name}</span>
        <strong>{step.arithmetic.length ? 'Working through the calculation' : ACTION[step.mark] || 'Following the current line'}</strong>
      </div>
    </div>
  );
}
