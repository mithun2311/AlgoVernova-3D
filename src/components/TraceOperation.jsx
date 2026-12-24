import { arrayVisual } from '../engine/traceVisual.js';

function Value({ value }) {
  return <strong className="trace-value">{typeof value === 'boolean' ? String(value) : value}</strong>;
}

export default function TraceOperation({ step, prev }) {
  const data = arrayVisual(step, prev);
  const { name, indices, iteration, changes, writes, equations, final, state, returned } = data;
  return (
    <section className="operation-console" aria-label="Array operation and program state">
      <div className="operation-console-heading">
        <strong>{final ? 'Final program state' : 'Current operation'}</strong>
        <span>{step.scalarStage ? 'Variables' : `${name} · ${step.arr.length} elements`}</span>
      </div>
      {iteration && <div className="operation-focus">
        <span className="operation-index">{name}[{iteration.index}]</span>
        <Value value={iteration.value}/><span className="operation-arrow">→</span>
        <span className="operation-destination">{iteration.variable}</span>
      </div>}
      {!iteration && indices.length > 0 && <div className="operation-focus">
        {indices.map(index => <span className="operation-index" key={index}>{name}[{index}] = {step.arr[index]}</span>)}
      </div>}
      {!!equations.length && <div className="operation-equations">{equations.map((equation, i) => <code key={i}>{equation}</code>)}</div>}
      {!final && writes.length > 0 && <div className="operation-changes" aria-label="Array changes">{writes.map(({index,before,value}) =>
        <div key={index}><span>{name}[{index}]</span><s>{String(before)}</s><span className="operation-arrow">→</span><Value value={value}/></div>
      )}</div>}
      {!final && changes.length > 0 && <div className="operation-changes">{changes.map(({name, before, value}) =>
        <div key={name}><span>{name}</span><s>{String(before)}</s><span className="operation-arrow">→</span><Value value={value}/></div>
      )}</div>}
      {final && <>
        {returned !== undefined && !step.returnInfo && <div className="operation-return"><span>Returned value</span><Value value={Array.isArray(returned) ? JSON.stringify(returned) : String(returned)}/></div>}
        {state.length > 0 && <dl className="operation-state">{state.map(([name, value]) => <div key={name}><dt>{name}</dt><dd><Value value={value}/></dd></div>)}</dl>}
        <p className="operation-note">Values in the final state; not necessarily printed output.</p>
      </>}
      {!final && !iteration && !indices.length && !equations.length && !changes.length && !writes.length && <p className="operation-note">No array access or scalar change on this step.</p>}
    </section>
  );
}
