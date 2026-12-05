import { useEffect, useRef } from 'react';
import { LANGS } from '../engine/lines.js';
import { ensureVisible } from '../engine/dom.js';
import { humanize } from '../engine/format.js';

const KW = new Set([
  'for', 'while', 'if', 'else', 'return', 'break', 'continue', 'int', 'void', 'boolean', 'static',
  'def', 'not', 'in', 'range', 'and', 'or', 'len', 'new', 'public', 'class', 'long', 'char', 'double',
]);

function colorize(text) {
  return text.split(/([A-Za-z_]+|\d+)/).map((t, i) => {
    if (KW.has(t)) return <span key={i} className="text-sky-300">{t}</span>;
    if (/^\d+$/.test(t)) return <span key={i} className="text-amber-200">{t}</span>;
    return t;
  });
}

export default function CodeView({ algo, lang, onLang, activeLine, markName }) {
  const lines = algo.code[lang].split('\n');
  const boxRef = useRef(null);
  const lineRef = useRef(null);

  useEffect(() => {
    ensureVisible(boxRef.current, lineRef.current);
  }, [activeLine, lang, algo]);

  return (
    <div className="rounded-xl border border-slate-700 bg-slate-900 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div role="tablist" aria-label="Code language" className="flex gap-1">
          {LANGS.map((l) => (
            <button
              key={l.id}
              role="tab"
              type="button"
              aria-selected={l.id === lang}
              onClick={() => onLang(l.id)}
              className={
                'rounded-md px-3 py-1.5 text-sm font-medium ' +
                (l.id === lang ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700')
              }
            >
              {l.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-300">
          {activeLine ? 'Line ' + activeLine + ': ' + humanize(markName) : 'No line for this step'}
        </p>
      </div>
      <div
        ref={boxRef}
        tabIndex={0}
        aria-label={'Source code in ' + lang + ', current line ' + (activeLine || 'none')}
        className="relative max-h-80 overflow-auto rounded-lg bg-slate-950 py-2 font-mono text-sm"
      >
        {lines.map((text, i) => {
          const n = i + 1;
          const on = n === activeLine;
          return (
            <div
              key={n}
              ref={on ? lineRef : null}
              aria-current={on ? 'step' : undefined}
              className={'flex border-l-4 pr-3 ' + (on ? 'border-amber-400 bg-amber-400/20' : 'border-transparent')}
            >
              <span aria-hidden="true" className="w-4 select-none text-center text-amber-300">
                {on ? '>' : ''}
              </span>
              <span className="w-8 select-none pr-2 text-right text-slate-400">{n}</span>
              <span className="whitespace-pre text-slate-100">{colorize(text)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
