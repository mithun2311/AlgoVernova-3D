import { lazy, Suspense, useEffect, useState } from 'react';
import NumberTrace from './NumberTrace.jsx';
import ProgramAtmosphere from './ProgramAtmosphere.jsx';
import GridStage from './GridStage.jsx';
import TraceOperation from './TraceOperation.jsx';
import { numberVisual } from '../engine/traceVisual.js';
import Icon from './Icon.jsx';
import ResultRegister from './ResultRegister.jsx';

const ArrayStage3D = lazy(() => import('./ArrayStage3D.jsx'));
const GraphStage3D = lazy(() => import('./GraphStage3D.jsx'));

function formatOpLabel(step, isLast, title) {
  if (isLast && step.doneLabel) return step.doneLabel;
  if (isLast && step.arr && step.sorted && step.sorted.length >= step.arr.length)
    return /sort/i.test(title || '') ? 'Sorted' : 'Complete';
  if (step.swap && step.swap.length >= 2) return `swap a[${step.swap[0]}], a[${step.swap[1]}]`;
  return '';
}

export default function Stage({ step, prev, skin, stepKey, title, group, kind, isLast, isSleeping = false, wide, onExpand, stepDuration }) {
  const [resetNonce, setResetNonce] = useState(0);
  const [touch, setTouch] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse), (max-width: 880px)').matches);
  const [touchOrbit, setTouchOrbit] = useState(false);
  useEffect(() => {
    const query = matchMedia('(pointer: coarse), (max-width: 880px)');
    const update = () => { setTouch(query.matches); setTouchOrbit(false); };
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  const orbitEnabled = !touch || touchOrbit;
  const digit = step.number ? numberVisual(step, prev) : null;
  const resultInfo = step.returnInfo || step.resultRegisters?.at(-1);
  const arrayStep = digit ? {...digit.stage,returnInfo:step.returnInfo,resultRegisters:step.resultRegisters} : !step.arr && !step.graph && resultInfo ? {...step,arr:[],active:[],swap:[],sorted:[],labels:{}} : step;
  const isMatrix = !digit && step.matrix?.stage;
  const themeKind = digit ? 'number' : step.graph ? 'graph' : isMatrix ? 'matrix' : kind === 'none' && step.arrayTrace ? 'array' : kind;
  const opBadge = digit || step.arrayTrace ? '' : formatOpLabel(step, isLast, title);

  return (
    <div className="stage">
      {isMatrix ? (
        <div className="matrix-viewport">
          <ProgramAtmosphere name={title} group={group} kind={themeKind} className="viewport-atmosphere"/>
          <GridStage step={step} wide={wide} onExpand={onExpand} />
        </div>
      ) : (
        <div className={'relative viewport visual-observatory' + (digit ? ' numeric-observatory' : '')}>
          <ProgramAtmosphere name={title} group={group} kind={themeKind} className="viewport-atmosphere"/>
          <div className="view-toolbar">
            <div className="view-label"><Icon name="cube" size={18}/>{digit ? '3D digit view' : '3D View'}</div>
            <div className="view-actions">
              {touch && (step.graph || arrayStep.arr) && (
                <button type="button" className="touch-orbit" aria-label={touchOrbit ? "Enable page scrolling" : "Enable 3D rotation"} aria-pressed={touchOrbit}
                  onClick={() => setTouchOrbit(v => !v)}><Icon name="orbit" size={16}/><span>{touchOrbit ? 'Scroll page' : 'Rotate 3D'}</span></button>
              )}
              <button type="button" className="icon-button" title="Reset 3D view" aria-label="Reset 3D view"
                onClick={() => setResetNonce(n => n + 1)}><Icon name="reset" /></button>
              {onExpand && <button type="button" className="icon-button" title={wide ? 'Restore layout' : 'Expand view'}
                aria-label={wide ? 'Restore layout' : 'Expand view'} onClick={onExpand}><Icon name={wide ? 'shrink' : 'expand'}/></button>}
            </div>
          </div>
          {digit && <div className="numeric-scene-caption">{digit.caption}</div>}
          <Suspense fallback={<div className="canvas-host grid place-items-center" role="status">Loading 3D view…</div>}>
            {step.graph ? (
              <GraphStage3D orbitEnabled={orbitEnabled} stepDuration={stepDuration} step={step} skin={skin} stepKey={stepKey} resetNonce={resetNonce}/>
            ) : arrayStep.arr ? (
              <ArrayStage3D orbitEnabled={orbitEnabled} stepKey={stepKey} step={arrayStep} skin={skin} isLast={isLast} isSleeping={isSleeping} resetNonce={resetNonce} stepDuration={stepDuration}/>
            ) : (
              <div className="flex h-[380px] items-center justify-center text-slate-300">
                {step.line ? 'Values will appear as the program creates them.' : 'No visual data at this step.'}
              </div>
            )}
          </Suspense>
          <div className="view-footer">
            {digit && <span className="digit-equation">{digit.expression || digit.caption}</span>}
            {step.graph && <div className="legend">
              {step.vars?.color ? <><span>Unassigned</span><span className="green">Group 1</span><span className="purple">Group 2</span></>
                : <><span>Unvisited</span><span className="green">Visited</span></>}
              <span className="gold">Active</span>
            </div>}
            {!digit && !opBadge && (step.graph || arrayStep.arr) && <span className="hint"><Icon name="orbit" size={16}/>{touch ? (touchOrbit ? 'Drag to rotate · Pinch to zoom' : 'Use Rotate 3D to interact') : 'Drag to orbit · Scroll to zoom'}</span>}
          </div>
          {opBadge && <div className="view-operation-badge">{opBadge}</div>}
        </div>
      )}
      {isMatrix && resultInfo && <div className="matrix-result-view">
        <Suspense fallback={<div role="status">Loading result block…</div>}>
          <ArrayStage3D orbitEnabled={false} stepKey={stepKey} step={{arr:[],labels:{},active:[],swap:[],sorted:[],resultRegisters:[resultInfo]}} skin={{id:'exam'}} isLast={isLast} resetNonce={resetNonce} compact/>
        </Suspense>
      </div>}
      <ResultRegister info={resultInfo} final={isLast}/>
      {digit && <div className="numeric-register-detail"><h3>Digit registers and calculations</h3>
        <NumberTrace step={step} prev={prev} digitMode={/reverse.?number|digit.?sum|sum.?of.?digits|sum.?digits|digit.?stats|reversed_number|\breverse\b/i.test(title || '')}/>
      </div>}
      {!digit && !isMatrix && !step.graph && step.arr && <TraceOperation step={step} prev={prev}/>}
      {step.graph && step.matrix?.title === 'Route distances' && (
        <div className="costs">Cost {step.graph.nodes.map(({ id }) => <span key={id} className={step.active.includes(id)?'axis':''}>{id} → <b>{step.labels[id]}</b></span>)}</div>
      )}
      <div className="explanation"><Icon name="info" size={18}/><p role="status" aria-live="polite">{step.note}</p></div>
    </div>
  );
}
