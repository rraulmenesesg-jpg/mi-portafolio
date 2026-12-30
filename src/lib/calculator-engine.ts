export type AngleMode = 'DEG' | 'RAD' | 'GRAD';

export interface EvaluateOptions {
  angleMode?: AngleMode;
  ans?: number;
}

export type EvalResult =
  | { ok: true; value: number; formatted: string }
  | { ok: false; error: string };

type Token =
  | { type: 'number'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' };

const FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'sinh',
  'cosh',
  'tanh',
  'asinh',
  'acosh',
  'atanh',
  'ln',
  'log',
  'log2',
  'exp',
  'sqrt',
  'cbrt',
  'abs',
]);

const CONSTANTS = new Set(['pi', 'π', 'e', 'ans']);

const PRECEDENCE: Record<string, number> = {
  '+': 1,
  '-': 1,
  '*': 2,
  '/': 2,
  mod: 2,
  'u+': 3,
  'u-': 3,
  '^': 4,
  yroot: 4,
  '!': 5,
  '%': 5,
};

const RIGHT_ASSOC = new Set(['^', 'yroot', 'u+', 'u-']);

function toRadians(value: number, mode: AngleMode): number {
  if (mode === 'DEG') return (value * Math.PI) / 180;
  if (mode === 'GRAD') return (value * Math.PI) / 200;
  return value;
}

function fromRadians(radians: number, mode: AngleMode): number {
  if (mode === 'DEG') return (radians * 180) / Math.PI;
  if (mode === 'GRAD') return (radians * 200) / Math.PI;
  return radians;
}

function snapNearZero(value: number): number {
  return Math.abs(value) < 1e-12 ? 0 : value;
}

function normalizePrecision(value: number): number {
  if (!Number.isFinite(value)) return value;
  if (Math.abs(value) < 1e-14) return 0;
  return Number(value.toPrecision(14));
}

function factorial(n: number): number {
  if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) {
    throw new Error('Factorial requiere entero >= 0');
  }
  if (n > 170) {
    throw new Error('Resultado fuera de rango');
  }
  let acc = 1;
  for (let i = 2; i <= n; i += 1) {
    acc *= i;
  }
  return acc;
}

function endsValueToken(token: Token | undefined): boolean {
  if (!token) return false;
  if (token.type === 'number' || token.type === 'rparen') return true;
  if (token.type === 'ident' && CONSTANTS.has(token.value.toLowerCase())) return true;
  if (token.type === 'op' && (token.value === '!' || token.value === '%')) return true;
  return false;
}

function tokenize(rawInput: string): Token[] {
  const input = rawInput
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/√/g, 'sqrt')
    .replace(/∛/g, 'cbrt')
    .replace(/ʸ√/g, ' yroot ')
    .replace(/π/g, 'pi')
    .trim();

  if (!input) {
    throw new Error('Ingresa una operación');
  }

  const rawTokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let seenDot = false;
      while (i < input.length && /[0-9.]/.test(input[i])) {
        if (input[i] === '.') {
          if (seenDot) throw new Error('Número mal formado');
          seenDot = true;
        }
        numStr += input[i];
        i += 1;
      }
      if (numStr === '.') {
        throw new Error('Número incompleto');
      }

      // Parse scientific notation (e.g. 2e5, 1.5e-4, 3E+2) only when followed by an exponent integer
      if (i < input.length && (input[i] === 'e' || input[i] === 'E')) {
        let expIdx = i + 1;
        if (expIdx < input.length && (input[expIdx] === '+' || input[expIdx] === '-')) {
          expIdx += 1;
        }
        if (expIdx < input.length && /[0-9]/.test(input[expIdx])) {
          let expEnd = expIdx;
          while (expEnd < input.length && /[0-9]/.test(input[expEnd])) {
            expEnd += 1;
          }
          numStr += input.slice(i, expEnd);
          i = expEnd;
        }
      }

      const parsed = Number(numStr);
      if (!Number.isFinite(parsed)) {
        throw new Error('Número fuera de rango');
      }
      rawTokens.push({ type: 'number', value: parsed });
      continue;
    }

    if (/[a-zA-Z]/.test(ch)) {
      let ident = '';
      while (i < input.length && /[a-zA-Z0-9]/.test(input[i])) {
        ident += input[i];
        i += 1;
      }
      const lower = ident.toLowerCase();
      if (lower === 'mod' || lower === 'yroot') {
        rawTokens.push({ type: 'op', value: lower });
      } else if (FUNCTIONS.has(lower) || CONSTANTS.has(lower)) {
        rawTokens.push({ type: 'ident', value: lower });
      } else {
        throw new Error(`Símbolo no reconocido: ${ident}`);
      }
      continue;
    }

    if (ch === '(') {
      rawTokens.push({ type: 'lparen' });
      i += 1;
      continue;
    }

    if (ch === ')') {
      rawTokens.push({ type: 'rparen' });
      i += 1;
      continue;
    }

    if ('+-*/^!%'.includes(ch)) {
      rawTokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }

    throw new Error(`Carácter no válido: ${ch}`);
  }

  // Insert implicit multiplication (e.g., 2pi, 2(3+1), (1+2)(3+4), 2sin(30))
  const out: Token[] = [];
  for (const tok of rawTokens) {
    const prev = out[out.length - 1];
    const startsFactor =
      tok.type === 'number' || tok.type === 'lparen' || tok.type === 'ident';
    if (startsFactor && endsValueToken(prev)) {
      out.push({ type: 'op', value: '*' });
    }
    out.push(tok);
  }

  return out;
}

function toRpn(tokens: Token[]): Token[] {
  const output: Token[] = [];
  const stack: Token[] = [];

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    const prev = i > 0 ? tokens[i - 1] : undefined;

    if (tok.type === 'number') {
      output.push(tok);
      continue;
    }

    if (tok.type === 'ident') {
      if (CONSTANTS.has(tok.value)) {
        output.push(tok);
      } else {
        stack.push(tok);
      }
      continue;
    }

    if (tok.type === 'lparen') {
      stack.push(tok);
      continue;
    }

    if (tok.type === 'rparen') {
      let foundOpen = false;
      while (stack.length > 0) {
        const top = stack.pop()!;
        if (top.type === 'lparen') {
          foundOpen = true;
          break;
        }
        output.push(top);
      }
      if (!foundOpen) {
        throw new Error('Paréntesis desbalanceados');
      }
      if (stack.length > 0 && stack[stack.length - 1].type === 'ident') {
        output.push(stack.pop()!);
      }
      continue;
    }

    if (tok.type === 'op') {
      let opVal = tok.value;
      const expectsUnary =
        !prev ||
        prev.type === 'lparen' ||
        (prev.type === 'op' && prev.value !== '!' && prev.value !== '%');

      if ((opVal === '+' || opVal === '-') && expectsUnary) {
        opVal = opVal === '-' ? 'u-' : 'u+';
      }

      const opPrec = PRECEDENCE[opVal];
      const isRight = RIGHT_ASSOC.has(opVal);

      while (stack.length > 0) {
        const top = stack[stack.length - 1];
        if (top.type === 'op') {
          const topPrec = PRECEDENCE[top.value];
          if ((!isRight && topPrec >= opPrec) || (isRight && topPrec > opPrec)) {
            output.push(stack.pop()!);
            continue;
          }
        } else if (top.type === 'ident' && FUNCTIONS.has(top.value)) {
          output.push(stack.pop()!);
          continue;
        }
        break;
      }

      stack.push({ type: 'op', value: opVal });
    }
  }

  while (stack.length > 0) {
    const top = stack.pop()!;
    if (top.type === 'lparen' || top.type === 'rparen') {
      throw new Error('Paréntesis sin cerrar');
    }
    output.push(top);
  }

  return output;
}

function applyFunction(fn: string, x: number, mode: AngleMode): number {
  switch (fn) {
    case 'sin':
      return snapNearZero(Math.sin(toRadians(x, mode)));
    case 'cos':
      return snapNearZero(Math.cos(toRadians(x, mode)));
    case 'tan': {
      const rad = toRadians(x, mode);
      const cosVal = Math.cos(rad);
      if (Math.abs(cosVal) < 1e-12) {
        throw new Error('Tangente indefinida en este ángulo');
      }
      return snapNearZero(Math.sin(rad) / cosVal);
    }
    case 'asin': {
      if (x < -1 || x > 1) throw new Error('Dominio de asin: [-1, 1]');
      return snapNearZero(fromRadians(Math.asin(x), mode));
    }
    case 'acos': {
      if (x < -1 || x > 1) throw new Error('Dominio de acos: [-1, 1]');
      return snapNearZero(fromRadians(Math.acos(x), mode));
    }
    case 'atan':
      return snapNearZero(fromRadians(Math.atan(x), mode));
    case 'sinh':
      return Math.sinh(x);
    case 'cosh':
      return Math.cosh(x);
    case 'tanh':
      return Math.tanh(x);
    case 'asinh':
      return Math.asinh(x);
    case 'acosh': {
      if (x < 1) throw new Error('Dominio de acosh: x >= 1');
      return Math.acosh(x);
    }
    case 'atanh': {
      if (x <= -1 || x >= 1) throw new Error('Dominio de atanh: (-1, 1)');
      return Math.atanh(x);
    }
    case 'ln': {
      if (x <= 0) throw new Error('Logaritmo requiere valor > 0');
      return Math.log(x);
    }
    case 'log': {
      if (x <= 0) throw new Error('Logaritmo requiere valor > 0');
      return Math.log10(x);
    }
    case 'log2': {
      if (x <= 0) throw new Error('Logaritmo requiere valor > 0');
      return Math.log2(x);
    }
    case 'exp':
      return Math.exp(x);
    case 'sqrt': {
      if (x < 0) throw new Error('Raíz par de número negativo');
      return Math.sqrt(x);
    }
    case 'cbrt':
      return Math.cbrt(x);
    case 'abs':
      return Math.abs(x);
    default:
      throw new Error(`Función desconocida: ${fn}`);
  }
}

export function formatResult(value: number): string {
  if (!Number.isFinite(value)) return 'Error';
  if (Object.is(value, -0) || value === 0) return '0';
  const abs = Math.abs(value);
  if (abs >= 1e12 || abs < 1e-9) {
    return value.toExponential(8).replace(/\.?0+e/, 'e');
  }
  const clean = normalizePrecision(value);
  return String(clean);
}

export function evaluateExpression(
  expression: string,
  options: EvaluateOptions = {}
): EvalResult {
  const mode = options.angleMode ?? 'DEG';
  const ans = options.ans ?? 0;

  try {
    const tokens = tokenize(expression);
    const rpn = toRpn(tokens);
    const stack: number[] = [];

    for (const tok of rpn) {
      if (tok.type === 'number') {
        stack.push(tok.value);
        continue;
      }

      if (tok.type === 'ident') {
        if (tok.value === 'pi') {
          stack.push(Math.PI);
          continue;
        }
        if (tok.value === 'e') {
          stack.push(Math.E);
          continue;
        }
        if (tok.value === 'ans') {
          stack.push(ans);
          continue;
        }

        const arg = stack.pop();
        if (arg === undefined) {
          throw new Error('Falta argumento de función');
        }
        const out = applyFunction(tok.value, arg, mode);
        if (!Number.isFinite(out)) {
          throw new Error('Resultado fuera de rango');
        }
        stack.push(out);
        continue;
      }

      if (tok.type === 'op') {
        if (tok.value === 'u-' || tok.value === 'u+' || tok.value === '!' || tok.value === '%') {
          const a = stack.pop();
          if (a === undefined) throw new Error('Expresión incompleta');
          if (tok.value === 'u-') stack.push(-a);
          else if (tok.value === 'u+') stack.push(a);
          else if (tok.value === '!') stack.push(factorial(a));
          else stack.push(a / 100);
          continue;
        }

        const b = stack.pop();
        const a = stack.pop();
        if (a === undefined || b === undefined) {
          throw new Error('Expresión incompleta');
        }

        let res: number;
        switch (tok.value) {
          case '+':
            res = a + b;
            break;
          case '-':
            res = a - b;
            break;
          case '*':
            res = a * b;
            break;
          case '/':
            if (b === 0) throw new Error('División entre cero');
            res = a / b;
            break;
          case 'mod':
            if (b === 0) throw new Error('Módulo entre cero');
            res = a % b;
            break;
          case '^':
            res = Math.pow(a, b);
            break;
          case 'yroot':
            if (a === 0) throw new Error('Índice de raíz cero');
            if (b < 0 && (!Number.isInteger(a) || a % 2 === 0)) {
              throw new Error('Raíz par de número negativo');
            }
            res = b < 0 ? -Math.pow(-b, 1 / a) : Math.pow(b, 1 / a);
            break;
          default:
            throw new Error(`Operador no soportado: ${tok.value}`);
        }

        if (!Number.isFinite(res)) {
          throw new Error('Resultado fuera de rango');
        }
        stack.push(res);
      }
    }

    if (stack.length !== 1) {
      throw new Error('Expresión incompleta');
    }

    const clean = normalizePrecision(stack[0]);
    if (!Number.isFinite(clean)) {
      throw new Error('Resultado fuera de rango');
    }

    return {
      ok: true,
      value: clean,
      formatted: formatResult(clean),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Expresión no válida',
    };
  }
}

export function balanceParentheses(expression: string): number {
  let depth = 0;
  for (const ch of expression) {
    if (ch === '(') depth += 1;
    else if (ch === ')') depth -= 1;
  }
  return depth;
}
