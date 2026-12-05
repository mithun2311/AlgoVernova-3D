import { getInputKind } from '../engine/input.js';

const chip =
  'rounded-full border border-slate-600 bg-slate-800 px-3 py-1 text-xs font-medium text-slate-100 hover:bg-slate-700';

export default function InputBar({ kind, value, onChange, onApply, error, presets }) {
  const k = getInputKind(kind);
  const list = presets && presets.length ? presets : k.presets || [];
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onApply(value);
      }}
      className="rounded-xl border border-slate-700 bg-slate-900 p-3"
    >
      <label htmlFor="algo-input" className="mb-1 block text-sm font-semibold text-slate-100">
        Input: {k.label}
      </label>
      <div className="flex gap-2">
        <input
          id="algo-input"
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={k.placeholder}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={'input-help' + (error ? ' input-error' : '')}
          className="min-w-0 flex-1 rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 font-mono text-sm text-white placeholder:text-slate-500"
        />
        <button type="submit" className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-sky-400">
          Run
        </button>
      </div>
      <p id="input-help" className="mt-1 text-xs text-slate-300">{k.help}</p>
      {error && (
        <p id="input-error" role="alert" className="mt-2 rounded-lg border border-rose-400 bg-rose-950 px-3 py-2 text-sm text-rose-100">
          {error}
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-300">Presets:</span>
        {list.map((p) => (
          <button key={p.label} type="button" className={chip} onClick={() => onApply(p.value)}>
            {p.label}
          </button>
        ))}
        {k.random && (
          <button type="button" className={chip} onClick={() => onApply(k.random())}>
            Random
          </button>
        )}
      </div>
    </form>
  );
}
