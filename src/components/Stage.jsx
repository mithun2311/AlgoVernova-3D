import { useMemo, useState } from 'react';
import ArrayStage3D from './ArrayStage3D.jsx';
import GraphStage3D from './GraphStage3D.jsx';
import NumberTrace from './NumberTrace.jsx';
import { digitStage } from '../custom/digitStage.js';
import { getAlgoMeta } from '../engine/meta.js';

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

export default function Stage({ step, prev, skin, stepKey, title, isLast, isSleeping = false, custom = false, stepDuration }) {
  const [resetNonce, setResetNonce] = useState(0);
  const meta = getAlgoMeta(title);
  const opBadge = step.number ? '' : formatOpLabel(step, isLast, title);
  const digitStep = useMemo(() => step.number ? digitStage(step) : null, [step]);
  const arrayStep = digitStep ?? step;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-700/90 bg-slate-950 shadow-2xl">
      {/* Video-style 3D Stage Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-900/90 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-sky-500/40 bg-sky-500/15 px-2.5 py-0.5 text-xs font-semibold text-sky-300">
            {step.number ? '3D digit workspace' : '3D workspace'} · {skin.name}
          </span>
          {title && !custom && (
            <>
              <span className="rounded-md border border-indigo-500/40 bg-indigo-500/15 px-2 py-0.5 font-mono text-xs font-semibold text-indigo-200">
                TIME {meta.time}
              </span>
              <span className="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-200">
                SPACE {meta.space}
              </span>
            </>
          )}
        </div>
        {(skin.id === 'cat' || skin.id === 'puppy') && (
          <a
            href={import.meta.env.BASE_URL + 'actors/credits.html'}
            className="text-xs text-slate-400 underline decoration-slate-600 underline-offset-2 hover:text-slate-200"
          >
            Model credits
          </a>
        )}
        {(step.graph || arrayStep.arr) && <div className="flex items-center gap-2">
          <span className="hidden text-[11px] text-slate-400 sm:inline">Drag to orbit · Scroll to zoom</span>
          <button
            type="button"
            onClick={() => setResetNonce((n) => n + 1)}
            className="rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            Reset 3D View
          </button>
        </div>}
      </div>
      {digitStep?.caption && (
        <p className="border-b border-slate-800 bg-slate-900/60 px-4 py-2 text-sm text-sky-200">{digitStep.caption}</p>
      )}

      {/* 3D WebGL Viewport */}
      <div className="relative">
        {step.graph ? (
          <GraphStage3D step={step} skin={skin} stepKey={stepKey} resetNonce={resetNonce} />
        ) : arrayStep.arr ? (
          <ArrayStage3D step={arrayStep} skin={skin} isLast={isLast} isSleeping={isSleeping} resetNonce={resetNonce} stepDuration={stepDuration} />
        ) : (
          <div className="flex h-[380px] items-center justify-center text-slate-300">
            This step has no 3D state to draw.
          </div>
        )}

        {opBadge && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-amber-400/40 bg-slate-950/85 px-4 py-1 font-mono text-sm font-bold tracking-wide text-amber-300 shadow-lg backdrop-blur">
            {opBadge}
          </div>
        )}
      </div>
      {digitStep && <NumberTrace step={step} prev={prev} />}

      {/* Step Explanation */}
      <div className="border-t border-slate-800/80 bg-slate-900/70 px-4 py-2.5">
        <p role="status" aria-live="polite" className="min-h-[2.5rem] text-sm leading-relaxed text-slate-100">
          {step.note}
        </p>
      </div>
    </div>
  );
}
