import Silk from './Silk.jsx';

const R = 20;

export default function GraphStage({ step, skin, stepKey }) {
  const g = step.graph;
  const W = g.width || 640;
  const H = g.height || 360;
  const directed = !!g.directed;
  const byId = new Map(g.nodes.map((n) => [n.id, n]));
  const same = (e, p) => (e.u === p[0] && e.v === p[1]) || (!directed && e.u === p[1] && e.v === p[0]);
  const isHot = (e) => step.edges.some((p) => same(e, p));
  const isTree = (e) => step.treeEdges.some((p) => same(e, p));
  const visited = new Set(step.visited);
  const active = new Set(step.active);

  const geom = (e) => {
    const a = byId.get(e.u);
    const b = byId.get(e.v);
    if (!a || !b) return null;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    return {
      a: { x: a.x + ux * R, y: a.y + uy * R },
      b: { x: b.x - ux * R, y: b.y - uy * R },
      mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      nx: -uy,
      ny: ux,
    };
  };

  const actorNode = byId.get(step.active[0]);
  const home = { x: W / 2, y: 20 };
  const ap = actorNode ? { x: actorNode.x, y: actorNode.y - R - 10 } : home;

  const label =
    'Graph with ' + g.nodes.length + ' nodes and ' + g.edges.length + ' edges. ' +
    (step.active.length ? 'Active node ' + step.active.join(', ') + '.' : '');

  const edgeColor = (e) => (isHot(e) ? 'hot' : isTree(e) ? 'tree' : 'idle');
  const COLORS = { idle: '#64748b', hot: '#fbbf24', tree: '#4ade80' };

  return (
    <svg viewBox={'0 0 ' + W + ' ' + H} className="h-auto w-full" role="img" aria-label={label}>
      <defs>
        {Object.keys(COLORS).map((id) => (
          <marker
            key={id}
            id={'arrow-' + id}
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M0 0L10 5L0 10z" fill={COLORS[id]} />
          </marker>
        ))}
      </defs>

      {g.edges.map((e, i) => {
        const gm = geom(e);
        if (!gm) return null;
        const kind = edgeColor(e);
        const hot = kind === 'hot';
        const thick = hot && !skin.silk ? 5 : kind === 'tree' ? 4 : 2;
        return (
          <g key={i}>
            <line
              x1={gm.a.x}
              y1={gm.a.y}
              x2={gm.b.x}
              y2={gm.b.y}
              stroke={COLORS[kind]}
              strokeWidth={hot && skin.silk ? 1.5 : thick}
              markerEnd={directed ? 'url(#arrow-' + kind + ')' : undefined}
            />
            {e.w !== undefined && e.w !== null && (
              <text
                x={gm.mid.x + gm.nx * 13}
                y={gm.mid.y + gm.ny * 13}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="13"
                fontWeight="700"
                fill="#e2e8f0"
                stroke="#0f172a"
                strokeWidth="4"
                style={{ paintOrder: 'stroke' }}
              >
                {e.w}
              </text>
            )}
          </g>
        );
      })}

      {skin.silk && (
        <g key={'silk-' + stepKey}>
          {g.edges.filter(isHot).map((e, i) => {
            const gm = geom(e);
            return gm ? <Silk key={i} a={gm.a} b={gm.b} bow={0} spread={10} rungs={4} /> : null;
          })}
        </g>
      )}

      {skin.partner &&
        g.edges.filter(isHot).map((e, i) => {
          const gm = geom(e);
          return gm ? (
            <text key={i} x={gm.mid.x} y={gm.mid.y - 6} textAnchor="middle" fontSize="20" aria-hidden="true">
              {skin.partner}
            </text>
          ) : null;
        })}

      {g.nodes.map((n) => {
        const isActive = active.has(n.id);
        const isVisited = visited.has(n.id);
        const fill = isActive ? '#fbbf24' : step.vars.color?.[n.id] === 2 ? '#9333ea' : isVisited ? '#15803d' : '#2461bc';
        const ink = isActive ? '#0f172a' : '#f8fafc';
        return (
          <g key={n.id}>
            <circle cx={n.x} cy={n.y} r={R} fill={fill} stroke={isActive ? '#fde68a' : '#94a3b8'} strokeWidth="2" />
            <text
              x={n.x}
              y={n.y}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="15"
              fontWeight="700"
              fill={ink}
            >
              {n.label !== undefined ? n.label : n.id}
            </text>
            {step.labels[n.id] !== undefined && (
              <text x={n.x} y={n.y + R + 16} textAnchor="middle" fontSize="12" fill="#7dd3fc">
                {step.labels[n.id]}
              </text>
            )}
          </g>
        );
      })}

      {skin.emoji && (
        <g className="actor" style={{ transform: 'translate(' + ap.x + 'px, ' + ap.y + 'px)', opacity: actorNode ? 1 : 0 }}>
          <text textAnchor="middle" fontSize="30" aria-hidden="true">
            {skin.emoji}
          </text>
        </g>
      )}
      {skin.clean && (
        <g className="actor" style={{ transform: 'translate(' + ap.x + 'px, ' + (ap.y + 8) + 'px)', opacity: actorNode ? 1 : 0 }}>
          <polygon points="-11,-22 11,-22 0,-4" fill="#38bdf8" />
        </g>
      )}
    </svg>
  );
}
