import { createRecorder } from '../engine/recorder.js';
import { mat, nodeLabels } from '../engine/graphs.js';
import { listing } from './listing.js';

const matrixProgram = (id, name, hint, options = {}) => {
  const { columns, initial = '0', condition, expression = 'total + a[r][c]', reduce = (t,x) => t+x, accept = () => true } = options;
  const loop = (variable, limit, indent) => {
    const pad = ' '.repeat(indent);
    const line = pad + 'for (int '+variable+'=0; '+variable+'<'+limit+'; '+variable+'++) {';
    return [null, line, line, pad+pad+'for '+variable+' in range('+limit+'):'];
  };
  const update = 'total = ' + expression;
  const guard = condition ? '      if (!('+condition+')) continue;' : null;
  return {
    id, name, hint, group: 'Matrices', kind: 'matrix', def: '3, 8, 0, 4; 6, -2, 5, 7; 0, 1, 9, 2',
    meta: { time: 'O(R × C)', space: 'O(1)', concept: 'Indices start at zero. The outer loop advances the ' + (columns ? 'column' : 'row') + ' after the inner loop finishes.' },
    ...listing([
      [null, 'int scan(int a[][8], int rows, int cols) {', 'static int scan(int[][] a, int rows, int cols) {','def scan(a, rows, cols):'],
      ['init','  int total = '+initial+';', '  int total = '+initial+';', '    total = '+initial],
      columns ? loop('c','cols',2) : loop('r','rows',2),
      columns ? loop('r','rows',4) : loop('c','cols',4),
      ...(condition ? [['check',guard,guard,'            if not ('+condition.replaceAll('||','or')+'): continue']] : []),
      ['visit','      '+update+';', '      '+update+';', '            total = '+(options.python || expression)],
      [null,'    }\n  }','    }\n  }',null],
      ['done','  return total;\n}', '  return total;\n}', '    return total'],
    ]),
    run({ matrix }) {
      const { push, steps } = createRecorder();
      const rows = matrix.length, cols = matrix[0].length;
      let total = initial === '0' ? 0 : matrix[0][0];
      const visited = [];
      function emit(mark, note, active) {
        push(mark, { note, vars: { rows, cols, ...(active && { r:active[0], c:active[1] }), total },
          matrix: mat('Matrix',nodeLabels(cols),nodeLabels(rows),matrix,{ stage:true, active, visited }) });
      }
      emit('init',hint);
      for (let i=0; i<rows*cols; i++) {
        const r = columns ? i%rows : Math.floor(i/cols);
        const c = columns ? Math.floor(i/rows) : i%cols;
        const value = matrix[r][c];
        if (!accept(r,c,rows,cols)) {
          emit('check','Skip row '+r+', column '+c+'.',[r,c]);
          continue;
        }
        total = reduce(total,value);
        visited.push([r,c]);
        emit('visit','Read a['+r+']['+c+'] = '+value+'. The running result is '+total+'.',[r,c]);
      }
      emit('done','Final result is '+total+'.');
      return steps;
    },
  };
};

export default [
  matrixProgram('row-major','Row-major Traversal','Sum the entries from left to right, one row at a time.'),
  matrixProgram('column-major','Column-major Traversal','Sum the entries from top to bottom, one column at a time.',{ columns:true }),
  matrixProgram('diagonal','Main Diagonal Sum','Add entries whose row and column indices match.',{ condition:'r == c', accept:(r,c)=>r===c }),
  matrixProgram('boundary','Boundary Sum','Sum the outer border, counting each corner once.',{
    condition:'r == 0 || c == 0 || r == rows-1 || c == cols-1', accept:(r,c,h,w)=>!r || !c || r===h-1 || c===w-1,
  }),
  ...['min','max'].map((op,i) => matrixProgram('matrix-'+op, i ? 'Matrix Maximum' : 'Matrix Minimum','Keep the '+(i?'largest':'smallest')+' entry seen so far.',{
    initial:'a[0][0]', expression:'a[r][c] '+(i?'>':'<')+' total ? a[r][c] : total', python:op+'(total, a[r][c])', reduce:Math[op],
  })),
];
