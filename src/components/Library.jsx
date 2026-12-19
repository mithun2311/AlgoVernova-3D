import { useState } from 'react';
import Icon from './Icon.jsx';

export default function Library({ dialog, category, setCategory, browse, algo, groups, onSelect, total }) {
  const [query, setQuery] = useState('');

  const matches = groups.filter(([g]) => category === 'All' || category === g)
    .map(([g, list]) => [g, list.filter(a => (g + ' ' + a.name).toLowerCase().includes(query.trim().toLowerCase()))])
    .filter(([, list]) => list.length);
  function choose(name) {
    dialog.current.close();
    if (name !== algo.name) onSelect(name);
  }
  return (
    <>
      <button className="algorithm-title" onClick={() => browse()} aria-haspopup="dialog" title="Choose algorithm">
        <span className="topic"><Icon name={algo.group === 'Graphs' ? 'graph' : 'layers'} />{algo.group || 'Algorithms'}</span>
        <span>{algo.name}</span>
        <Icon name="down" size={21} />
      </button>
      <dialog className="picker" ref={dialog} aria-label="Choose an algorithm"
        onClick={e => { if (e.target === dialog.current) dialog.current.close(); }}
        onClose={() => { dialog.current.querySelector(".picker-list").scrollTop = 0; setQuery(''); setCategory('All'); }}>
        <div>
          <div className="picker-search">
            <Icon name="search" />
            <input type="search" autoFocus placeholder={'Search ' + total + ' algorithms'} aria-label="Search algorithms"
              value={query} onChange={e => setQuery(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && matches.length) choose(matches[0][1][0].name); }} />
            <button onClick={() => dialog.current.close()} aria-label="Close library">Close</button>
          </div>
          <div className="picker-filter">
            <select value={category} aria-label="Filter by category" onChange={e => setCategory(e.target.value)}>
              <option value="All">All categories ({total})</option>
              {groups.map(([g, list]) => <option value={g} key={g}>{g} ({list.length})</option>)}
            </select>
          </div>
          <div className="picker-list">
            {!matches.length && <p className="p-4 text-slate-400">No algorithms match this search.</p>}
            {matches.map(([g, list]) => <section key={g}>
              <h3>{g}</h3>
              {list.map(a => <button key={a.name} aria-current={a.name === algo.name} onClick={() => choose(a.name)}>
                {a.name}{a.name === algo.name && <Icon name="check" />}
              </button>)}
            </section>)}
          </div>
        </div>
      </dialog>
    </>
  );
}
