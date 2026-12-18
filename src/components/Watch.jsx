import Icon from './Icon.jsx';
import { fmt } from '../engine/format.js';

export default function Watch({ vars, prev, stepLabel }) {
  const entries = Object.entries(vars || {});
  return (
    <div className="panel watch">
      <div className="panel-heading">
        <h2><Icon name="watch" size={19} />Live variables</h2>
        {stepLabel && <span className="step-label">{stepLabel}</span>}
      </div>
      {entries.length === 0 ? (
        <p className="rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2.5 text-xs text-slate-400">
          No local variables in scope at this step.
        </p>
      ) : (
        <dl className="watch-values">
          {entries.map(([k, v]) => {
            let badge = '';
            if (prev) {
              if (!(k in prev.vars)) badge = 'new';
              else if (fmt(prev.vars[k]) !== fmt(v)) badge = 'changed';
            }
            return (
              <div
                key={k}
                className={badge ? 'changed' : ''}
              >
                <div className="flex items-center justify-between gap-1">
                  <dt className="font-mono text-sm text-slate-300">{k}</dt>
                  {badge && (
                    <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      {badge}
                    </span>
                  )}
                </div>
                <dd className="font-mono text-sm">{fmt(v)}</dd>
              </div>
            );
          })}
        </dl>
      )}
    </div>
  );
}
