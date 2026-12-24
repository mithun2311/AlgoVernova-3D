// Shared Abstract Syntax Tree (AST) definitions and documented subset for Custom Code mode.
// C, Java, and Python all parse into these exact node shapes so one stepper traces all three.

export class CustomCodeError extends Error {
  constructor(line, message, kind = 'Syntax Error') {
    super(line ? `Line ${line}: ${message}` : message);
    this.name = 'CustomCodeError';
    this.line = line || null;
    this.kind = kind;
  }
}

export const AST = {
  program: (body) => ({ type: 'Program', line: 1, body }),
  funcDecl: (line, name, params, body) => ({ type: 'FuncDecl', line, name, params, body }),
  block: (line, stmts) => ({ type: 'Block', line, stmts }),
  varDecl: (line, name, init, opts = {}) => ({
    type: 'VarDecl',
    line,
    name,
    init,
    isArray: !!opts.isArray,
    size: opts.size || null,
    arrayInit: opts.arrayInit || null,
  }),
  assign: (line, target, op, value) => ({ type: 'Assign', line, target, op, value }),
  swap: (line, left, right, valLeft = right, valRight = left) => ({ type: 'Swap', line, left, right, values: [valLeft, valRight] }),
  tupleAssign: (line, targets, values) => ({ type: 'TupleAssign', line, targets, values }),
  ifStmt: (line, test, consequent, alternate = null) => ({ type: 'IfStmt', line, test, consequent, alternate }),
  whileStmt: (line, test, body) => ({ type: 'WhileStmt', line, test, body }),
  forStmt: (line, init, test, update, body) => ({ type: 'ForStmt', line, init, test, update, body }),
  rangeForStmt: (line, variable, rangeArgs, body) => ({ type: 'RangeForStmt', line, variable, rangeArgs, body }),
  forEachStmt: (line, variable, iterable, body) => ({ type: 'ForEachStmt', line, variable, iterable, body }),
  returnStmt: (line, value = null) => ({ type: 'ReturnStmt', line, value }),
  breakStmt: (line) => ({ type: 'BreakStmt', line }),
  continueStmt: (line) => ({ type: 'ContinueStmt', line }),
  exprStmt: (line, expr) => ({ type: 'ExprStmt', line, expr }),

  literal: (line, value) => ({ type: 'Literal', line, value }),
  arrayLiteral: (line, elements) => ({ type: 'ArrayLiteral', line, elements }),
  newArray: (line, size, columns = null) => ({ type: 'NewArray', line, size, columns }),
  ident: (line, name) => ({ type: 'Ident', line, name }),
  indexExpr: (line, object, index) => ({ type: 'IndexExpr', line, object, index }),
  memberExpr: (line, object, property) => ({ type: 'MemberExpr', line, object, property }),
  unaryExpr: (line, op, argument) => ({ type: 'UnaryExpr', line, op, argument }),
  updateExpr: (line, op, argument, prefix = false) => ({ type: 'UpdateExpr', line, op, argument, prefix }),
  binaryExpr: (line, op, left, right) => ({ type: 'BinaryExpr', line, op, left, right }),
  ternaryExpr: (line, test, consequent, alternate) => ({ type: 'TernaryExpr', line, test, consequent, alternate }),
  callExpr: (line, callee, args) => ({ type: 'CallExpr', line, callee, args }),
};

export const DOCUMENTED_SUBSET = [
  {
    title: 'Types & Variables',
    supported: 'Whole integers (int, long, boolean/bool in C/Java; ints, finite decimals & bools in Python), 1D & 2D integer arrays (int a[], int[] a, new int[n], int a[3][4], new int[r][c], [0] * n, [[1, 2], [3, 4]]).',
    rejected: 'C/Java floating-point declarations (float, double), char declarations, pointers (*, &, ->, malloc/free), object instances and structs.',
  },
  {
    title: 'Control Flow',
    supported: 'if / else if (elif) / else, while loops, C/Java for loops, Python for i in range(...), for-each over arrays, break, continue.',
    rejected: 'switch/case, do-while, try/catch/except, goto, list comprehensions, lambda expressions.',
  },
  {
    title: 'Functions & Recursion',
    supported: 'Standalone functions, recursion, a single Java class wrapper with main, and Python sum, min, max, sorted, reversed, list, range, any/all, append, extend, pop, sort, reverse, copy, count, index and clear. Java Arrays.sort and Arrays.fill. Output supports Python print, Java System.out.print and println, and C printf with %d, %i, %s and %%.',
    rejected: 'General imports, external libraries, interactive console input (Python input() reads the supplied Test Input instead), and file or network I/O. Supply function arguments from Test Input.',
  },
  {
    title: 'Swaps & Expressions',
    supported: 'Python tuple swaps (a[i], a[j] = a[j], a[i]), C/Java temp-variable swaps, arithmetic (+, -, *, /, //, %), comparisons, && / || / ! / and / or / not, ++ / --, += / -=.',
    rejected: 'Bitwise shifts, pointer arithmetic, assignment (=) inside if/while conditions.',
  },
];
