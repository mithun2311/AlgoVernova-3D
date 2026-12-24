import './resultRegister.css';

function formatValue(value) {
  if (value === null) return 'None / null';
  if (typeof value === 'string') return JSON.stringify(value);
  if (Array.isArray(value)) return JSON.stringify(value);
  return String(value);
}

// A separate 3D register, not an array element. Works even when WebGL is
// unavailable, and does not alter indices, heights, sorting or graph state.
export default function ResultRegister({ info, final }) {
  if (!info) return null;
  const value = formatValue(info.value);
  const caption = info.kind === 'computed' ? (final ? 'Final computed value' : 'Current computed value') : info.kind === 'printed' ? 'Printed output' : info.kind === 'assignment'
    ? 'Assigned function return'
    : info.kind === 'historical' ? 'Earlier function return'
    : final ? 'Last function return' : 'Returning from function';
  return <section className="result-register" aria-label="Recorded program result">
    <div className="result-register-copy">
      <span className="result-register-status"><i/> {caption}</span>
      <strong>{info.functionName ? info.functionName + '()' : info.kind === 'computed' ? 'Computed program state' : info.kind === 'printed' ? 'Console output' : 'Program return'}</strong>
      <span>{info.kind === 'historical' ? 'Snapshot at the time of return' : 'Actual value recorded by execution'}</span>
    </div>
    <div className="result-register-solid" role="group" aria-label={info.name + ' = ' + value}>
      <div className="result-register-face">
        <span>{info.name}</span>
        <output>{value}</output>
      </div>
    </div>
  </section>;
}
