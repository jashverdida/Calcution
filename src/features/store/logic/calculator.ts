/**
 * Calculator logic. No floats are kept and `eval` is never used: every value is an integer number
 * of hundredths (centavos when it is money). × and ÷ are done before + and −.
 * @module features/store/logic/calculator
 */
import { pesosToCentavos } from '@/lib/money';

/** The operator characters, as shown on the keys. */
export const OPERATORS = ['+', '−', '×', '÷'] as const;

const isOperator = (c: string): boolean => (OPERATORS as readonly string[]).includes(c);
const MAX_LENGTH = 40;

/**
 * Returns the expression after one key press, refusing input that would make it malformed
 * (two operators in a row, two dots, more than 2 decimals).
 *
 * @param expression - Current expression, e.g. `'12.50×3'`.
 * @param key - A digit, `'.'`, an operator, `'⌫'` (delete one) or `'C'` (clear).
 * @example pressKey('5+', '×') // '5×'
 */
export function pressKey(expression: string, key: string): string {
  if (key === 'C') return '';
  if (key === '⌫') return expression.slice(0, -1);
  if (expression.length >= MAX_LENGTH) return expression;
  const current = expression.split(/[+−×÷]/).pop() ?? '';
  if (isOperator(key)) {
    if (!expression) return '';
    const last = expression.slice(-1);
    const base = isOperator(last) || last === '.' ? expression.slice(0, -1) : expression;
    return base + key;
  }
  if (key === '.') {
    if (current.includes('.')) return expression;
    return expression + (current ? '.' : '0.');
  }
  if (!/^\d$/.test(key)) return expression;
  if (/\.\d\d$/.test(current)) return expression;
  if (current === '0') return expression.slice(0, -1) + key;
  return expression + key;
}

/**
 * Works out an expression. A trailing operator or dot is ignored, so the result can be shown
 * while typing. Each × and ÷ is rounded to 2 decimals.
 *
 * @param expression - Built with {@link pressKey}.
 * @returns The result in hundredths, or `null` if empty, dividing by zero, or too large.
 * @example evaluate('2+3×1.50') // 650
 */
export function evaluate(expression: string): number | null {
  const tokens = expression.replace(/[+−×÷.]$/, '').match(/\d+(\.\d{1,2})?|[+−×÷]/g);
  if (!tokens) return null;
  let total = 0;
  let sign = 1;
  let term = pesosToCentavos(tokens[0]);
  for (let i = 1; i < tokens.length; i += 2) {
    const operator = tokens[i];
    const value = pesosToCentavos(tokens[i + 1]);
    if (term === null || value === null) return null;
    if (operator === '×') term = Math.round((term * value) / 100);
    else if (operator === '÷') {
      if (value === 0) return null;
      term = Math.round((term * 100) / value);
    } else {
      total += sign * term;
      sign = operator === '+' ? 1 : -1;
      term = value;
    }
  }
  if (term === null) return null;
  const result = total + sign * term;
  return Number.isSafeInteger(result) ? result : null;
}

/**
 * Sukli: what to give back.
 *
 * @param totalCentavos - Amount to be paid.
 * @param paidCentavos - Money handed over.
 * @returns Change in centavos; negative means the money is not enough.
 */
export function change(totalCentavos: number, paidCentavos: number): number {
  return paidCentavos - totalCentavos;
}

/**
 * Turns a result back into an expression, for the `=` key.
 *
 * @param expression - Current expression.
 * @returns The result as typed text, or the expression unchanged if there is no result or it is
 * negative (an expression cannot start with a minus).
 * @example equals('2+3×1.50') // '6.50'
 */
export function equals(expression: string): string {
  const result = evaluate(expression);
  if (result === null || result < 0) return expression;
  const cents = result % 100;
  const whole = String((result - cents) / 100);
  return cents ? `${whole}.${String(cents).padStart(2, '0')}` : whole;
}
