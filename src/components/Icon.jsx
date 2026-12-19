const paths = {
  sidebar: 'M3 4h18v16H3zM9 4v16M5.5 8h1m-1 4h1m-1 4h1',
  tree: 'M9 2h6v6H9zM12 8v4H5v4m7-4h7v4M2 16h6v6H2zm14 0h6v6h-6z',
  bars: 'M4 20V12m5 8V4m6 16V9m5 11V6',
  grid: 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
  branch: 'M12 3v5l-8 8m8-8 8 8M4 11v5h5m6 0h5v-5',
  library: 'M4 4v16M8 4v16M12 4v16M16 5l4 14',
  code: 'm7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  user: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
  volume: 'M11 4 5 9H2v6h3l6 5zM15 9q3 3 0 6M18 5q7 7 0 14',
  mute: 'M11 4 5 9H2v6h3l6 5zM16 9l6 6m0-6-6 6',
  share: 'M9 15l6-6M10 7l2-2a5 5 0 1 1 7 7l-2 2M14 17l-2 2a5 5 0 1 1-7-7l2-2',
  down: 'm6 9 6 6 6-6',
  graph: 'M15 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0M8 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0m14 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0M10 8l-4 7m8-7 4 7M8 18h8',
  layers: 'm12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  book: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  reset: 'M3 5v6h6M3 11a9 9 0 1 1 2 7',
  back: 'M5 5v14M19 5 9 12l10 7z',
  next: 'M19 5v14M5 5l10 7-10 7z',
  play: 'M6 4v16l13-8z',
  pause: 'M6 5h3v14H6zm9 0h3v14h-3z',
  expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  shrink: 'M9 3v6H3m18 0h-6V3m0 18v-6h6m-18 0h6v6',
  orbit: 'M21 10a10 5-25 1 1-18 5 10 5-25 1 1 18-5M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  copy: 'M9 9h12v12H9zM15 6V3H3v12h3',
  check: 'm4 12 5 5L20 6',
  watch: 'M2 12h5l3-8 4 16 3-8h5',
  input: 'M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-6 2v4',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.3',
  cube: 'm12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10',
};

export default function Icon({ name, size = 17 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill={['play','pause','back','next'].includes(name) ? 'currentColor' : 'none'}
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]} />
  </svg>;
}
