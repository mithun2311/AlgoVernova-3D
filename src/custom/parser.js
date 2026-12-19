// Recursive-descent parser turning C, Java, or Python tokens into one shared AST.
// Reports clear, line-numbered errors for syntax mistakes and unsupported constructs.
import { AST, CustomCodeError } from './ast.js';
import { tokenize } from './tokenizer.js';

const C_TYPES = new Set(['int', 'long', 'short', 'byte', 'boolean', 'bool', 'void']);
const C_MODIFIERS = new Set(['public', 'private', 'protected', 'static', 'final', 'const']);
const C_CONTROL = new Set(['if', 'else', 'while', 'for', 'return', 'break', 'continue']);

const PY_BUILTINS = new Set(['len', 'min', 'max', 'abs', 'int', 'bool', 'print']);
const C_BUILTINS = new Set(['min', 'max', 'abs', 'Math.min', 'Math.max', 'Math.abs', 'printf', 'System.out.print', 'System.out.println']);

const UNSUPPORTED_CALLS = new Map([
  ['scanf', 'Library I/O call "scanf" is not supported. Provide inputs using the Test Input box instead.'],
  ['fprintf', 'File I/O call "fprintf" is not supported.'],
  ['sprintf', 'String formatting call "sprintf" is not supported.'],
  ['puts', 'Library I/O call "puts" is not supported.'],
  ['gets', 'Library I/O call "gets" is not supported.'],
  ['getchar', 'Library I/O call "getchar" is not supported.'],
  ['putchar', 'Library I/O call "putchar" is not supported.'],
  ['qsort', 'Library sort "qsort" is not supported. Implement the sorting steps directly to trace them.'],
  ['bsearch', 'Library call "bsearch" is not supported.'],
  ['memcpy', 'Memory library call "memcpy" is not supported. Copy elements with a loop instead.'],
  ['memset', 'Memory library call "memset" is not supported. Initialize elements with a loop instead.'],
  ['strlen', 'String library call "strlen" is not supported.'],
  ['strcpy', 'String library call "strcpy" is not supported.'],
  ['strcmp', 'String library call "strcmp" is not supported.'],
  ['System.err.println', 'Console output "System.err.println" is not supported.'],
  ['Arrays.sort', 'Library call "Arrays.sort" is not supported. Write the sorting algorithm directly so it can be traced.'],
  ['Arrays.fill', 'Library call "Arrays.fill" is not supported. Use a loop to fill an array.'],
  ['Arrays.binarySearch', 'Library call "Arrays.binarySearch" is not supported.'],
  ['Collections.sort', 'Library call "Collections.sort" is not supported.'],
  ['Math.sqrt', 'Floating-point call "Math.sqrt" is not supported. Use integer condition i * i <= n instead.'],
  ['Math.pow', 'Floating-point call "Math.pow" is not supported. Multiply explicitly or use a loop.'],
  ['input', 'Console input "input()" is not supported. Use the Test Input field instead.'],
  ['sorted', 'Built-in "sorted()" is not supported. Write the sorting logic directly to trace it.'],
  ['reversed', 'Built-in "reversed()" is not supported. Use indices or a loop instead.'],
  ['enumerate', 'Built-in "enumerate()" is not supported. Use "for i in range(len(a)):" instead.'],
  ['zip', 'Built-in "zip()" is not supported. Index both lists with i instead.'],
  ['map', 'Built-in "map()" is not supported. Use a for loop instead.'],
  ['filter', 'Built-in "filter()" is not supported. Use a for loop with an if check instead.'],
  ['sum', 'Built-in "sum()" is not supported. Accumulate the sum in a loop so each addition can be traced.'],
  ['open', 'File I/O "open()" is not supported.'],
]);

function flattenCallee(expr) {
  if (!expr) return '';
  if (expr.type === 'Ident') return expr.name;
  if (expr.type === 'MemberExpr') return flattenCallee(expr.object) + '.' + expr.property;
  return '';
}

function rejectUnsupportedCall(line, name) {
  if (UNSUPPORTED_CALLS.has(name)) {
    throw new CustomCodeError(line, UNSUPPORTED_CALLS.get(name), 'Unsupported Construct');
  }
}

export function parseCustomCode(source, lang) {
  if (!String(source || '').trim()) {
    throw new CustomCodeError(1, 'The code editor is empty. Enter a function or select a starter template.', 'Syntax Error');
  }
  // stdio.h only declares the supported output function. Keep source line numbers.
  const code = lang === 'c' ? source.replace(/^[ \t]*#[ \t]*include[ \t]*<stdio\.h>[ \t]*$/gm, '') : source;
  const tokens = tokenize(code, lang);
  const program = lang === 'py' ? parsePython(tokens) : parseCStyle(tokens, lang);
  validateCalls(program, lang);
  return program;
}

function validateCalls(program, lang) {
  const declared = new Set();
  for (const node of program.body) {
    if (node.type === 'FuncDecl') declared.add(node.name);
  }
  const builtins = lang === 'py' ? PY_BUILTINS : C_BUILTINS;

  function walk(node) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    if (node.type === 'CallExpr') {
      rejectUnsupportedCall(node.line, node.callee);
      if (!declared.has(node.callee) && !builtins.has(node.callee)) {
        if (node.callee.includes('.')) {
          throw new CustomCodeError(
            node.line,
            `Method or library call "${node.callee}()" is not supported. Use plain functions and index-based array operations.`,
            'Unsupported Construct'
          );
        }
        throw new CustomCodeError(
          node.line,
          `Call to undefined or unsupported function "${node.callee}()". Define "${node.callee}" in the editor or use supported helpers (${[...builtins].join(', ')}).`,
          'Unsupported Construct'
        );
      }
    }
    for (const key of Object.keys(node)) {
      if (key === 'type' || key === 'line') continue;
      walk(node[key]);
    }
  }

  walk(program);
}

// ============================================================================
// C / Java Parser
// ============================================================================
function parseCStyle(tokens, lang) {
  let pos = 0;
  const peek = (off = 0) => tokens[Math.min(pos + off, tokens.length - 1)];
  const at = (type, value) => {
    const t = peek();
    return t.type === type && (value === undefined || t.value === value);
  };
  const eat = (type, value, msg) => {
    const t = peek();
    if (!at(type, value)) {
      const got = t.type === 'EOF' ? 'end of file' : `"${t.value}"`;
      throw new CustomCodeError(t.line, msg || `Expected ${value ? `"${value}"` : type}, but found ${got}.`, 'Syntax Error');
    }
    pos++;
    return t;
  };
  const match = (type, value) => {
    if (at(type, value)) {
      pos++;
      return true;
    }
    return false;
  };

  function skipModifiers() {
    while (peek().type === 'IDENT' && C_MODIFIERS.has(peek().value)) {
      pos++;
    }
  }

  function looksLikeDecl(offset = 0) {
    let k = offset;
    while (peek(k).type === 'IDENT' && C_MODIFIERS.has(peek(k).value)) k++;
    const t = peek(k);
    return t.type === 'IDENT' && C_TYPES.has(t.value);
  }

  function parseTypeSpec() {
    skipModifiers();
    const typeTok = eat('IDENT', undefined, 'Expected a type name (such as int, boolean, or void).');
    if (!C_TYPES.has(typeTok.value)) {
      throw new CustomCodeError(typeTok.line, `Unsupported type "${typeTok.value}". Use int, long, boolean, or void.`, 'Unsupported Construct');
    }
    if (at('OP', '*')) {
      throw new CustomCodeError(peek().line, 'Pointers (*) are not supported. Use integer variables or array indexing a[i].', 'Unsupported Construct');
    }
    let dims = 0;
    while (at('PUNC', '[') && peek(1).type === 'PUNC' && peek(1).value === ']') {
      pos += 2;
      dims++;
    }
    return { baseType: typeTok.value, dims, line: typeTok.line };
  }

  function parseTopLevel() {
    const body = [];
    let wrapped = false;
    if (lang === 'java') {
      const saved = pos;
      skipModifiers();
      if (match('IDENT', 'class')) {
        eat('IDENT', undefined, 'Expected a class name.');
        eat('PUNC', '{', 'Expected "{" after the class name.');
        wrapped = true;
      } else pos = saved;
    }
    while (!at('EOF') && !(wrapped && at('PUNC', '}'))) {
      if (match('PUNC', ';')) continue;
      if (looksLikeDecl(0)) {
        const saved = pos;
        const spec = parseTypeSpec();
        if (at('OP', '*')) {
          throw new CustomCodeError(peek().line, 'Pointers (*) are not supported. Use array indexing a[i] instead.', 'Unsupported Construct');
        }
        const nameTok = eat('IDENT', undefined, 'Expected an identifier name.');
        if (at('PUNC', '(')) {
          // Function declaration
          if (spec.dims > 0) {
            throw new CustomCodeError(spec.line, 'Returning arrays from functions in C/Java is not supported. Modify the input array in place or return an int.', 'Unsupported Construct');
          }
          body.push(parseFuncDecl(spec, nameTok));
        } else {
          // Global variable declaration
          pos = saved;
          body.push(...parseVarDeclList(true));
        }
      } else {
        body.push(parseStmt());
      }
    }
    if (wrapped) {
      eat('PUNC', '}', 'Expected "}" after the class body.');
      eat('EOF', undefined, 'Only one Java class wrapper is supported.');
    }
    return AST.program(body);
  }

  function parseFuncDecl(spec, nameTok) {
    eat('PUNC', '(');
    const params = [];
    if (lang === 'c' && at('IDENT', 'void') && peek(1).value === ')') pos++;
    else if (lang === 'java' && nameTok.value === 'main' && match('IDENT', 'String')) {
      eat('PUNC', '['); eat('PUNC', ']');
      const name = eat('IDENT').value;
      params.push({ name, commandLineArgs: true });
    } else if (!at('PUNC', ')')) {
      do {
        const pSpec = parseTypeSpec();
        if (pSpec.baseType === 'void') {
          throw new CustomCodeError(pSpec.line, 'Parameter cannot have type "void".', 'Syntax Error');
        }
        if (at('OP', '*')) {
          throw new CustomCodeError(peek().line, 'Pointer parameters (*p) are not supported. Use array syntax int a[] or int[] a.', 'Unsupported Construct');
        }
        const pName = eat('IDENT', undefined, 'Expected parameter name.');
        let extraDims = 0;
        while (match('PUNC', '[')) {
          if (!at('PUNC', ']')) {
            parseExpr(); // allow fixed dimension size like int g[10][10] or int g[N][N]
          }
          eat('PUNC', ']', 'Expected "]" in array parameter.');
          extraDims++;
        }
        const totalDims = pSpec.dims + extraDims;
        params.push({
          name: pName.value,
          isArray: totalDims === 1,
          is2D: totalDims >= 2,
        });
      } while (match('PUNC', ','));
    }
    eat('PUNC', ')', 'Expected ")" after parameter list.');
    const body = parseBlock();
    return AST.funcDecl(nameTok.line, nameTok.value, params, body);
  }

  function parseVarDeclList(expectSemi = true) {
    const spec = parseTypeSpec();
    if (spec.baseType === 'void') {
      throw new CustomCodeError(spec.line, 'Variables cannot have type "void".', 'Syntax Error');
    }
    const decls = [];
    do {
      if (at('OP', '*')) {
        throw new CustomCodeError(peek().line, 'Pointer variables (*p) are not supported. Use int or int[] instead.', 'Unsupported Construct');
      }
      const nameTok = eat('IDENT', undefined, 'Expected variable name.');
      let isArray = spec.dims > 0;
      let size = null;
      let columns = null;
      if (match('PUNC', '[')) {
        isArray = true;
        if (!at('PUNC', ']')) {
          size = parseExpr();
        }
        eat('PUNC', ']', 'Expected "]" after array size.');
        if (match('PUNC', '[')) {
          if (!size) throw new CustomCodeError(nameTok.line, 'Specify both matrix dimensions.');
          columns = parseExpr();
          eat('PUNC', ']', 'Expected "]" after column count.');
        }
      }
      let init = null;
      let arrayInit = null;
      if (match('OP', '=')) {
        if (match('PUNC', '{')) {
          isArray = true;
          arrayInit = [];
          if (!at('PUNC', '}')) {
            do {
              arrayInit.push(parseExpr());
            } while (match('PUNC', ','));
          }
          eat('PUNC', '}', 'Expected "}" after array initializer.');
        } else {
          init = parseExpr();
          if (init.type === 'NewArray') isArray = true;
        }
      }
      if (columns) {
        if (init || arrayInit) throw new CustomCodeError(nameTok.line, 'Initialize matrix entries with cell assignments.', 'Unsupported Construct');
        init = AST.newArray(nameTok.line, size, columns);
        size = null;
      }
      decls.push(AST.varDecl(nameTok.line, nameTok.value, init, { isArray, size, arrayInit }));
    } while (match('PUNC', ','));

    if (expectSemi) {
      eat('PUNC', ';', 'Expected ";" after variable declaration.');
    }
    return decls;
  }

  function parseBlock() {
    const open = eat('PUNC', '{', 'Expected "{".');
    const stmts = [];
    while (!at('PUNC', '}') && !at('EOF')) {
      if (match('PUNC', ';')) continue;
      if (looksLikeDecl(0)) {
        stmts.push(...parseVarDeclList(true));
      } else {
        stmts.push(parseStmt());
      }
    }
    eat('PUNC', '}', 'Expected "}" to close block opened on line ' + open.line + '.');
    return AST.block(open.line, stmts);
  }

  function parseSingleOrBlock() {
    if (at('PUNC', '{')) return parseBlock();
    if (looksLikeDecl(0)) {
      const decls = parseVarDeclList(true);
      return AST.block(decls[0].line, decls);
    }
    const s = parseStmt();
    return AST.block(s.line, [s]);
  }

  function parseStmt() {
    const t = peek();
    if (at('PUNC', '{')) return parseBlock();

    if (t.type === 'IDENT' && t.value === 'if') {
      pos++;
      eat('PUNC', '(', 'Expected "(" after "if".');
      const test = parseExpr();
      if (test.type === 'Assign') {
        throw new CustomCodeError(test.line, 'Assignment "=" inside an "if" condition is not allowed. Did you mean "=="?', 'Syntax Error');
      }
      eat('PUNC', ')', 'Expected ")" after if condition.');
      const consequent = parseSingleOrBlock();
      let alternate = null;
      if (at('IDENT', 'else')) {
        pos++;
        alternate = at('IDENT', 'if') ? parseStmt() : parseSingleOrBlock();
      }
      return AST.ifStmt(t.line, test, consequent, alternate);
    }

    if (t.type === 'IDENT' && t.value === 'while') {
      pos++;
      eat('PUNC', '(', 'Expected "(" after "while".');
      const test = parseExpr();
      if (test.type === 'Assign') {
        throw new CustomCodeError(test.line, 'Assignment "=" inside a "while" condition is not allowed. Did you mean "=="?', 'Syntax Error');
      }
      eat('PUNC', ')', 'Expected ")" after while condition.');
      const body = parseSingleOrBlock();
      return AST.whileStmt(t.line, test, body);
    }

    if (t.type === 'IDENT' && t.value === 'for') {
      pos++;
      eat('PUNC', '(', 'Expected "(" after "for".');
      // Check enhanced for-each: for (int x : a)
      if (looksLikeDecl(0)) {
        const saved = pos;
        const spec = parseTypeSpec();
        if (at('IDENT') && peek(1).type === 'OP' && peek(1).value === ':') {
          const varTok = eat('IDENT');
          eat('OP', ':');
          const iterable = parseExpr();
          eat('PUNC', ')', 'Expected ")" after for-each header.');
          const body = parseSingleOrBlock();
          return AST.forEachStmt(t.line, varTok.value, iterable, body);
        }
        pos = saved;
      }

      let init = null;
      if (!at('PUNC', ';')) {
        if (looksLikeDecl(0)) {
          const decls = parseVarDeclList(false);
          init = decls.length === 1 ? decls[0] : AST.block(decls[0].line, decls);
        } else {
          init = parseExprListAsStmt();
        }
      }
      eat('PUNC', ';', 'Expected ";" after for-loop initializer.');

      let test = null;
      if (!at('PUNC', ';')) {
        test = parseExpr();
      }
      eat('PUNC', ';', 'Expected ";" after for-loop condition.');

      let update = null;
      if (!at('PUNC', ')')) {
        update = parseExprListAsStmt();
      }
      eat('PUNC', ')', 'Expected ")" after for-loop header.');
      const body = parseSingleOrBlock();
      return AST.forStmt(t.line, init, test, update, body);
    }

    if (t.type === 'IDENT' && t.value === 'return') {
      pos++;
      let val = null;
      if (!at('PUNC', ';')) {
        val = parseExpr();
      }
      eat('PUNC', ';', 'Expected ";" after return statement.');
      return AST.returnStmt(t.line, val);
    }

    if (t.type === 'IDENT' && t.value === 'break') {
      pos++;
      eat('PUNC', ';', 'Expected ";" after break.');
      return AST.breakStmt(t.line);
    }

    if (t.type === 'IDENT' && t.value === 'continue') {
      pos++;
      eat('PUNC', ';', 'Expected ";" after continue.');
      return AST.continueStmt(t.line);
    }

    const stmt = parseExprListAsStmt();
    eat('PUNC', ';', 'Expected ";" at end of statement.');
    return stmt;
  }

  function parseExprListAsStmt() {
    const items = [];
    do {
      const e = parseExpr();
      if (e.type === 'Assign') items.push(e);
      else items.push(AST.exprStmt(e.line, e));
    } while (match('PUNC', ','));
    return items.length === 1 ? items[0] : AST.block(items[0].line, items);
  }

  function parseExpr() {
    return parseAssign();
  }

  function parseAssign() {
    const left = parseTernary();
    const t = peek();
    if (t.type === 'OP' && ['=', '+=', '-=', '*=', '/=', '%='].includes(t.value)) {
      pos++;
      if (left.type !== 'Ident' && left.type !== 'IndexExpr') {
        throw new CustomCodeError(t.line, 'Left-hand side of assignment must be a variable or array element.', 'Syntax Error');
      }
      const right = parseAssign();
      return AST.assign(t.line, left, t.value, right);
    }
    return left;
  }

  function parseTernary() {
    let expr = parseOr();
    if (at('OP', '?')) {
      const qTok = eat('OP', '?');
      const consequent = parseExpr();
      eat('OP', ':', 'Expected ":" in ternary (? :) expression.');
      const alternate = parseTernary();
      return AST.ternaryExpr(qTok.line, expr, consequent, alternate);
    }
    return expr;
  }

  function parseOr() {
    let left = parseAnd();
    while (at('OP', '||')) {
      const op = eat('OP').value;
      left = AST.binaryExpr(left.line, op, left, parseAnd());
    }
    return left;
  }

  function parseAnd() {
    let left = parseEquality();
    while (at('OP', '&&')) {
      const op = eat('OP').value;
      left = AST.binaryExpr(left.line, op, left, parseEquality());
    }
    return left;
  }

  function parseEquality() {
    let left = parseRelational();
    while (at('OP', '==') || at('OP', '!=')) {
      const op = eat('OP').value;
      left = AST.binaryExpr(left.line, op, left, parseRelational());
    }
    return left;
  }

  function parseRelational() {
    let left = parseAdditive();
    while (at('OP', '<') || at('OP', '<=') || at('OP', '>') || at('OP', '>=')) {
      const op = eat('OP').value;
      left = AST.binaryExpr(left.line, op, left, parseAdditive());
    }
    return left;
  }

  function parseAdditive() {
    let left = parseMultiplicative();
    while (at('OP', '+') || at('OP', '-')) {
      const op = eat('OP').value;
      left = AST.binaryExpr(left.line, op, left, parseMultiplicative());
    }
    return left;
  }

  function parseMultiplicative() {
    let left = parseUnary();
    while (at('OP', '*') || at('OP', '/') || at('OP', '%')) {
      const op = eat('OP').value;
      left = AST.binaryExpr(left.line, op, left, parseUnary());
    }
    return left;
  }

  function parseUnary() {
    const t = peek();
    if (t.type === 'OP' && t.value === '*') {
      throw new CustomCodeError(t.line, 'Pointer dereference (*) is not supported. Use array indexing a[i] instead.', 'Unsupported Construct');
    }
    if (t.type === 'OP' && t.value === '&') {
      throw new CustomCodeError(t.line, 'Address-of operator (&) and pointers are not supported.', 'Unsupported Construct');
    }
    if (t.type === 'OP' && (t.value === '++' || t.value === '--')) {
      pos++;
      const arg = parseUnary();
      if (arg.type !== 'Ident' && arg.type !== 'IndexExpr') {
        throw new CustomCodeError(t.line, `Operator "${t.value}" requires a variable or array element.`, 'Syntax Error');
      }
      return AST.updateExpr(t.line, t.value, arg, true);
    }
    if (t.type === 'OP' && (t.value === '-' || t.value === '+' || t.value === '!')) {
      pos++;
      return AST.unaryExpr(t.line, t.value, parseUnary());
    }
    return parsePostfix();
  }

  function parsePostfix() {
    let expr = parsePrimary();
    for (;;) {
      if (match('PUNC', '[')) {
        const idx = parseExpr();
        eat('PUNC', ']', 'Expected "]" after array index.');
        expr = AST.indexExpr(expr.line, expr, idx);
      } else if (match('PUNC', '.')) {
        const prop = eat('IDENT', undefined, 'Expected property or method name after ".".').value;
        expr = AST.memberExpr(expr.line, expr, prop);
      } else if (match('PUNC', '(')) {
        const args = [];
        if (!at('PUNC', ')')) {
          do {
            args.push(parseExpr());
          } while (match('PUNC', ','));
        }
        eat('PUNC', ')', 'Expected ")" after function arguments.');
        const callee = flattenCallee(expr);
        if (!callee) {
          throw new CustomCodeError(expr.line, 'Invalid function call target.', 'Syntax Error');
        }
        expr = AST.callExpr(expr.line, callee, args);
      } else if (at('OP', '++') || at('OP', '--')) {
        const opTok = eat('OP');
        if (expr.type !== 'Ident' && expr.type !== 'IndexExpr') {
          throw new CustomCodeError(opTok.line, `Operator "${opTok.value}" requires a variable or array element.`, 'Syntax Error');
        }
        expr = AST.updateExpr(opTok.line, opTok.value, expr, false);
      } else {
        break;
      }
    }
    return expr;
  }

  function parsePrimary() {
    const t = peek();
    if (t.type === 'NUMBER' || t.type === 'BOOL') {
      pos++;
      return AST.literal(t.line, t.value);
    }
    if (t.type === 'STRING') {
      pos++;
      return AST.literal(t.line, t.value);
    }
    if (t.type === 'IDENT' && t.value === 'new') {
      pos++;
      const elemType = eat('IDENT', undefined, 'Expected array element type after "new".');
      if (!C_TYPES.has(elemType.value) || elemType.value === 'void') {
        throw new CustomCodeError(
          elemType.line,
          `Object instantiation "new ${elemType.value}" is not supported. Only primitive arrays like "new int[n]" are allowed.`,
          'Unsupported Construct'
        );
      }
      if (!at('PUNC', '[')) {
        throw new CustomCodeError(peek().line, `Expected "[" after "new ${elemType.value}".`, 'Syntax Error');
      }
      eat('PUNC', '[');
      const size = parseExpr();
      eat('PUNC', ']', 'Expected "]" after array size.');
      if (match('PUNC', '[')) {
        const columns = parseExpr();
        eat('PUNC', ']', 'Expected "]" after column count.');
        return AST.newArray(t.line, size, columns);
      }
      return AST.newArray(t.line, size);
    }
    if (t.type === 'IDENT') {
      if (C_CONTROL.has(t.value)) {
        throw new CustomCodeError(t.line, `Unexpected keyword "${t.value}" inside expression.`, 'Syntax Error');
      }
      pos++;
      return AST.ident(t.line, t.value);
    }
    if (match('PUNC', '(')) {
      const inner = parseExpr();
      eat('PUNC', ')', 'Expected ")" to close expression.');
      return inner;
    }
    const got = t.type === 'EOF' ? 'end of file' : `"${t.value}"`;
    throw new CustomCodeError(t.line, `Unexpected ${got} in expression.`, 'Syntax Error');
  }

  return parseTopLevel();
}

// ============================================================================
// Python Parser
// ============================================================================
function parsePython(tokens) {
  let pos = 0;
  const peek = (off = 0) => tokens[Math.min(pos + off, tokens.length - 1)];
  const at = (type, value) => {
    const t = peek();
    return t.type === type && (value === undefined || t.value === value);
  };
  const eat = (type, value, msg) => {
    const t = peek();
    if (!at(type, value)) {
      const got = t.type === 'EOF' ? 'end of file' : t.type === 'NEWLINE' ? 'end of line' : `"${t.value}"`;
      throw new CustomCodeError(t.line, msg || `Expected ${value ? `"${value}"` : type}, but found ${got}.`, 'Syntax Error');
    }
    pos++;
    return t;
  };
  const match = (type, value) => {
    if (at(type, value)) {
      pos++;
      return true;
    }
    return false;
  };

  function skipNewlines() {
    while (match('NEWLINE')) {}
  }

  function parseTopLevel() {
    const body = [];
    skipNewlines();
    while (!at('EOF')) {
      if (at('STRING') && peek(1).type === 'NEWLINE') {
        pos += 2; // ignore module docstring
        skipNewlines();
        continue;
      }
      body.push(parseStmt());
      skipNewlines();
    }
    return AST.program(body);
  }

  function parseSuite(headerLine) {
    eat('OP', ':', `Expected ":" at the end of header on line ${headerLine}.`);
    if (match('NEWLINE')) {
      skipNewlines();
      eat('INDENT', undefined, `Expected an indented block after line ${headerLine}.`);
      const stmts = [];
      skipNewlines();
      while (!at('DEDENT') && !at('EOF')) {
        if (at('STRING') && peek(1).type === 'NEWLINE') {
          pos += 2; // ignore docstring
          skipNewlines();
          continue;
        }
        stmts.push(parseStmt());
        skipNewlines();
      }
      eat('DEDENT', undefined, 'Expected dedent to close block.');
      return AST.block(headerLine, stmts);
    }
    // Single-line suite: if x < 0: return -1
    const single = parseSimpleStmt();
    return AST.block(headerLine, [single]);
  }

  function parseStmt() {
    const t = peek();
    if (t.type === 'IDENT' && t.value === 'def') {
      pos++;
      const nameTok = eat('IDENT', undefined, 'Expected function name after "def".');
      eat('PUNC', '(', 'Expected "(" after function name.');
      const params = [];
      if (!at('PUNC', ')')) {
        do {
          const pName = eat('IDENT', undefined, 'Expected parameter name.');
          params.push({ name: pName.value, isArray: false, is2D: false });
        } while (match('PUNC', ','));
      }
      eat('PUNC', ')', 'Expected ")" after parameters.');
      const body = parseSuite(t.line);
      return AST.funcDecl(t.line, nameTok.value, params, body);
    }

    if (t.type === 'IDENT' && t.value === 'if') {
      return parseIf(false);
    }

    if (t.type === 'IDENT' && t.value === 'while') {
      pos++;
      const test = parseExpr();
      const body = parseSuite(t.line);
      return AST.whileStmt(t.line, test, body);
    }

    if (t.type === 'IDENT' && t.value === 'for') {
      pos++;
      const varTok = eat('IDENT', undefined, 'Expected loop variable after "for".');
      eat('IDENT', 'in', 'Expected "in" in for loop.');
      if (at('IDENT', 'range') && peek(1).type === 'PUNC' && peek(1).value === '(') {
        pos += 2;
        const rangeArgs = [];
        if (!at('PUNC', ')')) {
          do {
            rangeArgs.push(parseExpr());
          } while (match('PUNC', ','));
        }
        eat('PUNC', ')', 'Expected ")" after range(...) arguments.');
        if (rangeArgs.length < 1 || rangeArgs.length > 3) {
          throw new CustomCodeError(t.line, 'range() requires 1 to 3 integer arguments.', 'Syntax Error');
        }
        const body = parseSuite(t.line);
        return AST.rangeForStmt(t.line, varTok.value, rangeArgs, body);
      }
      const iterable = parseExpr();
      const body = parseSuite(t.line);
      return AST.forEachStmt(t.line, varTok.value, iterable, body);
    }

    return parseSimpleStmt();
  }

  function parseIf(isElif) {
    const kw = eat('IDENT', isElif ? 'elif' : 'if');
    const test = parseExpr();
    const consequent = parseSuite(kw.line);
    skipNewlines();
    let alternate = null;
    if (at('IDENT', 'elif')) {
      alternate = parseIf(true);
    } else if (at('IDENT', 'else')) {
      const elseTok = eat('IDENT', 'else');
      alternate = parseSuite(elseTok.line);
    }
    return AST.ifStmt(kw.line, test, consequent, alternate);
  }

  function parseSimpleStmt() {
    const t = peek();
    if (t.type === 'IDENT' && t.value === 'return') {
      pos++;
      let val = null;
      if (!at('NEWLINE') && !at('EOF') && !at('PUNC', ';')) {
        val = parseExpr();
      }
      endSimpleStmt();
      return AST.returnStmt(t.line, val);
    }
    if (t.type === 'IDENT' && t.value === 'break') {
      pos++;
      endSimpleStmt();
      return AST.breakStmt(t.line);
    }
    if (t.type === 'IDENT' && t.value === 'continue') {
      pos++;
      endSimpleStmt();
      return AST.continueStmt(t.line);
    }
    if (t.type === 'IDENT' && t.value === 'pass') {
      pos++;
      endSimpleStmt();
      return AST.block(t.line, []);
    }

    const first = parseExpr();
    if (match('PUNC', ',')) {
      const targets = [first];
      do {
        targets.push(parseExpr());
      } while (match('PUNC', ','));
      const eqTok = eat('OP', '=', 'Expected "=" for tuple assignment or swap.');
      const values = [parseExpr()];
      while (match('PUNC', ',')) {
        values.push(parseExpr());
      }
      endSimpleStmt();
      if (targets.length !== values.length) {
        throw new CustomCodeError(
          eqTok.line,
          `Tuple assignment mismatch: ${targets.length} target(s) on the left, but ${values.length} value(s) on the right.`,
          'Syntax Error'
        );
      }
      for (const trg of targets) {
        if (trg.type !== 'Ident' && trg.type !== 'IndexExpr') {
          throw new CustomCodeError(eqTok.line, 'Invalid assignment target on left side of "=".', 'Syntax Error');
        }
      }
      if (targets.length === 2) {
        return AST.swap(eqTok.line, targets[0], targets[1], values[0], values[1]);
      }
      return AST.tupleAssign(eqTok.line, targets, values);
    }

    const opTok = peek();
    if (opTok.type === 'OP' && ['=', '+=', '-=', '*=', '/=', '//=', '%='].includes(opTok.value)) {
      pos++;
      if (first.type !== 'Ident' && first.type !== 'IndexExpr') {
        throw new CustomCodeError(opTok.line, 'Left-hand side of assignment must be a variable or list element.', 'Syntax Error');
      }
      const val = parseExpr();
      endSimpleStmt();
      return AST.assign(opTok.line, first, opTok.value, val);
    }

    endSimpleStmt();
    return AST.exprStmt(first.line, first);
  }

  function endSimpleStmt() {
    if (match('PUNC', ';') || match('NEWLINE') || at('DEDENT') || at('EOF')) return;
    const t = peek();
    throw new CustomCodeError(t.line, `Unexpected "${t.value}" at end of line.`, 'Syntax Error');
  }

  function parseExpr() {
    return parseTernary();
  }

  function parseTernary() {
    const body = parseOr();
    if (at('IDENT', 'if')) {
      const ifTok = eat('IDENT', 'if');
      const test = parseOr();
      eat('IDENT', 'else', 'Expected "else" in Python conditional expression (a if cond else b).');
      const alternate = parseTernary();
      return AST.ternaryExpr(ifTok.line, test, body, alternate);
    }
    return body;
  }

  function parseOr() {
    let left = parseAnd();
    while (at('IDENT', 'or')) {
      const op = eat('IDENT').value;
      left = AST.binaryExpr(left.line, op, left, parseAnd());
    }
    return left;
  }

  function parseAnd() {
    let left = parseNot();
    while (at('IDENT', 'and')) {
      const op = eat('IDENT').value;
      left = AST.binaryExpr(left.line, op, left, parseNot());
    }
    return left;
  }

  function parseNot() {
    if (at('IDENT', 'not')) {
      const t = eat('IDENT');
      return AST.unaryExpr(t.line, 'not', parseNot());
    }
    return parseComparison();
  }

  function isCompOp() {
    const t = peek();
    return t.type === 'OP' && ['==', '!=', '<', '<=', '>', '>='].includes(t.value);
  }

  function parseComparison() {
    let left = parseAdditive();
    if (!isCompOp()) return left;
    const ops = [];
    const parts = [left];
    while (isCompOp()) {
      ops.push(eat('OP').value);
      parts.push(parseAdditive());
    }
    let combined = AST.binaryExpr(parts[0].line, ops[0], parts[0], parts[1]);
    for (let k = 1; k < ops.length; k++) {
      const nextCmp = AST.binaryExpr(parts[k].line, ops[k], parts[k], parts[k + 1]);
      combined = AST.binaryExpr(parts[k].line, 'and', combined, nextCmp);
    }
    return combined;
  }

  function parseAdditive() {
    let left = parseMultiplicative();
    while (at('OP', '+') || at('OP', '-')) {
      const op = eat('OP').value;
      left = AST.binaryExpr(left.line, op, left, parseMultiplicative());
    }
    return left;
  }

  function parseMultiplicative() {
    let left = parseUnary();
    while (at('OP', '*') || at('OP', '/') || at('OP', '//') || at('OP', '%')) {
      const op = eat('OP').value;
      // Support [0] * n list allocation idiom
      if (op === '*' && left.type === 'ArrayLiteral' && left.elements.length === 1) {
        const sizeExpr = parseUnary();
        left = AST.newArray(left.line, sizeExpr);
        continue;
      }
      left = AST.binaryExpr(left.line, op, left, parseUnary());
    }
    return left;
  }

  function parseUnary() {
    const t = peek();
    if (t.type === 'OP' && (t.value === '-' || t.value === '+')) {
      pos++;
      return AST.unaryExpr(t.line, t.value, parseUnary());
    }
    return parsePostfix();
  }

  function parsePostfix() {
    let expr = parsePrimary();
    for (;;) {
      if (match('PUNC', '[')) {
        if (at('OP', ':')) {
          throw new CustomCodeError(peek().line, 'List slicing (a[l:r]) is not supported. Use explicit loop indices instead.', 'Unsupported Construct');
        }
        const idx = parseExpr();
        if (at('OP', ':')) {
          throw new CustomCodeError(peek().line, 'List slicing (a[l:r]) is not supported. Use explicit loop indices instead.', 'Unsupported Construct');
        }
        eat('PUNC', ']', 'Expected "]" after list index.');
        expr = AST.indexExpr(expr.line, expr, idx);
      } else if (match('PUNC', '.')) {
        const prop = eat('IDENT', undefined, 'Expected attribute or method name after ".".').value;
        expr = AST.memberExpr(expr.line, expr, prop);
      } else if (match('PUNC', '(')) {
        const args = [];
        if (!at('PUNC', ')')) {
          do {
            args.push(parseExpr());
          } while (match('PUNC', ','));
        }
        eat('PUNC', ')', 'Expected ")" after arguments.');
        const callee = flattenCallee(expr);
        if (!callee) {
          throw new CustomCodeError(expr.line, 'Invalid function call target.', 'Syntax Error');
        }
        expr = AST.callExpr(expr.line, callee, args);
      } else {
        break;
      }
    }
    return expr;
  }

  function parsePrimary() {
    const t = peek();
    if (t.type === 'NUMBER' || t.type === 'BOOL') {
      pos++;
      return AST.literal(t.line, t.value);
    }
    if (t.type === 'IDENT' && t.value === 'None') {
      pos++;
      return AST.literal(t.line, null);
    }
    if (t.type === 'STRING') {
      pos++;
      return AST.literal(t.line, t.value);
    }
    if (match('PUNC', '[')) {
      const elements = [];
      if (!at('PUNC', ']')) {
        do {
          elements.push(parseExpr());
        } while (match('PUNC', ','));
      }
      eat('PUNC', ']', 'Expected "]" to close list literal.');
      return AST.arrayLiteral(t.line, elements);
    }
    if (t.type === 'IDENT') {
      pos++;
      return AST.ident(t.line, t.value);
    }
    if (match('PUNC', '(')) {
      const inner = parseExpr();
      eat('PUNC', ')', 'Expected ")" to close expression.');
      return inner;
    }
    const got = t.type === 'EOF' ? 'end of file' : t.type === 'NEWLINE' ? 'end of line' : `"${t.value}"`;
    throw new CustomCodeError(t.line, `Unexpected ${got} in expression.`, 'Syntax Error');
  }

  return parseTopLevel();
}
