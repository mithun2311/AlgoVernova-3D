// Two silk strands with cross-threads between points a and b (spider web).
function q(p0, c, p1, t) {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * c.x + t * t * p1.x,
    y: u * u * p0.y + 2 * u * t * c.y + t * t * p1.y,
  };
}

export default function Silk({ a, b, bow = 30, spread = 20, rungs = 4 }) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  let px = dy / len;
  let py = -dx / len;
  if (py > 0 || (py === 0 && px < 0)) {
    px = -px;
    py = -py;
  }
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const ctrl = (off) => ({ x: mid.x + px * off * 2, y: mid.y + py * off * 2 });
  const c1 = ctrl(bow + spread / 2);
  const c2 = ctrl(bow - spread / 2);
  const d = (c) => 'M ' + a.x + ' ' + a.y + ' Q ' + c.x + ' ' + c.y + ' ' + b.x + ' ' + b.y;
  const cross = [];
  for (let i = 1; i <= rungs; i++) {
    const t = i / (rungs + 1);
    cross.push([q(a, c1, b, t), q(a, c2, b, t)]);
  }
  return (
    <g stroke="#e2e8f0" fill="none" strokeLinecap="round" aria-hidden="true">
      <path className="silk" pathLength="1" d={d(c1)} strokeWidth="1.8" />
      <path className="silk" pathLength="1" d={d(c2)} strokeWidth="1.8" />
      {cross.map(([p, r], i) => (
        <line key={i} className="silk-rung" x1={p.x} y1={p.y} x2={r.x} y2={r.y} strokeWidth="1.2" />
      ))}
      <circle cx={b.x} cy={b.y} r="3" fill="#e2e8f0" stroke="none" />
    </g>
  );
}
