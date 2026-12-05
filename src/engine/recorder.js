// Every algorithm run() builds its trace with a recorder.
// recorder.push(markName, snapshot) stores one step. Snapshot fields (all optional):
//   vars      object   name -> value shown in Live Variable Watch and trace table
//   arr       number[] array drawn as bars
//   active    number[] indices (array) or node ids (graph) currently examined
//   swap      number[] two indices being swapped (array view)
//   sorted    number[] indices that are finished
//   colors    object   index -> semantic color key ('vowel', 'cons', 'other')
//   doneLabel string   custom badge label shown on the final step
//   graph     {nodes:[{id,x,y}], edges:[{u,v,w}], directed?, width?, height?}  (kept by reference, never mutate)
//   edges     [u,v][]  highlighted edges (the spider shoots silk along these)
//   treeEdges [u,v][]  accepted edges (MST / shortest-path tree)
//   visited   id[]     graph nodes already visited
//   labels    object   node id -> short text drawn under the node
//   matrix    {title, rows:[[...]], rowLabels?, colLabels?, active?:[r,c]}  (shown by matrix panel, Phase 4)
//   stack     string[] call stack frames, top last (shown by call-stack panel, Phase 3)
//   note      string   plain-English explanation of this step
import { InputError } from './input.js';

export const MAX_STEPS = 3000;

const copy = (x) => (x == null ? null : JSON.parse(JSON.stringify(x)));

export function createRecorder(max = MAX_STEPS) {
  const steps = [];
  return {
    steps,
    push(mark, s = {}) {
      if (steps.length >= max) {
        throw new InputError('This input needs more than ' + max + ' steps to trace. Try a smaller input.');
      }
      steps.push({
        mark,
        vars: { ...(s.vars || {}) },
        arr: s.arr ? [...s.arr] : null,
        active: s.active ? [...s.active] : [],
        swap: s.swap ? [...s.swap] : [],
        sorted: s.sorted ? [...s.sorted] : [],
        colors: s.colors ? { ...s.colors } : null,
        doneLabel: s.doneLabel || '',
        graph: s.graph || null,
        edges: s.edges ? s.edges.map((e) => [...e]) : [],
        treeEdges: s.treeEdges ? s.treeEdges.map((e) => [...e]) : [],
        visited: s.visited ? [...s.visited] : [],
        labels: s.labels ? { ...s.labels } : {},
        matrix: copy(s.matrix),
        stack: s.stack ? [...s.stack] : null,
        note: s.note || '',
      });
    },
  };
}
