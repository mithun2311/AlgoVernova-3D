import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { algorithms, findAlgorithm } from './registry.js';
import { getInputKind, InputError } from './engine/input.js';
import { SKINS, getSkin } from './skins/skins.js';
import { LANGS, lineFor } from './engine/lines.js';
import { humanize } from './engine/format.js';
import { readPlaybackRate, stepInterval } from './engine/playback.js';
import { readParams, readShareParams, syncUrl, buildShareUrl } from './engine/share.js';
import { playStepSound } from './engine/sound.js';
import { getAlgoMeta } from './engine/meta.js';
import { panels } from './panels/index.js';
import Icon from './components/Icon.jsx';
import Library from './components/Library.jsx';
import Stage from './components/Stage.jsx';
import CodeView from './components/CodeView.jsx';
import Watch from './components/Watch.jsx';
import TraceTable from './components/TraceTable.jsx';
import Controls from './components/Controls.jsx';
import InputBar from './components/InputBar.jsx';
import CustomLab from './components/CustomLab.jsx';
import ComplexityPanel from './components/ComplexityPanel.jsx';
import ProgramAtmosphere from './components/ProgramAtmosphere.jsx';
import { getComplexity } from './engine/complexity.js';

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
  return [...m.entries()].sort(([a], [b]) => Number(b === 'Graphs') - Number(a === 'Graphs'));
}

function initialState() {
  const p = readParams();
  const custom = new URLSearchParams(window.location.search).get('mode') === 'custom';
  const algo = findAlgorithm(p.algo) || findAlgorithm('BFS (Breadth-First Search)') || algorithms[0];
  let text = algo.def;
  let error = null;
  if (!custom && p.input != null) {
    const res = runAlgo(algo, p.input);
    if (res.error) error = 'The shared input was not valid (' + res.error + ') so the default input is shown.';
    else text = p.input;
  }
  const rate = readPlaybackRate(readShareParams());
  return {
    algoName: algo.name,
    text,
    error,
    skin: getSkin(p.skin).id,
    lang: LANGS.some((l) => l.id === p.lang) ? p.lang : 'py',
    speed: rate,
    step: custom ? 0 : Math.max(0, parseInt(p.step, 10) || 0),
  };
}

function Lab() {
  const [init] = useState(initialState);
  const [algoName, setAlgoName] = useState(init.algoName);
  const library = useRef(null);
  const [topic, setTopic] = useState('All');
  function browse(group = 'All') {
    setPlaying(false);
    setTopic(group);
    library.current.showModal();
  }
  const [topicsPreference, setTopicsPreference] = useState(null);
  const [smallScreen, setSmallScreen] = useState(() => window.matchMedia('(max-width: 600px)').matches);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 600px)');
    const update = () => setSmallScreen(query.matches);
    query.addEventListener('change', update);
    update();
    return () => query.removeEventListener('change', update);
  }, []);
  const showTopics = topicsPreference ?? !smallScreen;
  const [wide, setWide] = useState(false);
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
  const algo = findAlgorithm(algoName);
  const skin = getSkin(skinId);
  const steps = useMemo(() => runAlgo(algo, applied).steps, [algo, applied]);
  const last = Math.max(0, steps.length - 1);
  const cur = Math.min(idx, last);
  const step = steps[cur];
  const prev = cur > 0 ? steps[cur - 1] : null;
  const meta = algo.meta ?? getAlgoMeta(algoName);
  const complexity = getComplexity(algoName);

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

  const togglePlay = useCallback(() => {
    if (!playing && cur >= last) setIdx(0);
    setPlaying((p) => !p);
  }, [playing, cur, last]);

  useEffect(() => {
    if (!playing) return undefined;
    const t = setInterval(() => setIdx((i) => Math.min(i + 1, last)), stepInterval(speed));
    return () => clearInterval(t);
  }, [playing, speed, last]);

  useEffect(() => {
    if (playing && cur >= last) setPlaying(false);
  }, [playing, cur, last]);

  useEffect(() => {
    if (mode !== 'library') return;
    const onKey = (e) => {
      if (document.querySelector('dialog[open]')) return;
      const t = e.target;
      if (t && ['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(t.tagName)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setPlaying(false);
        setIdx((i) => Math.min(i + 1, last));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPlaying(false);
        setIdx((i) => Math.max(Math.min(i, last) - 1, 0));
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [last, togglePlay, mode]);

  useEffect(() => {
    if (mode === 'library') syncUrl({ algo: algoName, input: applied, skin: skinId, lang, rate: speed });
  }, [mode, algoName, applied, skinId, lang, speed]);

  const share = async () => {
    const url = mode === 'custom' ? window.location.href : buildShareUrl({ algo: algoName, input: applied, skin: skinId, lang, rate: speed, step: cur });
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
    <div className="app-shell" onPointerMove={event => {
      if (event.pointerType === 'touch' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const style = event.currentTarget.style;
      style.setProperty('--glow-x', event.clientX + 'px');
      style.setProperty('--glow-y', event.clientY + 'px');
    }}>
      {mode === 'library' && <ProgramAtmosphere name={algoName} group={algo.group} kind={algo.kind} className="page-atmosphere" />}
      <a
        href="#lab"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-sky-500 focus:px-3 focus:py-2 focus:text-slate-950"
      >
        Skip to the lab
      </a>

      <header className="workspace-header">
        <div className="shell-width navbar">
          <div className="brand">
            <img className="brand-mark" src={import.meta.env.BASE_URL + 'algovernova.svg'} width="38" height="38" alt="" />
            <h1>AlgoVernova <span>3D</span></h1>
          </div>
          <nav aria-label="Workspace">
            <button aria-pressed={mode === 'library'} onClick={() => mode === 'library' ? browse() : setMode('library')}>
              <Icon name="library" />Algorithm Library
            </button>
            <button aria-pressed={mode === 'custom'} onClick={() => { setPlaying(false); setMode('custom'); }}>
              <Icon name="code" />Custom Code
            </button>
          </nav>
          <div className="nav-tools">
            <label className="skin-select">
              <Icon name="user" />
              <select aria-label="Select 3D character" value={skinId} onChange={e => setSkinId(e.target.value)}>
                {SKINS.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <Icon name="down" size={14} />
            </label>
            <button className="icon-button" onClick={() => setSoundOn(v => !v)} aria-pressed={soundOn}
              aria-label="Sound" title={soundOn ? 'Mute sound' : 'Enable sound'}>
              <Icon name={soundOn ? 'volume' : 'mute'} size={19} />
            </button>
            <button className="secondary-button share" onClick={share} aria-label={shareMsg || 'Share'} title={mode === 'custom' ? 'Copy share link including executed code and input' : 'Copy algorithm preset link'}>
              <Icon name={shareMsg ? 'check' : 'share'} /><span>{shareMsg || 'Share'}</span>
            </button>
          </div>
        </div>
      </header>
      <div className="shell-width">
        <CustomLab active={mode === 'custom'} skin={skin} speed={speed} onSpeed={setSpeed} soundOn={soundOn} />
        {mode === 'library' && (
          <main id="lab" tabIndex={-1} className={'library-layout outline-none' + (showTopics ? '' : ' topics-hidden')}>
            <aside className="topic-sidebar" aria-label="Algorithm topics">
              <button type="button" className="secondary-button topic-toggle" aria-controls="algorithm-topics"
                aria-expanded={showTopics} onClick={() => setTopicsPreference(!showTopics)}>
                <Icon name="sidebar" />{showTopics ? 'Hide topics' : 'Show topics'}
              </button>
              <div id="algorithm-topics" hidden={!showTopics} className="topics">
              <button className="browse-all" onClick={() => browse()}><Icon name="search" />Browse all <small>{algorithms.length}</small></button>
              <h2>Topics</h2>
              {allGroups.map(([group,list]) => (
                <button key={group} onClick={() => browse(group)} aria-current={group === algo.group} title={group}>
                  <Icon name={({ Graphs:'graph', Trees:'tree', Matrices:'grid', Sorting:'bars', Basics:'code', 'Dynamic programming':'layers', 'Arrays and searching':'search', 'Divide and conquer':'branch' })[group] || 'cube'} />
                  {({'Dynamic programming':'Dynamic prog.', 'Arrays and searching':'Arrays & search', 'Divide and conquer':'Divide & conquer'})[group] || group}
                  <small>{list.length}</small>
                </button>
              ))}
              <div className="key-tips"><h2>Shortcuts</h2><p>Play / pause <kbd>Space</kbd></p><p>Step <kbd>←</kbd><kbd>→</kbd></p></div>
              </div>
            </aside>
            <div className="lesson">
            <section className="algorithm-bar">
              <div className="lesson-category">{algo.group}</div>
              <div className="algorithm-row">
                <Library dialog={library} category={topic} setCategory={setTopic} browse={browse} algo={algo} groups={allGroups} total={algorithms.length} onSelect={changeAlgo} />
                <div className="complexity">
                  <span><Icon name="clock" size={15} />Time <b>{complexity.time}</b></span>
                  <span><Icon name="layers" size={15} />Space <b>{complexity.space}</b></span>
                  <button className="secondary-button" onClick={() => setShowConcept(v => !v)} aria-expanded={showConcept}>
                    <Icon name="book" />{showConcept ? 'Hide notes' : 'Study notes'}
                  </button>
                </div>
              </div>
              {showConcept && (
                <div className="mt-3 grid gap-2 border-t border-slate-800 pt-3 text-sm sm:grid-cols-2">
                  <p className="rounded-lg bg-slate-950/70 px-3 py-2 text-slate-200">
                    <strong className="text-white">How it works: </strong>
                    {algo.hint}
                  </p>
                  <p className="rounded-lg bg-slate-950/70 px-3 py-2 text-slate-200">
                    <strong className="text-sky-300">Core concept: </strong>
                    {meta.concept}
                  </p>
                </div>
              )}
            </section>

            <div className={wide ? 'workspace wide' : 'workspace'}>
              <section aria-label="Code and Live Variable Watch" className="inspector">
                <CodeView algo={algo} lang={lang} onLang={setLang} activeLine={activeLine} />
                <Watch vars={step.vars} prev={prev} stepLabel={humanize(step.mark)} />
              </section>
              <section id="lesson-visualization" className="lesson-visualization" aria-label="Visualisation and controls">
                <div className="panel simulator">
                  <Stage
                    prev={prev}
                    wide={wide}
                    onExpand={() => setWide(v => !v)}
                    step={step}
                    skin={skin}
                    stepKey={algoName + ':' + applied + ':' + cur}
                    title={algoName}
                    group={algo.group}
                    kind={algo.kind}
                    isLast={cur === last}
                    isSleeping={!playing && cur === 0}
                    stepDuration={playing ? (stepInterval(speed)) / 1000 : undefined}
                  />

                  <Controls
                    cur={cur}
                    last={last}
                    playing={playing}
                    speed={speed}
                    onPlay={togglePlay}
                    onBack={() => { setPlaying(false); setIdx(Math.max(cur - 1, 0)); }}
                    onNext={() => { setPlaying(false); setIdx(Math.min(cur + 1, last)); }}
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
                </div>
                <InputBar kind={algo.kind} value={draft} onChange={setDraft} onApply={apply} error={error} presets={algo.presets} />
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
            <ComplexityPanel analysis={complexity} steps={steps} />
            </div>
          </main>
        )}
      </div>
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
