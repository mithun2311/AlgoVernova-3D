// Browser-safe tokenizer for C, Java, and Python with exact 1-based line tracking.
import { CustomCodeError } from './ast.js';

const UNSUPPORTED_C_JAVA = new Map([
  ['class', 'Classes are not supported in Custom Code mode. Write standalone functions using ints and arrays.'],
  ['struct', 'Structs are not supported. Use primitive ints and integer arrays instead.'],
  ['interface', 'Interfaces are not supported. Write standalone functions using ints and arrays.'],
  ['enum', 'Enums are not supported. Use integer constants instead.'],
  ['union', 'Unions are not supported. Use integer variables instead.'],
  ['double', 'Floating-point type "double" is not supported. Use whole integers (int / long) instead.'],
  ['float', 'Floating-point type "float" is not supported. Use whole integers (int / long) instead.'],
  ['char', 'Character type "char" is not supported. Use whole integers (int) instead.'],
  ['String', 'Strings are not supported in Custom Code mode. Use integer values or integer arrays.'],
  ['malloc', 'Dynamic memory allocation ("malloc") is not supported. Declare a sized array like int tmp[20] or new int[n].'],
  ['calloc', 'Dynamic memory allocation ("calloc") is not supported. Declare a sized array instead.'],
  ['realloc', 'Dynamic memory reallocation ("realloc") is not supported.'],
  ['free', 'Manual memory management ("free") is not supported.'],
  ['sizeof', 'Operator "sizeof" is not supported. Pass array length n or use a.length.'],
  ['typedef', 'Type aliases ("typedef") are not supported.'],
  ['switch', 'Statement "switch" is not supported. Use if / else if / else instead.'],
  ['case', 'Statement "case" is not supported. Use if / else if / else instead.'],
  ['do', 'Loop "do ... while" is not supported. Use while or for instead.'],
  ['goto', 'Statement "goto" is not supported.'],
  ['try', 'Exception handling ("try") is not supported.'],
  ['catch', 'Exception handling ("catch") is not supported.'],
  ['throw', 'Exceptions ("throw") are not supported.'],
  ['throws', 'Exception specifications ("throws") are not supported.'],
  ['import', 'Import statements are not supported. Built-in helpers (min, max, abs) work automatically.'],
  ['package', 'Package declarations are not supported.'],
  ['namespace', 'Namespaces are not supported.'],
  ['using', '"using" directives are not supported.'],
]);

const UNSUPPORTED_PY = new Map([
  ['class', 'Classes are not supported in Custom Code mode. Write standalone functions using ints and lists.'],
  ['import', 'Import statements are not supported. Built-in helpers (len, range, min, max, abs) work automatically.'],
  ['from', 'Import statements ("from ... import") are not supported.'],
  ['try', 'Exception handling ("try") is not supported.'],
  ['except', 'Exception handling ("except") is not supported.'],
  ['finally', 'Exception handling ("finally") is not supported.'],
  ['raise', 'Raising exceptions ("raise") is not supported.'],
  ['with', 'Context managers ("with") are not supported.'],
  ['lambda', 'Lambda expressions are not supported. Define a regular function with def instead.'],
  ['yield', 'Generators ("yield") are not supported. Use return instead.'],
  ['async', 'Async functions are not supported.'],
  ['await', 'Await expressions are not supported.'],
  ['global', '"global" declarations are not supported. Pass variables as function parameters instead.'],
  ['nonlocal', '"nonlocal" declarations are not supported.'],
  ['del', '"del" statements are not supported.'],
]);

const TWO_CHAR_OPS = new Set([
  '==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '%=', '//',
]);

const SINGLE_OPS = new Set(['+', '-', '*', '/', '%', '=', '<', '>', '!', '&', '|', '?', ':']);
const PUNCS = new Set([';', ',', '.', '(', ')', '[', ']', '{', '}']);

export function tokenize(source, lang) {
  const src = String(source == null ? '' : source);
  const tokens = [];
  let i = 0;
  let line = 1;
  let col = 1;
  let parenDepth = 0;
  let atLineStart = true;
  let lineHasTokens = false;
  const indentStack = [0];

  const push = (type, value, l = line, c = col) => {
    tokens.push({ type, value, line: l, col: c });
    lineHasTokens = true;
  };

  while (i < src.length) {
    // Handle Python indentation at the start of each physical line
    if (lang === 'py' && atLineStart) {
      let spaces = 0;
      const startCol = col;
      while (i < src.length && (src[i] === ' ' || src[i] === '\t')) {
        if (src[i] === '\t') {
          throw new CustomCodeError(line, 'Tabs are not supported for Python indentation. Use spaces (e.g. 4 spaces).', 'Syntax Error');
        }
        spaces++;
        i++;
        col++;
      }
      // Blank line or comment-only line: ignore indentation
      if (i >= src.length || src[i] === '\n' || src[i] === '\r' || src[i] === '#') {
        atLineStart = false;
        continue;
      }
      if (parenDepth === 0) {
        const prev = indentStack[indentStack.length - 1];
        if (spaces > prev) {
          indentStack.push(spaces);
          tokens.push({ type: 'INDENT', value: spaces, line, col: startCol });
        } else if (spaces < prev) {
          while (indentStack.length > 1 && indentStack[indentStack.length - 1] > spaces) {
            indentStack.pop();
            tokens.push({ type: 'DEDENT', value: spaces, line, col: startCol });
          }
          if (indentStack[indentStack.length - 1] !== spaces) {
            throw new CustomCodeError(line, 'Inconsistent indentation (does not match any outer block level).', 'Syntax Error');
          }
        }
      }
      atLineStart = false;
    }

    const ch = src[i];

    // Newlines
    if (ch === '\r') {
      i++;
      continue;
    }
    if (ch === '\n') {
      if (lang === 'py' && parenDepth === 0 && lineHasTokens) {
        tokens.push({ type: 'NEWLINE', value: '\n', line, col });
      }
      i++;
      line++;
      col = 1;
      atLineStart = true;
      lineHasTokens = false;
      continue;
    }

    // Horizontal whitespace
    if (ch === ' ' || ch === '\t') {
      i++;
      col++;
      continue;
    }

    // Comments and preprocessor directives
    if (lang === 'py' && ch === '#') {
      while (i < src.length && src[i] !== '\n') {
        i++;
        col++;
      }
      continue;
    }
    if ((lang === 'c' || lang === 'java') && ch === '#') {
      throw new CustomCodeError(
        line,
        'Preprocessor directives (#include / #define) are not supported. Write your function directly using ints and arrays.',
        'Unsupported Construct'
      );
    }
    if ((lang === 'c' || lang === 'java') && ch === '/' && src[i + 1] === '/') {
      while (i < src.length && src[i] !== '\n') {
        i++;
        col++;
      }
      continue;
    }
    if ((lang === 'c' || lang === 'java') && ch === '/' && src[i + 1] === '*') {
      const startLine = line;
      i += 2;
      col += 2;
      let closed = false;
      while (i < src.length) {
        if (src[i] === '*' && src[i + 1] === '/') {
          i += 2;
          col += 2;
          closed = true;
          break;
        }
        if (src[i] === '\n') {
          line++;
          col = 1;
        } else {
          col++;
        }
        i++;
      }
      if (!closed) {
        throw new CustomCodeError(startLine, 'Unterminated block comment (/* ... */).', 'Syntax Error');
      }
      continue;
    }

    // Pointer arrow operator ->
    if ((lang === 'c' || lang === 'java') && ch === '-' && src[i + 1] === '>') {
      throw new CustomCodeError(line, 'Pointer arrow operator (->) is not supported. Use array indexing a[i] instead.', 'Unsupported Construct');
    }

    // Power operator **
    if (ch === '*' && src[i + 1] === '*') {
      throw new CustomCodeError(line, 'Exponentiation operator (**) is not supported. Multiply explicitly or use a loop.', 'Unsupported Construct');
    }

    // Strings & char literals
    if (ch === '"' || ch === "'") {
      const quote = ch;
      const startLine = line;
      const startCol = col;
      // Triple-quoted Python string/docstring
      if (lang === 'py' && src[i + 1] === quote && src[i + 2] === quote) {
        i += 3;
        col += 3;
        let val = '';
        let closed = false;
        while (i < src.length) {
          if (src[i] === quote && src[i + 1] === quote && src[i + 2] === quote) {
            i += 3;
            col += 3;
            closed = true;
            break;
          }
          if (src[i] === '\n') {
            line++;
            col = 1;
          } else {
            col++;
          }
          val += src[i++];
        }
        if (!closed) throw new CustomCodeError(startLine, 'Unterminated triple-quoted string.', 'Syntax Error');
        push('STRING', val, startLine, startCol);
        continue;
      }
      i++;
      col++;
      let val = '';
      let closed = false;
      while (i < src.length && src[i] !== '\n') {
        if (src[i] === '\\' && i + 1 < src.length) {
          const escape = src[i + 1];
          val += ({ n: '\n', r: '\r', t: '\t' })[escape] ?? escape;
          i += 2;
          col += 2;
          continue;
        }
        if (src[i] === quote) {
          i++;
          col++;
          closed = true;
          break;
        }
        val += src[i++];
        col++;
      }
      if (!closed) {
        throw new CustomCodeError(startLine, 'Unterminated string literal.', 'Syntax Error');
      }
      push('STRING', val, startLine, startCol);
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch)) {
      const startCol = col;
      let numStr = '';
      while (i < src.length && /[0-9]/.test(src[i])) {
        numStr += src[i++];
        col++;
      }
      if (src[i] === '.' && /[0-9]/.test(src[i + 1] || '')) {
        if(lang!=='py')throw new CustomCodeError(line, 'Floating-point numbers are not supported for C/Java in this visual interpreter.', 'Unsupported Construct');
        numStr+=src[i++];col++;
        while(i<src.length&&/[0-9]/.test(src[i])){numStr+=src[i++];col++;}
      }
      const value=Number(numStr);
      if(!Number.isFinite(value)||Number.isInteger(value)&&!Number.isSafeInteger(value))throw new CustomCodeError(line,'Number exceeds safe numeric precision in this interpreter.','Runtime Error');
      push('NUMBER', value, line, startCol);
      continue;
    }

    // Identifiers and keywords
    if (/[A-Za-z_]/.test(ch)) {
      const startCol = col;
      let word = '';
      while (i < src.length && /[A-Za-z0-9_]/.test(src[i])) {
        word += src[i++];
        col++;
      }
      if (lang === 'py') {
        if (UNSUPPORTED_PY.has(word)) {
          throw new CustomCodeError(line, UNSUPPORTED_PY.get(word), 'Unsupported Construct');
        }
        if (word === 'True' || word === 'False') {
          push('BOOL', word === 'True', line, startCol);
        } else {
          push('IDENT', word, line, startCol);
        }
      } else {
        if (UNSUPPORTED_C_JAVA.has(word) && !(lang === 'java' && ['class', 'String'].includes(word))) {
          throw new CustomCodeError(line, UNSUPPORTED_C_JAVA.get(word), 'Unsupported Construct');
        }
        if (word === 'true' || word === 'false') {
          push('BOOL', word === 'true', line, startCol);
        } else {
          push('IDENT', word, line, startCol);
        }
      }
      continue;
    }

    if (lang === 'py' && src.startsWith('//=', i)) {
      push('OP', '//=', line, col);
      i += 3;
      col += 3;
      continue;
    }

    // Two-character operators
    const two = src.slice(i, i + 2);
    if (TWO_CHAR_OPS.has(two)) {
      push('OP', two, line, col);
      i += 2;
      col += 2;
      continue;
    }

    // Single-character operators
    if (SINGLE_OPS.has(ch)) {
      push('OP', ch, line, col);
      i++;
      col++;
      continue;
    }

    // Punctuation
    if (PUNCS.has(ch)) {
      if (ch === '(' || ch === '[' || ch === '{') parenDepth++;
      if (ch === ')' || ch === ']' || ch === '}') parenDepth = Math.max(0, parenDepth - 1);
      push('PUNC', ch, line, col);
      i++;
      col++;
      continue;
    }

    throw new CustomCodeError(line, `Unexpected character "${ch}".`, 'Syntax Error');
  }

  if (lang === 'py') {
    if (lineHasTokens) {
      tokens.push({ type: 'NEWLINE', value: '\n', line, col });
    }
    while (indentStack.length > 1) {
      indentStack.pop();
      tokens.push({ type: 'DEDENT', value: 0, line, col });
    }
  }

  tokens.push({ type: 'EOF', value: null, line, col });
  return tokens;
}
