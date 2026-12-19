import { useLayoutEffect, useRef } from 'react';
import Icon from './Icon.jsx';

export default function GridStage({ step, onExpand, wide }) {
  const m = step.matrix;
  const [row,col] = m.active || [];
  const box = useRef(null);
  const focus = useRef(null);
  useLayoutEffect(() => {
    const el = focus.current, pane = box.current;
    if (!el) { pane.scrollLeft = pane.scrollTop = 0; return; }
    const a = el.getBoundingClientRect(), b = pane.getBoundingClientRect();
    if (a.right > b.right - 6 || a.left < b.left + 60) pane.scrollLeft += a.left - b.left - b.width * 0.6;
    if (a.bottom > b.bottom - 4 || a.top < b.top + 34) pane.scrollTop += a.top - b.top - b.height * 0.65;
  }, [row,col,wide]);
  const dp = !!m.weights;
  const has = (pairs,r,c) => pairs?.some(([i,j]) => r===i && c===j);
  const item = row > 0 && dp ? row-1 : null;
  const skip = item !== null ? m.rows[row-1][col] : null;
  const take = item !== null && col >= m.weights[item] ? m.values[item]+m.rows[row-1][col-m.weights[item]] : null;
  return <div className="grid-stage">
    <div className="panel-heading">
      <h2><Icon name="layers" />{m.title}</h2>
      <span>{m.rows.length} × {m.colLabels.length}</span>
      {onExpand && <button className="icon-button" aria-label={wide?'Restore layout':'Expand view'} onClick={onExpand}><Icon name={wide?'shrink':'expand'} /></button>}
    </div>
    {dp && <div className="item-strip">
      {m.weights.map((weight,i) => <span key={i} className={m.chosen?.includes(i+1)?'picked':!m.chosen && item===i?'consider':''}>
        <b>{m.chosen?.includes(i+1) ? '✓ ' : ''}Item {i+1}</b> {weight} wt · {m.values[i]} val
      </span>)}
    </div>}
    <div className="grid-scroll" ref={box} tabIndex={0} aria-label={m.title+' table'}>
      <table aria-label={m.title}>
        <thead><tr><th>{dp?'i / w':'r / c'}</th>{m.colLabels.map((label,c) =>
          <th key={c} scope="col" className={col===c?'axis':''}>{label}</th>)}</tr></thead>
        <tbody>{m.rows.map((values,r) => <tr key={r}>
          <th scope="row" className={row===r?'axis':''}>{r}</th>
          {values.map((x,c) => {
            const current = row===r && col===c;
            const source = has(m.sources,r,c);
            const state = current ? 'current' : source ? m.chosen ? 'picked' : dp && c!==col ? 'take' : 'source'
              : has(m.visited,r,c) ? 'picked' : x==='' ? 'blank' : row===r || col===c ? 'cross' : '';
            return <td key={c} ref={current?focus:null} aria-current={current?'step':undefined}
              title={'['+r+']['+c+'] = '+(x===''?'pending':x)} className={state}>{x===''?'·':String(x)}</td>;
          })}
        </tr>)}</tbody>
      </table>
    </div>
    <div className="grid-key">
      {dp ? m.chosen ? <><strong>Best value {step.vars.best}</strong>Selected items · {step.vars.items}</>
        : item !== null ? <><strong>dp[{row}][{col}]</strong><span>Skip {skip}</span><em>Take {take ?? '— too heavy'}</em>
          {m.rows[row][col]!=='' && <b>Best {m.rows[row][col]}</b>}</>
        : 'Rows count items considered · Columns show capacity'
        : row!=null ? <><strong>{m.action || 'Cell'} [{row}][{col}]</strong>Row {row} · Column {col} · Value {m.rows[row][col]}</>
        : 'Rows run across · Columns run down · Indexing starts at 0'}
    </div>
  </div>;
}
