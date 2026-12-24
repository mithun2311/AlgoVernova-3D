import Silk from './Silk.jsx';

const CELL = 64;
const GAP = 10;
const PAD = 28;
const MAXBAR = 140;
const MINBAR = 30;
const TOP = 84;

const FILL = { idle: '#475569', active: '#fbbf24', swap: '#fb7185', sorted: '#4ade80' };
const INK = { idle: '#f8fafc', active: '#0f172a', swap: '#0f172a', sorted: '#052e16' };
const TAG = { idle: '', active: 'look', swap: 'swap', sorted: 'done' };

export default function ArrayStage({ step, skin, stepKey }) {
  const arr = step.arr;
  const n = arr.length;
  const width = PAD * 2 + n * CELL + (n - 1) * GAP;
  const base = TOP + MAXBAR;
  const height = base + 54;
  const min = Math.min(...arr);
  const max = Math.max(...arr);
  const barH = (v) => step.tiles ? CELL : (max === min ? (MINBAR + MAXBAR) / 2 : MINBAR + ((v - min) / (max - min)) * (MAXBAR - MINBAR));
  const cx = (i) => PAD + i * (CELL + GAP) + CELL / 2;
  const topY = (i) => base - barH(arr[i]);
  const sorted = new Set(step.sorted);
  const stateOf = (i) =>
    step.colors?.[i] === 'sorted' ? 'sorted' : step.colors?.[i] === 'active' ? 'active' : step.swap.includes(i) ? 'swap' : step.active.includes(i) ? 'active' : sorted.has(i) ? 'sorted' : 'idle';

  const focus = (step.swap.length ? step.swap : step.active).filter((i) => i >= 0 && i < n);
  const a = focus.length > 0 ? { x: cx(focus[0]), y: topY(focus[0]) - 14 } : null;
  const b = focus.length > 1 ? { x: cx(focus[1]), y: topY(focus[1]) - 14 } : null;
  const home = { x: width / 2, y: 54 };
  const pa = a || home;
  const pb = b || home;

  const label =
    'Array [' + arr.join(', ') + ']. ' +
    (focus.length ? 'Focus on index ' + focus.join(' and ') + '.' : 'No index is focused.');

  return (
    <svg viewBox={'0 0 ' + width + ' ' + height} className="h-auto w-full" role="img" aria-label={label}>
      <line x1="8" y1={base} x2={width - 8} y2={base} stroke="#334155" strokeWidth="2" />

      {arr.map((v, i) => {
        const s = stateOf(i);
        const h = barH(v);
        return (
          <g key={i}>
            <rect x={cx(i) - CELL / 2} y={base - h} width={CELL} height={h} rx="8" fill={FILL[s]} />
            <text x={cx(i)} y={base - 10} textAnchor="middle" fontSize="18" fontWeight="700" fill={INK[s]}>
              {step.labels[i] !== undefined ? step.labels[i] : v}
            </text>
            <text x={cx(i)} y={base + 18} textAnchor="middle" fontSize="13" fill="#94a3b8">
              {step.tiles || step.scalarStage ? '' : i}
            </text>
            <text x={cx(i)} y={base + 36} textAnchor="middle" fontSize="11" fill="#cbd5e1">
              {step.tiles ? '' : TAG[s]}
            </text>
          </g>
        );
      })}

      {skin.silk && a && b && (
        <g key={'silk-' + stepKey}>
          <Silk a={{ x: a.x, y: a.y - 4 }} b={{ x: b.x, y: b.y - 4 }} bow={30} spread={20} rungs={4} />
        </g>
      )}

      {skin.emoji && (
        <g className="actor" style={{ transform: 'translate(' + pa.x + 'px, ' + pa.y + 'px)', opacity: a ? 1 : 0 }}>
          <text textAnchor="middle" fontSize="34" aria-hidden="true">
            {skin.emoji}
          </text>
        </g>
      )}
      {skin.partner && (
        <g className="actor" style={{ transform: 'translate(' + pb.x + 'px, ' + pb.y + 'px)', opacity: b ? 1 : 0 }}>
          <text textAnchor="middle" fontSize="26" aria-hidden="true">
            {skin.partner}
          </text>
        </g>
      )}

      {skin.clean &&
        [0, 1].map((k) => {
          const p = k === 0 ? pa : pb;
          const shown = k === 0 ? !!a : !!b;
          return (
            <g
              key={k}
              className="actor"
              style={{ transform: 'translate(' + p.x + 'px, ' + (p.y + 8) + 'px)', opacity: shown ? 1 : 0 }}
            >
              <polygon points="-11,-22 11,-22 0,-4" fill={k === 0 ? '#38bdf8' : '#a3e635'} />
            </g>
          );
        })}
    </svg>
  );
}
