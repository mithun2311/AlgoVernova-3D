import { fmt } from '../engine/format.js';

export default function Watch({ vars, prev, stepLabel }) {
  const entries = Object.entries(vars || {});
  return (
    <div className="rounded-2xl border border-slate-700/90 bg-slate-900/90 p-3.5 shadow-lg">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-100">Live Variable Watch</h2>
        {stepLabel && (
          <span className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-0.5 text-xs font-medium text-sky-300">
            {stepLabel}
          </span>
        )}
      </div>
      {entries.length === 0 ? (
        <p className="rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2.5 text-xs text-slate-400">
          No local variables in scope at this step.
        </p>
      ) : (
        <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {entries.map(([k, v]) => {
            let badge = '';
            if (prev) {
              if (!(k in prev.vars)) badge = 'new';
              else if (fmt(prev.vars[k]) !== fmt(v)) badge = 'changed';
            }
            return (
              <div
                key={k}
                className={
                  'rounded-xl border px-3 py-2 transition ' +
                  (badge ? 'border-amber-400/70 bg-amber-400/10' : 'border-slate-800 bg-slate-950/90')
                }
              >
                <div className="flex items-center justify-between gap-1">
                  <dt className="truncate font-mono text-xs text-slate-400">{k}</dt>
                  {badge && (
                    <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      {badge}
                    </span>
                  )}
                </div>
                <dd className="mt-0.5 truncate font-mono text-base font-bold text-white">{fmt(v)}</dd>
              </div>
            );
          })}
        </dl>
      )}
    </div>
  );
}
