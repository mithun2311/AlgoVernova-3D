import { useEffect, useRef, useState } from 'react';
import { LANGS } from '../engine/lines.js';
import { ensureVisible } from '../engine/dom.js';
import Icon from './Icon.jsx';

const KW = new Set([
  'for', 'while', 'if', 'else', 'return', 'break', 'continue', 'int', 'void', 'boolean', 'static',
  'def', 'not', 'in', 'range', 'and', 'or', 'len', 'new', 'public', 'class', 'long', 'char', 'double', 'from', 'import', 'elif', 'True', 'False', 'None',
]);

function colorize(text) {
  return text.split(/([A-Za-z_]\w*|\d+)/).map((t, i, parts) => {
    if (KW.has(t)) return <span key={i} className="syntax-key">{t}</span>;
    if (/^\d+$/.test(t)) return <span key={i} className="text-amber-200">{t}</span>;
    if (/^[a-zA-Z_]/.test(t) && parts[i+1]?.startsWith("(")) return <span key={i} className="syntax-fn">{t}</span>;
    return t;
  });
}

export default function CodeView({ algo, lang, onLang, activeLine }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(algo.code[lang]);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      window.prompt('Copy source code', algo.code[lang]);
    }
  }
  const lines = algo.code[lang].split('\n');
  const boxRef = useRef(null);
  const lineRef = useRef(null);

  useEffect(() => {
    ensureVisible(boxRef.current, lineRef.current);
  }, [activeLine, lang, algo]);

  return (
    <div className="panel source">
      <div className="panel-heading">
        <h2><Icon name="code" size={19} />Code</h2>
        <div aria-label="Code language" role="group" className="languages">
          {LANGS.map(l => <button key={l.id} type="button" aria-pressed={l.id === lang}
            onClick={() => onLang(l.id)}>{l.label}</button>)}
        </div>
        <button className="icon-button" aria-label="Copy code" title="Copy code" onClick={copy}><Icon name={copied ? 'check' : 'copy'} /></button>
      </div>
      <div
        ref={boxRef}
        tabIndex={0}
        aria-label={'Source code in ' + lang + ', current line ' + (activeLine || 'none')}
        className="source-body"
      >
        {lines.map((text, i) => {
          const n = i + 1;
          const on = n === activeLine;
          return (
            <div
              key={n}
              ref={on ? lineRef : null}
              aria-current={on ? 'step' : undefined}
              className={'flex border-l-2 w-max min-w-full pr-3 ' + (on ? 'active-line' : 'border-transparent')}
            >
              <span aria-hidden="true" className="w-4 select-none text-center text-teal-300">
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
