import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { algorithms, findAlgorithm } from './registry.js';
import { getInputKind, InputError } from './engine/input.js';
import { SKINS, getSkin } from './skins/skins.js';
import { LANGS, lineFor } from './engine/lines.js';
import { humanize } from './engine/format.js';
import { readParams, syncUrl, buildShareUrl } from './engine/share.js';
import { playStepSound } from './engine/sound.js';
import { getAlgoMeta } from './engine/meta.js';
import { panels } from './panels/index.js';
import Stage from './components/Stage.jsx';
import CodeView from './components/CodeView.jsx';
import Watch from './components/Watch.jsx';
import TraceTable from './components/TraceTable.jsx';
import Controls from './components/Controls.jsx';
import InputBar from './components/InputBar.jsx';
import CustomLab from './components/CustomLab.jsx';

function runAlgo(algo, text) {
  try {
    const input = getInputKind(algo.kind).parse(text);
    const steps = algo.run(input);
    if (!Array.isArray(steps) || steps.length === 0) throw new InputError('This algorithm produced no steps for that input.');
    return { steps, error: null };
  } catch (e) {
    if (e instanceof InputError) return { steps: [], error: e.message };
    console.error(e);
    return { steps: [], error: 'Something went wrong while tracing: ' + (e && e.message ? e.message : e) };
  }
}

function getGroups() {
  const m = new Map();
  algorithms.forEach((a) => {
    const g = a.group || 'Algorithms';
    if (!m.has(g)) m.set(g, []);
    m.get(g).push(a);
  });
  return [...m.entries()];
}

function initialState() {
  const p = readParams();
  const custom = new URLSearchParams(window.location.search).get('mode') === 'custom';
  const algo = findAlgorithm(p.algo) || algorithms[0];
  let text = algo.def;
  let error = null;
  if (!custom && p.input != null) {
    const res = runAlgo(algo, p.input);
    if (res.error) error = 'The shared input was not valid (' + res.error + ') so the default input is shown.';
    else text = p.input;
  }
  const sp = parseInt(p.speed, 10);
  return {
    algoName: algo.name,
    text,
    error,
    skin: SKINS.some((s) => s.id === p.skin) ? p.skin : SKINS[0].id,
    lang: LANGS.some((l) => l.id === p.lang) ? p.lang : 'py',
    speed: sp >= 1 && sp <= 10 ? sp : 5,
    step: custom ? 0 : Math.max(0, parseInt(p.step, 10) || 0),
  };
}

function Lab() {
  const [init] = useState(initialState);
  const [algoName, setAlgoName] = useState(init.algoName);
  const [category, setCategory] = useState('All');
  const [showConcept, setShowConcept] = useState(false);
  const [draft, setDraft] = useState(init.text);
  const [applied, setApplied] = useState(init.text);
  const [error, setError] = useState(init.error);
  const [skinId, setSkinId] = useState(init.skin);
  const [lang, setLang] = useState(init.lang);
  const [speed, setSpeed] = useState(init.speed);
  const [idx, setIdx] = useState(init.step);
  const [playing, setPlaying] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [shareMsg, setShareMsg] = useState('');
  const [soundOn, setSoundOn] = useState(true);
  const [mode, setMode] = useState(() => (new URLSearchParams(window.location.search).get('mode') === 'custom' ? 'custom' : 'library'));

  const allGroups = useMemo(() => getGroups(), []);
  const visibleGroups = useMemo(
    () => (category === 'All' ? allGroups : allGroups.filter(([g]) => g === category)),
    [allGroups, category]
  );

  const algo = findAlgorithm(algoName);
  const skin = getSkin(mode === 'custom' ? skinId : 'exam');
  const steps = useMemo(() => runAlgo(algo, applied).steps, [algo, applied]);
  const last = Math.max(0, steps.length - 1);
  const cur = Math.min(idx, last);
  const step = steps[cur];
  const prev = cur > 0 ? steps[cur - 1] : null;
  const meta = getAlgoMeta(algoName);

  const prevStepRef = useRef({ cur, algoName, mode });
  useEffect(() => {
    const prevS = prevStepRef.current;
    if (mode === 'library' && soundOn && step && prevS.cur !== cur && prevS.algoName === algoName) {
      playStepSound(step, cur === last);
    }
    prevStepRef.current = { cur, algoName, mode };
  }, [cur, algoName, mode, soundOn, step, last]);

  const apply = useCallback(
    (text) => {
      setDraft(text);
      const res = runAlgo(algo, text);
      if (res.error) {
        setError(res.error);
        return;
      }
      setError(null);
      setApplied(text);
      setIdx(0);
      setPlaying(false);
      setShareMsg('');
    },
    [algo]
  );

  const changeAlgo = (name) => {
    const a = findAlgorithm(name);
    if (!a) return;
    setAlgoName(name);
    setDraft(a.def);
    setApplied(a.def);
    setError(null);
    setIdx(0);
    setPlaying(false);
    setShareMsg('');
  };

  const handleCategoryChange = (cat) => {
    setCategory(cat);
    if (cat !== 'All') {
      const grp = allGroups.find(([g]) => g === cat);
      if (grp && grp[1].length && !grp[1].some((a) => a.name === algoName)) {
        changeAlgo(grp[1][0].name);
      }
    }
  };

  const togglePlay = useCallback(() => {
    if (!playing && cur >= last) setIdx(0);
    setPlaying((p) => !p);
  }, [playing, cur, last]);

  useEffect(() => {
    if (!playing) return undefined;
    const t = setInterval(() => setIdx((i) => Math.min(i + 1, last)), 1100 - speed * 100);
    return () => clearInterval(t);
  }, [playing, speed, last]);

  useEffect(() => {
    if (playing && cur >= last) setPlaying(false);
  }, [playing, cur, last]);

  useEffect(() => {
    const onKey = (e) => {
      const t = e.target;
      if (t && ['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(t.tagName)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIdx((i) => Math.min(i + 1, last));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIdx((i) => Math.max(Math.min(i, last) - 1, 0));
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [last, togglePlay]);

  useEffect(() => {
    if (mode === 'library') syncUrl({ algo: algoName, input: applied, skin: skinId, lang, speed });
  }, [mode, algoName, applied, skinId, lang, speed]);

  const share = async () => {
    const url = mode === 'custom' ? window.location.href : buildShareUrl({ algo: algoName, input: applied, skin: skinId, lang, speed, step: cur });
    try {
      await navigator.clipboard.writeText(url);
      setShareMsg('Preset link copied!');
      setTimeout(() => setShareMsg(''), 3000);
    } catch (e) {
      window.prompt('Copy this link to share your lab preset:', url);
      setShareMsg('Link ready.');
    }
  };

  if (!step) {
    return (
      <p role="alert" className="p-6 text-rose-200">
        This algorithm could not be traced with its default input. {error}
      </p>
    );
  }

  const activeLine = lineFor(algo, step, lang);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-3 sm:px-6">
      <a
        href="#lab"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-sky-500 focus:px-3 focus:py-2 focus:text-slate-950"
      >
        Skip to the lab
      </a>

      {/* Clean Single-Row Top Bar */}
      <header className="workspace-header flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="bg-gradient-to-r from-sky-400 via-indigo-300 to-amber-300 bg-clip-text text-xl font-extrabold tracking-tight text-transparent sm:text-2xl">
            AlgoVerse 3D
          </h1>
          <span className="hidden rounded-full border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-0.5 text-xs font-semibold text-indigo-200 md:inline-block">
            {algorithms.length} Algorithms + Custom Tracer
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div role="tablist" aria-label="Workspace mode" className="flex gap-1 rounded-lg border border-slate-700 bg-slate-900 p-1">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'library'}
              onClick={() => setMode('library')}
              className={'rounded-md px-3 py-1 text-xs font-semibold sm:text-sm ' + (mode === 'library' ? 'bg-sky-500 text-slate-950' : 'text-slate-200 hover:bg-slate-800')}
            >
              Built-in Library
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'custom'}
              onClick={() => setMode('custom')}
              className={'rounded-md px-3 py-1 text-xs font-semibold sm:text-sm ' + (mode === 'custom' ? 'bg-sky-500 text-slate-950' : 'text-slate-200 hover:bg-slate-800')}
            >
              Custom Code
            </button>
          </div>

          {mode === 'custom' && (
          <label className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-300">
            <span className="hidden sm:inline">Companion</span>
            <select
              aria-label="Trace companion"
              value={skinId}
              onChange={(e) => setSkinId(e.target.value)}
              className="rounded bg-slate-950 px-2 py-1 text-xs font-semibold text-amber-300 outline-none sm:text-sm"
            >
              {SKINS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.clean ? 'No companion' : s.name}
                </option>
              ))}
            </select>
          </label>
          )}

          <button
            type="button"
            onClick={() => setSoundOn((v) => !v)}
            aria-pressed={soundOn}
            className={
              'rounded-lg border px-3 py-1.5 text-xs font-semibold sm:text-sm ' +
              (soundOn ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20' : 'border-slate-700 bg-slate-900 text-slate-400 hover:bg-slate-800')
            }
          >
            {soundOn ? '🔊 Sound' : '🔇 Muted'}
          </button>

          <button
            type="button"
            onClick={share}
            className="rounded-lg border border-sky-500/60 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/20 sm:text-sm"
          >
            {shareMsg || 'Share'}
          </button>
        </div>
      </header>

      <CustomLab active={mode === 'custom'} skin={skin} speed={speed} onSpeed={setSpeed} soundOn={soundOn} />
      {mode === 'library' && (
        <main id="lab" tabIndex={-1} className="mt-4 space-y-4 outline-none">
          {/* Spacious Top Algorithm Selector Bar */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3.5 shadow-md">
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                <span>Topic:</span>
                <select
                  aria-label="Filter by category"
                  value={category}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-medium text-slate-100"
                >
                  <option value="All">All Categories ({algorithms.length})</option>
                  {allGroups.map(([g, list]) => (
                    <option key={g} value={g}>
                      {g} ({list.length})
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex min-w-[240px] flex-1 items-center gap-2 text-xs font-semibold text-slate-300">
                <span>Algorithm:</span>
                <select
                  id="algo-select"
                  value={algoName}
                  onChange={(e) => changeAlgo(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-semibold text-white"
                >
                  {visibleGroups.map(([g, list]) => (
                    <optgroup key={g} label={g}>
                      {list.map((a) => (
                        <option key={a.name} value={a.name}>
                          {a.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={() => setShowConcept((v) => !v)}
                aria-expanded={showConcept}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-sky-300 hover:bg-slate-700"
              >
                {showConcept ? 'Hide Viva & Idea ▲' : 'Idea & Viva Notes ▼'}
              </button>
            </div>

            {showConcept && (
              <div className="mt-3 grid gap-2 border-t border-slate-800 pt-3 text-sm sm:grid-cols-2">
                <p className="rounded-lg bg-slate-950/70 px-3 py-2 text-slate-200">
                  <strong className="text-white">How it works: </strong>
                  {algo.hint}
                </p>
                <p className="rounded-lg bg-slate-950/70 px-3 py-2 text-slate-200">
                  <strong className="text-sky-300">Exam / Viva Concept: </strong>
                  {meta.concept}
                </p>
              </div>
            )}
          </section>

          {/* Main Spacious 2-Column Workspace: 3D Stage + Controls on Left, Code + Live Watch on Right */}
          <div className="grid gap-5 lg:grid-cols-12">
            <section aria-label="3D Visualisation and Controls" className="space-y-3.5 lg:col-span-7">
              <Stage
                step={step}
                skin={skin}
                stepKey={algoName + ':' + applied + ':' + cur}
                title={algoName}
                isLast={cur === last}
                isSleeping={!playing && cur === 0}
              />

              <Controls
                cur={cur}
                last={last}
                playing={playing}
                speed={speed}
                onPlay={togglePlay}
                onBack={() => setIdx(Math.max(cur - 1, 0))}
                onNext={() => setIdx(Math.min(cur + 1, last))}
                onReset={() => {
                  setPlaying(false);
                  setIdx(0);
                }}
                onScrub={(v) => {
                  setPlaying(false);
                  setIdx(v);
                }}
                onSpeed={setSpeed}
              />

              <InputBar kind={algo.kind} value={draft} onChange={setDraft} onApply={apply} error={error} presets={algo.presets} />
            </section>

            <section aria-label="Code and Live Variable Watch" className="space-y-4 lg:col-span-5">
              <CodeView algo={algo} lang={lang} onLang={setLang} activeLine={activeLine} markName={step.mark} />
              <Watch vars={step.vars} prev={prev} stepLabel={humanize(step.mark)} />
            </section>
          </div>

          {panels
            .filter((p) => p.match(step, algo))
            .map((p) => {
              const Panel = p.Component;
              return (
                <section key={p.id} aria-label={p.title}>
                  <Panel step={step} steps={steps} cur={cur} algo={algo} skin={skin} />
                </section>
              );
            })}

          <section aria-label="Trace table">
            <TraceTable
              steps={steps}
              cur={cur}
              algo={algo}
              lang={lang}
              reveal={reveal}
              onReveal={setReveal}
              onJump={(i) => {
                setPlaying(false);
                setIdx(i);
              }}
            />
          </section>
        </main>
      )}
    </div>
  );
}

export default function App() {
  if (!algorithms.length) {
    return (
      <p role="alert" className="p-6 text-rose-200">
        No algorithms were found. Check that src/algos/phase1.js exists.
      </p>
    );
  }
  return <Lab />;
}
