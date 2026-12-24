import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { LANGS } from '../engine/lines.js';
import { getInputKind } from '../engine/input.js';
import { humanize } from '../engine/format.js';
import { stepInterval } from '../engine/playback.js';
import { syncUrl, readShareParams } from '../engine/share.js';
import { playStepSound } from '../engine/sound.js';
import { panels } from '../panels/index.js';
import { DOCUMENTED_SUBSET } from '../custom/ast.js';
import { CUSTOM_TEMPLATES, CUSTOM_INPUT_KINDS } from '../custom/presets.js';
import Stage from './Stage.jsx';
import Watch from './Watch.jsx';
import TraceTable from './TraceTable.jsx';
import Controls from './Controls.jsx';
import ComplexityPanel from './ComplexityPanel.jsx';
import ProgramAtmosphere from './ProgramAtmosphere.jsx';
import { analyzeCustom } from '../custom/complexity.js';

const CHIP =
  'rounded-full border border-slate-600 bg-slate-800 px-3 py-1 text-xs font-medium text-slate-100 hover:bg-slate-700';

function readCustomParams() {
  const params = readShareParams();
  const p = params.get('mode') === 'custom' ? params : new URLSearchParams();
  const lang = LANGS.some((l) => l.id === p.get('lang')) ? p.get('lang') : 'py';
  const inputKind = CUSTOM_INPUT_KINDS.some((k) => k.id === p.get('inputKind')) ? p.get('inputKind') : 'none';
  const code = p.get('code') ?? '';
  return {
    lang,
    inputKind,
    input: p.get('input') ?? getInputKind(inputKind).placeholder ?? '',
    code,
    step: Math.max(0, parseInt(p.get('step'), 10) || 0),
  };
}

export default function CustomLab({ active, skin, speed, onSpeed, soundOn = true }) {
  const [init] = useState(readCustomParams);
  const [lang, setLang] = useState(init.lang);
  const [codeDraft, setCodeDraft] = useState(init.code);
  const [inputKind, setInputKind] = useState(init.inputKind);
  const [inputDraft, setInputDraft] = useState(init.input);

  const [applied, setApplied] = useState(() => ({
    code: init.code,
    lang: init.lang,
    inputKind: init.inputKind,
    input: init.input,
  }));

  const [runState, setRunState] = useState({steps:[], ast:null, error:null});
  const [busy, setBusy] = useState(false);
  const workerRef = useRef(null);
  const timerRef = useRef(null);
  const [idx, setIdx] = useState(init.step);
  const [playing, setPlaying] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [showDocs, setShowDocs] = useState(false);
  const templateId = CUSTOM_TEMPLATES.find((t) => t.code[lang] === codeDraft)?.id ?? (codeDraft ? 'custom' : '');

  const textareaRef = useRef(null);
  const gutterRef = useRef(null);

  const steps = runState.steps;
  const error = runState.error;
  const last = Math.max(0, steps.length - 1);
  const cur = Math.min(idx, last);
  const step = steps[cur] || null;
  const output = steps.slice(0, cur + 1).map(s => s.output || '').join('');
  const prev = cur > 0 ? steps[cur - 1] : null;
  const activeLine = error && error.line ? error.line : step ? step.line : null;
  const prevStepIdxRef = useRef(cur);
  useEffect(() => {
    if (soundOn && step && prevStepIdxRef.current !== cur) {
      playStepSound(step, cur === last);
    }
    prevStepIdxRef.current = cur;
  }, [cur, last, soundOn, step]);

  const runNow = useCallback((nextCode, nextLang, nextKind, nextInput) => {
    workerRef.current?.terminate();
    clearTimeout(timerRef.current);
    workerRef.current = null;
    setApplied({ code: nextCode, lang: nextLang, inputKind: nextKind, input: nextInput });
    setRunState({steps:[],ast:null,error:null});
    setIdx(0); setPlaying(false);
    if (!nextCode.trim()) { setBusy(false); return; }
    setBusy(true);
    let worker;
    try { worker = new Worker(new URL('../custom/trace.worker.js', import.meta.url), {type:'module'}); }
    catch { setBusy(false);setRunState({steps:[],ast:null,error:{kind:'Browser Error',message:'Unable to start the tracing worker. Try a supported browser.'}});return; }
    workerRef.current = worker;
    const complete = result => {
      if(workerRef.current!==worker) return;
      clearTimeout(timerRef.current);worker.terminate();workerRef.current=null;
      setRunState(result);setBusy(false);
    };
    worker.onmessage = ({data}) => complete(data);
    worker.onerror = () => complete({steps:[],ast:null,error:{kind:'Worker Error',message:'Execution could not be completed. Check your code or try a smaller input.'}});
    timerRef.current = setTimeout(()=>complete({steps:[],ast:null,error:{kind:'Time Limit',message:'Execution exceeded 8 seconds. Try a smaller input or check your loops.'}}),8000);
    worker.postMessage({code:nextCode,lang:nextLang,inputKind:nextKind,inputText:nextInput});
  }, []);
  useEffect(() => {
    if(init.code) { runNow(init.code,init.lang,init.inputKind,init.input); setIdx(init.step); }
    return ()=>{workerRef.current?.terminate();workerRef.current=null;clearTimeout(timerRef.current);};
  },[init,runNow]);

  const handleLangChange = (newLang) => {
    setLang(newLang);
    if (!codeDraft.trim()) runNow('', newLang, inputKind, inputDraft);
    const tpl = CUSTOM_TEMPLATES.find((t) => t.id === templateId);
    if (tpl && Object.values(tpl.code).includes(codeDraft)) {
      const nextCode = tpl.code[newLang];
      setCodeDraft(nextCode);
      runNow(nextCode, newLang, inputKind, inputDraft);
    }
  };

  const handleTemplateChange = (id) => {
    if (id === '') {
      setCodeDraft('');
      runNow('', lang, inputKind, inputDraft);
      textareaRef.current?.focus();
      return;
    }
    const tpl = CUSTOM_TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    const nextCode = tpl.code[lang];
    setCodeDraft(nextCode);
    setInputKind(tpl.inputKind);
    setInputDraft(tpl.defaultInput);
    runNow(nextCode, lang, tpl.inputKind, tpl.defaultInput);
  };

  const handleInputKindChange = (newKind) => {
    if (newKind === inputKind) return;
    // Switch incompatible stock examples together with their input. Preserve typed code.
    const starter = CUSTOM_TEMPLATES.find(t => t.inputKind === newKind);
    if (templateId && templateId !== 'custom' && starter) {
      handleTemplateChange(starter.id);
      return;
    }
    setInputKind(newKind);
    const k = getInputKind(newKind);
    const defVal = k.presets && k.presets[0] ? k.presets[0].value : k.placeholder;
    setInputDraft(defVal);
    runNow(codeDraft, lang, newKind, defVal);
  };

  const togglePlay = useCallback(() => {
    if (!steps.length) return;
    if (!playing && cur >= last) setIdx(0);
    setPlaying((p) => !p);
  }, [playing, cur, last, steps.length]);

  useEffect(() => {
    if (!active || !playing || !steps.length) return undefined;
    const t = setInterval(() => setIdx((i) => Math.min(i + 1, last)), stepInterval(speed));
    return () => clearInterval(t);
  }, [active, playing, speed, last, steps.length]);

  useEffect(() => {
    if (playing && (!active || cur >= last)) setPlaying(false);
  }, [active, playing, cur, last]);

  useEffect(() => {
    if (!active) return;
    syncUrl({
      mode: 'custom',
      lang: applied.lang,
      inputKind: applied.inputKind,
      input: applied.input,
      code: applied.code,
      skin: skin.id,
      rate: speed,
      step: cur || undefined,
    });
  }, [active, applied, skin.id, speed, cur]);

  const handleEditorKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      runNow(codeDraft, lang, inputKind, inputDraft);
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.target;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const updated = codeDraft.slice(0, start) + '    ' + codeDraft.slice(end);
      setCodeDraft(updated);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 4;
      });
    }
  };

  const syncScroll = () => {
    if (gutterRef.current && textareaRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const lines = codeDraft.split('\n');
  const tracingDraft = applied.code === codeDraft && applied.lang === lang;
  useEffect(() => {
    const editor = textareaRef.current;
    if (!editor || !activeLine || !tracingDraft) return;
    const lineHeight = parseFloat(getComputedStyle(editor).lineHeight);
    const top = (activeLine - 1) * lineHeight + 8;
    if (top < editor.scrollTop || top + lineHeight > editor.scrollTop + editor.clientHeight) {
      editor.scrollTop = Math.max(0, top - editor.clientHeight / 2);
      if (gutterRef.current) gutterRef.current.scrollTop = editor.scrollTop;
    }
  }, [active, activeLine, tracingDraft]);
  const kindObj = getInputKind(inputKind);
  const dummyAlgo = { marks: {} };
  const analysis = useMemo(()=>analyzeCustom({...applied, ast:runState.ast,error:runState.error}),[applied,runState.ast,runState.error]);
  const appliedTemplate = CUSTOM_TEMPLATES.find(t=>t.code[applied.lang]===applied.code);
  const customName = appliedTemplate?.label || (applied.code.trim() ? applied.code.slice(0,240) : 'Custom Code');

  if (!active) return null;

  return (
    <main id="lab" tabIndex={-1} className="mt-4 grid grid-cols-1 items-start gap-4 outline-none lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
      <ProgramAtmosphere name={customName} kind={applied.inputKind === 'none' ? (steps.at(-1)?.graph ? 'graph' : steps.at(-1)?.matrix?.stage ? 'matrix' : steps.at(-1)?.arrayTrace ? 'array' : 'none') : applied.inputKind} className="page-atmosphere"/>
      <div className="custom-title lg:col-span-2"><div><h2>Custom code studio</h2><p>Write, execute and inspect your program in C, Java or Python.</p></div><span>{busy ? 'Tracing…' : steps.length ? 'Trace ready' : 'Ready to code'}</span></div>
      {/* Left column: Code Editor + Test Input */}
      <section aria-label="Custom code editor" className="space-y-3">
        <div className="rounded-xl border border-slate-700 bg-slate-900 p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div role="tablist" aria-label="Custom code language" className="flex gap-1">
              {LANGS.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  role="tab"
                  aria-selected={l.id === lang}
                  onClick={() => handleLangChange(l.id)}
                  className={
                    'rounded-md px-3 py-1.5 text-sm font-medium ' +
                    (l.id === lang ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700')
                  }
                >
                  {l.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="custom-tpl" className="sr-only">Starter template</label>
              <select
                id="custom-tpl"
                value={templateId}
                onChange={(e) => handleTemplateChange(e.target.value)}
                className="rounded-lg border border-slate-600 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
              >
                <option value="">Blank editor</option>
                {templateId === 'custom' && <option value="custom" disabled>Your code</option>}
                {CUSTOM_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowDocs((v) => !v)}
                aria-expanded={showDocs}
                className="rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700"
              >
                {showDocs ? 'Hide Rules' : 'Language Support'}
              </button>
            </div>
          </div>

          {showDocs && (
            <div className="mb-3 rounded-lg border border-slate-700 bg-slate-950 p-3 text-xs text-slate-200">
              <p className="mb-2 font-semibold text-white">Documented Language Subset (C / Java / Python &rarr; Shared AST)</p>
              <dl className="space-y-2">
                {DOCUMENTED_SUBSET.map((item) => (
                  <div key={item.title}>
                    <dt className="font-semibold text-sky-300">{item.title}</dt>
                    <dd className="text-slate-200"><strong>Supported:</strong> {item.supported}</dd>
                    <dd className="text-rose-300"><strong>Rejected with line number:</strong> {item.rejected}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {/* Synchronized gutter + textarea editor */}
          <div className="relative flex h-80 overflow-hidden rounded-lg border border-slate-700 bg-slate-950 font-mono text-sm">
            <div
              ref={gutterRef}
              aria-hidden="true"
              className="w-12 select-none overflow-hidden border-r border-slate-800 bg-slate-900/70 py-2 text-right"
            >
              {lines.map((_, i) => {
                const n = i + 1;
                const isErr = tracingDraft && error && error.line === n;
                const isCur = tracingDraft && !error && step && step.line === n;
                return (
                  <div
                    key={n}
                    className={
                      'px-2 leading-6 ' +
                      (isErr
                        ? 'bg-red-500/40 font-bold text-red-100'
                        : isCur
                        ? 'bg-amber-400/25 font-bold text-amber-300'
                        : 'text-slate-500')
                    }
                  >
                    {isErr ? '!' : isCur ? '>' : ''} {n}
                  </div>
                );
              })}
            </div>
            <textarea
              ref={textareaRef}
              aria-label="Custom source code editor"
              aria-invalid={!!(tracingDraft && error)}
              value={codeDraft}
              maxLength={24000}
              placeholder="Write or paste your code here"
              onChange={(e) => setCodeDraft(e.target.value)}
              onKeyDown={handleEditorKeyDown}
              onScroll={syncScroll}
              spellCheck={false}
              wrap="off"
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              className="min-w-0 flex-1 resize-none bg-transparent p-2 font-mono text-sm leading-6 text-slate-100 outline-none"
            />
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-300">
              Tip: Press <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-100">Ctrl+Enter</kbd> to trace.
              {!tracingDraft && <span className="ml-2 text-amber-300">Run to trace your edits.</span>}
              {tracingDraft && activeLine && !error && (
                <span className="ml-2 text-amber-300">
                  Highlighting line <strong>{activeLine}</strong> ({humanize(step.mark)})
                </span>
              )}
            </p>
            <button
              type="button"
              disabled={!codeDraft.trim() || busy}
              onClick={() => runNow(codeDraft, lang, inputKind, inputDraft)}
              className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-sky-400"
            >
              {busy ? 'Tracing…' : 'Run & Trace Code'}
            </button>
          </div>
        </div>

        {/* Test Input Configuration */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runNow(codeDraft, lang, inputKind, inputDraft);
          }}
          className="rounded-xl border border-slate-700 bg-slate-900 p-3"
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor={inputKind === 'none' ? undefined : 'custom-input'} className="text-sm font-semibold text-slate-100">
              Test Input: {kindObj.label}
            </label>
            <div role="radiogroup" aria-label="Test input type" className="flex flex-wrap gap-1">
              {CUSTOM_INPUT_KINDS.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  role="radio"
                  aria-checked={k.id === inputKind}
                  onClick={() => handleInputKindChange(k.id)}
                  className={
                    'rounded-md px-2.5 py-1 text-xs font-medium ' +
                    (k.id === inputKind ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700')
                  }
                >
                  {k.label}
                </button>
              ))}
            </div>
          </div>

          {inputKind !== 'none' && <>
          <div className="flex gap-2">
            <input
              id="custom-input"
              type="text"
              value={inputDraft}
              onChange={(e) => setInputDraft(e.target.value)}
              placeholder={kindObj.placeholder}
              autoComplete="off"
              spellCheck={false}
              className="min-w-0 flex-1 rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 font-mono text-sm text-white placeholder:text-slate-500"
            />
            <button
              type="submit"
              className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-100 hover:bg-slate-700"
            >
              Apply
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-300">{kindObj.help}</p>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-300">Presets:</span>
            {(kindObj.presets || []).map((p) => (
              <button
                key={p.label}
                type="button"
                className={CHIP}
                onClick={() => {
                  setInputDraft(p.value);
                  runNow(codeDraft, lang, inputKind, p.value);
                }}
              >
                {p.label}
              </button>
            ))}
            {kindObj.random && (
              <button
                type="button"
                className={CHIP}
                onClick={() => {
                  const rnd = kindObj.random();
                  setInputDraft(rnd);
                  runNow(codeDraft, lang, inputKind, rnd);
                }}
              >
                Random
              </button>
            )}
          </div>
          </>}
        </form>

        {error && (
          <div
            role="alert"
            className="rounded-xl border-2 border-red-400 bg-red-950/90 p-4 text-sm text-red-100"
          >
            <div className="mb-1 flex items-center gap-2">
              <span className="rounded bg-rose-500 px-2 py-0.5 text-xs font-bold text-slate-950">
                {error.kind}
              </span>
              {error.line && (
                <span className="font-mono text-xs font-semibold text-rose-200">
                  Line {error.line}
                </span>
              )}
            </div>
            <p className="leading-relaxed">{error.message}</p>
          </div>
        )}
      </section>

      {/* Right column: Stage + Controls + Live Watch */}
      <section aria-label="Custom execution visualization" className="space-y-3">
        {step ? (
          <>
            <Stage
              step={step}
              prev={prev}
              skin={skin}
              stepKey={'custom:' + JSON.stringify([applied.lang, applied.code, applied.input, applied.inputKind]) + ':' + cur}
              title={customName}
              kind={applied.inputKind}
              isLast={cur === last}
              isSleeping={!playing && cur === 0}
              stepDuration={playing ? (stepInterval(speed)) / 1000 : undefined}
              custom
            />
            <Controls
              cur={cur}
              last={last}
              playing={playing}
              speed={speed}
              onPlay={togglePlay}
              onBack={() => {
                setPlaying(false);
                setIdx(Math.max(cur - 1, 0));
              }}
              onNext={() => {
                setPlaying(false);
                setIdx(Math.min(cur + 1, last));
              }}
              onReset={() => {
                setPlaying(false);
                setIdx(0);
              }}
              onScrub={(v) => {
                setPlaying(false);
                setIdx(v);
              }}
              onSpeed={onSpeed}
            />
            <Watch vars={step.vars} prev={prev} />
            {output && <section className="panel">
              <div className="panel-heading"><h2>Program output</h2></div>
              <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words p-4 text-sm">{output}</pre>
            </section>}
          </>
        ) : (
          <div className="rounded-xl border border-slate-700 bg-slate-900 p-6 text-center text-sm text-slate-300">
            {busy ? 'Executing your program in an isolated worker…' : error ? 'Fix the reported error and run the code again.' :
              'Write or paste a program, then choose Run & Trace Code to see its execution here.'}
          </div>
        )}
      </section>

      {/* Auto-loaded extra panels (CallStackPanel for recursion, MatrixPanel for graphs) */}
      {step &&
        panels
          .filter((p) => p.match(step, dummyAlgo))
          .map((p) => {
            const Panel = p.Component;
            return (
              <section key={p.id} aria-label={p.title} className="lg:col-span-2">
                <Panel step={step} steps={steps} cur={cur} algo={dummyAlgo} skin={skin} />
              </section>
            );
          })}

      {/* Full-width clickable Dry Run Trace Table */}
      {steps.length > 0 && (
        <section aria-label="Custom dry run trace table" className="lg:col-span-2">
          <TraceTable
            steps={steps}
            cur={cur}
            algo={dummyAlgo}
          lang={applied.lang}
            reveal={reveal}
            onReveal={setReveal}
            onJump={(i) => {
              setPlaying(false);
              setIdx(i);
            }}
          />
        </section>
      )}
      <div className="lg:col-span-2"><ComplexityPanel analysis={busy ? {...analysis,status:'Tracing…'} : analysis} steps={steps} custom stale={!tracingDraft || inputDraft !== applied.input || inputKind !== applied.inputKind}/></div>
    </main>
  );
}
