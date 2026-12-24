import { lazy, Suspense, useEffect, useState } from 'react';
import NumberTrace from './NumberTrace.jsx';
import ProgramAtmosphere from './ProgramAtmosphere.jsx';
import GridStage from './GridStage.jsx';
import Icon from './Icon.jsx';

const ArrayStage3D = lazy(() => import('./ArrayStage3D.jsx'));
const GraphStage3D = lazy(() => import('./GraphStage3D.jsx'));

function formatOpLabel(step, isLast, title) {
  if (!step) return '';
  if (isLast && step.doneLabel) {
    return step.doneLabel;
  }
  if (isLast && step.arr && step.sorted && step.sorted.length >= step.arr.length) {
    const isSortAlgo = /sort/i.test(title || '');
    return isSortAlgo ? 'sorted!' : 'done!';
  }
  if (step.swap && step.swap.length >= 2) {
    return `swap a[${step.swap[0]}], a[${step.swap[1]}]`;
  }
  return '';
}

export default function Stage({ step, prev, skin, stepKey, title, group, kind, isLast, isSleeping = false, wide, onExpand, stepDuration }) {
  const [resetNonce, setResetNonce] = useState(0);
  const [touch, setTouch] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches);
  const [touchOrbit, setTouchOrbit] = useState(false);
  useEffect(() => {
    const query = matchMedia('(pointer: coarse)');
    const update = () => { setTouch(query.matches); setTouchOrbit(false); };
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  const orbitEnabled = !touch || touchOrbit;

  const opBadge = step.number ? '' : formatOpLabel(step, isLast, title);
  const arrayStep = step;

  return (
    <div className="stage">


      {/* 3D WebGL Viewport */}
      {step.number ? <div className="digit-viewport"><ProgramAtmosphere name={title} group={group} kind="number" className="viewport-atmosphere"/><div className="number-heading"><Icon name="cube" size={18}/> Digit workspace {onExpand && <button type="button" className="icon-button" aria-label={wide ? 'Restore layout' : 'Expand view'} onClick={onExpand}><Icon name={wide ? 'shrink' : 'expand'}/></button>}</div><NumberTrace step={step} prev={prev} digitMode={/reverse.?number|digit.?sum|sum.?of.?digits|sum.?digits|digit.?stats/i.test(title || '')} /></div> : step.matrix?.stage ? <div className="matrix-viewport"><ProgramAtmosphere name={title} group={group} kind={kind || 'matrix'} className="viewport-atmosphere"/><GridStage step={step} wide={wide} onExpand={onExpand} /></div> : <div className="relative viewport">
        <ProgramAtmosphere name={title} group={group} kind={kind} className="viewport-atmosphere"/>
        <div className="view-toolbar">
          <div className="view-label"><Icon name="cube" size={18} />3D View</div>
          <div className="flex gap-1">
            {touch && (step.graph || step.arr) && (
              <button type="button" className="icon-button touch-orbit" aria-pressed={touchOrbit}
                onClick={() => setTouchOrbit(v => !v)}><Icon name="orbit" size={16}/>{touchOrbit ? 'Scroll page' : 'Rotate 3D'}</button>
            )}
            <button type="button" className="icon-button" title="Reset 3D view" aria-label="Reset 3D view"
              onClick={() => setResetNonce(n => n + 1)}><Icon name="reset" /></button>
            {onExpand && <button type="button" className="icon-button" title={wide ? 'Restore layout' : 'Expand view'}
              aria-label={wide ? 'Restore layout' : 'Expand view'} onClick={onExpand}><Icon name={wide ? 'shrink' : 'expand'} /></button>}
          </div>
        </div>
        <Suspense fallback={<div className="canvas-host grid place-items-center" role="status">Loading 3D view…</div>}>
        {step.graph ? (
          <GraphStage3D orbitEnabled={orbitEnabled} stepDuration={stepDuration} step={step} skin={skin} stepKey={stepKey} resetNonce={resetNonce} />
        ) : arrayStep.arr ? (
          <ArrayStage3D orbitEnabled={orbitEnabled} step={arrayStep} skin={skin} isLast={isLast} isSleeping={isSleeping} resetNonce={resetNonce} stepDuration={stepDuration} />
        ) : (
          <div className="flex h-[380px] items-center justify-center text-slate-300">
            {step.line ? 'Trace ready. Values appear as the program creates them.' : 'No visual data at this step.'}
          </div>
        )}

        </Suspense>
        <div className="view-footer">
          {step.graph && <div className="legend">
            {step.vars?.color ? <><span>Unassigned</span><span className="green">Group 1</span><span className="purple">Group 2</span></>
              : <><span>Unvisited</span><span className="green">Visited</span></>}
            <span className="gold">Active</span>
          </div>}
          {!opBadge && (step.graph || arrayStep.arr) && <span className="hint"><Icon name="orbit" size={16} />{touch ? (touchOrbit ? "Drag to rotate · Pinch to zoom" : "Use Rotate 3D to interact") : "Drag to orbit · Scroll to zoom"}</span>}
        </div>
        {opBadge && (
          <div className="pointer-events-none absolute z-10 bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-amber-400/40 bg-slate-950/85 px-4 py-1 font-mono text-sm font-bold tracking-wide text-amber-300 shadow-lg backdrop-blur">
            {opBadge}
          </div>
        )}
      </div>}


      {step.graph && step.matrix?.title === 'Route distances' && (
        <div className="costs">Cost {step.graph.nodes.map(({ id }) => <span key={id} className={step.active.includes(id)?'axis':''}>{id} → <b>{step.labels[id]}</b></span>)}</div>
      )}
      <div className="explanation">
        <Icon name="info" size={18} />
        <p role="status" aria-live="polite">{step.note}</p>
      </div>
    </div>
  );
}
