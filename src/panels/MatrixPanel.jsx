// Matrix / DP table view. Shown for any step that carries a `matrix`:
//   { title, colLabels?, rowLabels?, rows: [[cell,...],...], active?: [r,c], sources?: [[r,c],...] }
// active  = the cell being computed (amber, thick outline)
// sources = cells being read      (blue, dashed outline)
function MatrixView({ step }) {
  const m = step.matrix;
  const rows = m.rows || [];
  const sources = m.sources || [];
  const isActive = (r, c) => m.active && m.active[0] === r && m.active[1] === c;
  const isSource = (r, c) => sources.some((s) => s[0] === r && s[1] === c);
  const show = (v) => (v === null || v === undefined || v === '' ? '\u00a0' : String(v));

  return (
    <div className="rounded-xl border border-slate-700 bg-slate-900 p-3">
      <h2 className="mb-2 text-sm font-semibold text-slate-100">{m.title || 'Table'}</h2>
      <div tabIndex={0} aria-label={(m.title || 'Table') + ', scrollable'} className="max-h-80 overflow-auto rounded-lg border border-slate-800">
        <table className="border-collapse text-center font-mono text-sm">
          {m.colLabels && (
            <thead className="sticky top-0 z-10 bg-slate-800 text-slate-100">
              <tr>
                <th scope="col" className="px-3 py-2 text-left font-sans text-xs text-slate-300">{m.corner || ''}</th>
                {m.colLabels.map((c, i) => (
                  <th key={i} scope="col" className="min-w-[2.75rem] px-2 py-2">{c}</th>
                ))}
              </tr>
            </thead>
          )}
          <tbody>
            {rows.map((row, r) => (
              <tr key={r} className="border-t border-slate-800">
                {m.rowLabels && (
                  <th scope="row" className="whitespace-nowrap bg-slate-800 px-3 py-1.5 text-left font-sans text-xs font-semibold text-slate-100">
                    {m.rowLabels[r]}
                  </th>
                )}
                {row.map((cell, c) => {
                  const a = isActive(r, c);
                  const s = !a && isSource(r, c);
                  return (
                    <td
                      key={c}
                      className={
                        'px-2 py-1.5 ' +
                        (a
                          ? 'bg-amber-400 font-bold text-slate-950 outline outline-2 -outline-offset-2 outline-amber-200'
                          : s
                          ? 'bg-sky-900/60 text-white outline outline-2 -outline-offset-2 outline-dashed outline-sky-400'
                          : 'text-slate-200')
                      }
                    >
                      {show(cell)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {(m.active || sources.length > 0) && (
        <p className="mt-2 text-xs text-slate-300">
          Solid amber cell: being computed or updated. Dashed blue cells: values being read.
        </p>
      )}
    </div>
  );
}

export default {
  id: 'matrix',
  title: 'Table view',
  match: (step) => !!step.matrix && !step.matrix.stage,
  Component: MatrixView,
};
