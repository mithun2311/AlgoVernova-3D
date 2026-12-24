import { useEffect, useMemo, useRef } from 'react';
import { fmt, humanize } from '../engine/format.js';
import { lineFor } from '../engine/lines.js';
import { ensureVisible } from '../engine/dom.js';
import { formatCalculation } from './NumberTrace.jsx';

export default function TraceTable({ steps, cur, onJump, algo, lang, reveal, onReveal }) {
  const cols = useMemo(() => {
    const seen = [];
    steps.forEach((s) => Object.keys(s.vars).forEach((k) => { if (!seen.includes(k)) seen.push(k); }));
    return seen;
  }, [steps]);
  const hasArr = steps.some((s) => s.arr);
  const hasArithmetic = steps.some((s) => s.arithmetic?.length);
  const boxRef = useRef(null);
  const rowRef = useRef(null);

  useEffect(() => {
    ensureVisible(boxRef.current, rowRef.current, 40);
  }, [cur, reveal]);

  const rows = reveal ? steps.slice(0, cur + 1) : steps;

  return (
    <div className="rounded-xl border border-slate-700 bg-slate-900 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-100">Dry run trace table</h2>
        <label className="flex items-center gap-2 text-sm text-slate-200">
          <input type="checkbox" checked={reveal} onChange={(e) => onReveal(e.target.checked)} className="h-4 w-4 accent-sky-400" />
          Reveal rows as I step (predict first)
        </label>
      </div>
      <p className="mb-2 text-xs text-slate-300">Select a row to jump to that step.</p>
      <div ref={boxRef} tabIndex={0} aria-label="Trace table, scrollable" className="relative max-h-72 overflow-auto rounded-lg border border-slate-800">
        <table className="w-full border-collapse text-left font-mono text-xs">
          <thead className="sticky top-0 z-10 bg-slate-800 text-slate-100">
            <tr>
              <th scope="col" className="px-2 py-2">#</th>
              <th scope="col" className="px-2 py-2">Line</th>
              <th scope="col" className="px-2 py-2">Step</th>
              {hasArithmetic && <th scope="col" className="px-2 py-2">Calculation</th>}
              {cols.map((c) => (
                <th key={c} scope="col" className="px-2 py-2">{c}</th>
              ))}
              {hasArr && <th scope="col" className="px-2 py-2">Array</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((s, i) => {
              const on = i === cur;
              const prev = i > 0 ? steps[i - 1] : null;
              const future = i > cur;
              return (
                <tr
                  key={i}
                  ref={on ? rowRef : null}
                  tabIndex={0}
                  aria-current={on ? 'step' : undefined}
                  onClick={() => onJump(i)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onJump(i);
                    }
                  }}
                  className={
                    'cursor-pointer border-t border-slate-800 hover:bg-slate-800 ' +
                    (on ? 'bg-sky-900/70 outline outline-2 -outline-offset-2 outline-sky-400' : '') +
                    (future ? ' opacity-50' : '')
                  }
                >
                  <td className="px-2 py-1.5 text-slate-300">{on ? '> ' : ''}{i + 1}</td>
                  <td className="px-2 py-1.5">{lineFor(algo, s, lang) || '-'}</td>
                  <td className="whitespace-nowrap px-2 py-1.5 font-sans text-slate-100">{humanize(s.mark)}</td>
                  {hasArithmetic && <td className="whitespace-nowrap px-2 py-1.5 text-sky-200">{(s.arithmetic || []).map(formatCalculation).join(' → ')}</td>}
                  {cols.map((c) => {
                    const changed = prev ? fmt(prev.vars[c]) !== fmt(s.vars[c]) : s.vars[c] !== undefined;
                    return (
                      <td key={c} className={'px-2 py-1.5 ' + (changed ? 'font-bold text-amber-300' : 'text-slate-200')}>
                        {fmt(s.vars[c])}
                      </td>
                    );
                  })}
                  {hasArr && <td className="whitespace-nowrap px-2 py-1.5 text-slate-200">{fmt(s.arr)}</td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
