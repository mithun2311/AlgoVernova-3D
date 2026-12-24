const OP_LABELS = {
  '%': 'Remainder',
  '/': 'Division',
  '+': 'Addition',
  '-': 'Subtraction',
  '*': 'Multiplication',
};
const OP_SYMBOLS = { '/': '÷', '//': '÷', '*': '×', '-': '−' };

function Digits({ value, tail = false }) {
  const chars = String(value).split('');
  return (
    <span className="digit-strip" role="img" aria-label={String(value)}>
      {chars.map((char, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={/\d/.test(char) ? 'digit-tile' + (tail && i === chars.length - 1 ? ' digit-picked' : '') : 'digit-sign'}
        >
          {char === '-' ? '−' : char}
        </span>
      ))}
    </span>
  );
}

export function formatCalculation({ left, right, operator, result }) {
  return `${left} ${operator === '//' ? '//' : OP_SYMBOLS[operator] || operator} ${right} = ${result}`;
}

function Calculation({ operation }) {
  const { left, right, operator, result, integerDivision } = operation;
  const digitOperation = operator === '%' && right === 10 && Number.isSafeInteger(left) && result === left % 10;
  const quotient = operator === '%' ? Math.round((left - result) / right) : result;
  const remainder = operator === '%' ? result : left - quotient * right;
  const showSplit = (integerDivision || operator === '%') && [left, right, quotient, remainder, quotient * right].every(Number.isSafeInteger);

  return (
    <li className="calculation">
      <div className="trace-label">
        {digitOperation ? 'Take the last digit' : integerDivision ? 'Integer division' : OP_LABELS[operator]}
      </div>
      <div className="calculation-line">
        <Digits value={left} tail={digitOperation} />
        <span className="calculation-symbol">{OP_SYMBOLS[operator] || operator}</span>
        <Digits value={right} />
        <span>=</span>
        <span className="calculation-result"><Digits value={result} /></span>
      </div>
      {showSplit && (
        <div className="division-split">
          <span>{left} = {quotient} × {right < 0 ? `(${right})` : right} {remainder < 0 ? '−' : '+'} {Math.abs(remainder)}</span>
          <span>Quotient <strong>{quotient}</strong></span>
          <span>Remainder <strong>{remainder}</strong></span>
        </div>
      )}
    </li>
  );
}

export default function NumberTrace({ step, prev, digitMode = false }) {
  const { input, result } = step.number;
  const values = Object.entries(step.vars).filter(([, value]) => Number.isFinite(value));
  const friendly = name => digitMode && ({n:'Remaining number', d:'Extracted digit', digit:'Extracted digit', rev:'Reversed number', reversed:'Reversed number', reversed_number:'Reversed number', sum:'Digit sum', total:'Running total', sign:'Sign'})[name];
  if (result !== undefined) values.push(['Returned value', result]);

  return (
    <div className="number-trace">
      <div className="number-trace-input">
        <span className="trace-label">Original input</span>
        <Digits value={input} />
      </div>
      {values.length > 0 && (
        <dl className="number-registers">
          {values.map(([name, value]) => (
            <div key={name} className={Object.is(prev?.vars?.[name], value) ? '' : 'number-changed'}>
              <dt>{friendly(name) || name}{friendly(name) && <code> · {name}</code>}</dt>
              <dd>{typeof value === 'number' ? <Digits value={value} /> : String(value)}</dd>
            </div>
          ))}
        </dl>
      )}
      {(step.arithmetic || []).length > 0 && (
        <ol className="calculation-list" aria-label="Calculations on this line">
          {step.arithmetic.map((operation, i) => <Calculation operation={operation} key={i} />)}
        </ol>
      )}
    </div>
  );
}
