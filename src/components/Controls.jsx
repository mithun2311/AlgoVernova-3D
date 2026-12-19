import { PLAYBACK_RATES } from '../engine/playback.js';
import Icon from './Icon.jsx';

export default function Controls({ cur, last, playing, speed, onPlay, onBack, onNext, onReset, onScrub, onSpeed }) {
  return (
    <div className="transport">
      <label className="timeline">
        <span>Step <b>{cur + 1}</b> / {last + 1}</span>
        <input type="range" min={0} max={last} value={cur} onChange={e => onScrub(Number(e.target.value))}
          style={{ '--progress': (last ? 100 * cur / last : 0) + '%' }}
          aria-label="Timeline" aria-valuetext={'Step ' + (cur + 1) + ' of ' + (last + 1)} />
      </label>
      <div className="transport-row">
        <button className="icon-button" type="button" onClick={onReset} aria-label="Reset" title="Reset to step 1">
          <Icon name="reset" size={19} />
        </button>
        <div className="playback">
          <button className="icon-button" type="button" onClick={onBack} disabled={!cur} aria-label="Previous step" title="Previous step (Left arrow)">
            <Icon name="back" size={19} />
          </button>
          <button type="button" className="primary" onClick={onPlay} aria-pressed={playing} title="Play or pause (Space)">
            <Icon name={playing ? 'pause' : 'play'} size={16} />{playing ? 'Pause' : cur === last ? 'Replay' : 'Play'}
          </button>
          <button className="icon-button" type="button" onClick={onNext} disabled={cur >= last} aria-label="Next step" title="Next step (Right arrow)">
            <Icon name="next" size={19} />
          </button>
        </div>
        <label className="speed">Speed
          <select aria-label="Playback speed" value={speed} onChange={e => onSpeed(Number(e.target.value))}>
            {PLAYBACK_RATES.map(rate => <option key={rate} value={rate}>{rate}×</option>)}
          </select>
        </label>
      </div>
    </div>
  );
}
