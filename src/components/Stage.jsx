import { lazy, Suspense, useMemo, useState } from 'react';
import NumberTrace from './NumberTrace.jsx';
import { digitStage } from '../custom/digitStage.js';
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

export default function Stage({ step, prev, skin, stepKey, title, isLast, isSleeping = false, wide, onExpand, stepDuration }) {
  const [resetNonce, setResetNonce] = useState(0);

  const opBadge = step.number ? '' : formatOpLabel(step, isLast, title);
  const digitStep = useMemo(() => step.number ? digitStage(step) : null, [step]);
  const arrayStep = digitStep ?? step;

  return (
    <div className="stage">
      {digitStep?.caption && (
        <p className="border-b border-slate-800 bg-slate-900/60 px-4 py-2 text-sm text-sky-200">{digitStep.caption}</p>
      )}

      {/* 3D WebGL Viewport */}
      {step.matrix?.stage ? <GridStage step={step} wide={wide} onExpand={onExpand} /> : <div className="relative viewport">
        <div className="view-toolbar">
          <div className="view-label"><Icon name="cube" size={18} />3D View</div>
          <div className="flex gap-1">
            <button type="button" className="icon-button" title="Reset 3D view" aria-label="Reset 3D view"
              onClick={() => setResetNonce(n => n + 1)}><Icon name="reset" /></button>
            {onExpand && <button type="button" className="icon-button" title={wide ? 'Restore layout' : 'Expand view'}
              aria-label={wide ? 'Restore layout' : 'Expand view'} onClick={onExpand}><Icon name={wide ? 'shrink' : 'expand'} /></button>}
          </div>
        </div>
        <Suspense fallback={<div className="canvas-host grid place-items-center" role="status">Loading 3D view…</div>}>
        {step.graph ? (
          <GraphStage3D stepDuration={stepDuration} step={step} skin={skin} stepKey={stepKey} resetNonce={resetNonce} />
        ) : arrayStep.arr ? (
          <ArrayStage3D step={arrayStep} skin={skin} isLast={isLast} isSleeping={isSleeping} resetNonce={resetNonce} stepDuration={stepDuration} />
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
          {!opBadge && (step.graph || arrayStep.arr) && <span className="hint"><Icon name="orbit" size={16} />Drag to orbit · Scroll to zoom</span>}
        </div>
        {opBadge && (
          <div className="pointer-events-none absolute z-10 bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-amber-400/40 bg-slate-950/85 px-4 py-1 font-mono text-sm font-bold tracking-wide text-amber-300 shadow-lg backdrop-blur">
            {opBadge}
          </div>
        )}
      </div>}
      {digitStep && <NumberTrace step={step} prev={prev} />}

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
