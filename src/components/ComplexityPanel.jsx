import Icon from './Icon.jsx';

export default function ComplexityPanel({ analysis, steps, custom = false, stale = false }) {
  const { time, space, timeWhy, spaceWhy, cases, status, assumptions } = analysis;
  const depth = steps.reduce((max, s) => Math.max(max, s.stack?.length || 0), 0);
  return <section className="complexity-section" aria-label="Time and space complexity">
    <div className="analysis-intro">
      <div><h2>Complexity analysis</h2><p>{custom ? 'Analysis of the last executed source code.' : 'Understand how the displayed implementation scales.'}</p></div>
      <span className="analysis-status">{stale ? 'Run edits to update' : status || 'Implementation analysis'}</span>
    </div>
    <div className="analysis-grid">
      <article className="analysis-card">
        <h3><Icon name="clock" size={20}/> Time complexity</h3>
        <strong className="analysis-value">{time}</strong>
        <p>{timeWhy}</p>
        {cases && <p className="analysis-case">{cases}</p>}
      </article>
      <article className="analysis-card memory">
        <h3><Icon name="layers" size={20}/> Space complexity</h3>
        <strong className="analysis-value">{space}</strong>
        <p>{spaceWhy}</p>
      </article>
    </div>
    {assumptions && <p className="analysis-note">{assumptions}</p>}
    {steps.length > 0 && <div className="analysis-metrics"><span><b>{steps.length.toLocaleString()}</b> Recorded trace steps</span><span><b>{depth}</b> Peak recorded call depth</span><small>Measurements for this input only — not asymptotic bounds.</small></div>}
    <p className="analysis-note">Big-O describes growth as input size increases. Space is auxiliary memory unless noted; existing input, rendering and saved trace history are excluded. Integer arithmetic is treated as constant-cost unless noted. Bounds refer to the implementation shown, not the visualization engine.</p>
  </section>;
}
