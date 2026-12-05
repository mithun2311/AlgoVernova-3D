// Recursion call-stack view. Shown automatically for any step that carries a `stack`
// array of frame labels (top of the stack is the LAST item), e.g. "mergeSort(0, 7)".
function CallStack({ step, steps, cur }) {
  const frames = step.stack || [];
  let deepest = 0;
  for (let i = 0; i <= cur && i < steps.length; i++) {
    const s = steps[i].stack;
    if (s && s.length > deepest) deepest = s.length;
  }
  const top = [...frames].reverse();

  return (
    <div className="rounded-xl border border-slate-700 bg-slate-900 p-3">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-100">Recursion call stack</h2>
        <p className="text-xs text-slate-300">
          Depth <strong className="text-white">{frames.length}</strong>, deepest so far{' '}
          <strong className="text-white">{deepest}</strong>
        </p>
      </div>
      {frames.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-600 px-3 py-4 text-center text-sm text-slate-300">
          The stack is empty: every call has returned.
        </p>
      ) : (
        <ul aria-label="Call stack, newest call first" className="flex max-h-64 flex-col gap-1 overflow-auto" tabIndex={0}>
          {top.map((f, i) => {
            const depth = frames.length - i;
            const isTop = i === 0;
            return (
              <li
                key={depth}
                className={
                  'flex items-center gap-3 rounded-lg border px-3 py-1.5 font-mono text-sm ' +
                  (isTop ? 'border-amber-400 bg-amber-400/15 text-white' : 'border-slate-700 bg-slate-950 text-slate-200')
                }
                style={{ marginLeft: Math.min(depth - 1, 12) * 6 }}
              >
                <span className="w-6 text-right text-xs text-slate-400">{depth}</span>
                <span className="flex-1">{f}</span>
                {isTop && <span className="rounded bg-amber-400 px-2 py-0.5 text-xs font-bold text-slate-950">running</span>}
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-2 text-xs text-slate-300">The newest call is at the top. A call is removed when it returns.</p>
    </div>
  );
}

export default {
  id: 'callstack',
  title: 'Recursion call stack',
  match: (step) => Array.isArray(step.stack),
  Component: CallStack,
};
