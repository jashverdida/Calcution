import { formatPHP, pesosToCentavos } from './money';

describe('formatPHP', () => {
  it('formats centavos', () => {
    expect(formatPHP(0)).toBe('₱0.00');
    expect(formatPHP(5)).toBe('₱0.05');
    expect(formatPHP(125075)).toBe('₱1,250.75');
    expect(formatPHP(-250)).toBe('-₱2.50');
  });
  it('rejects non-integers', () => {
    expect(() => formatPHP(1.5)).toThrow();
  });
});

describe('pesosToCentavos', () => {
  it('parses valid input', () => {
    expect(pesosToCentavos('12')).toBe(1200);
    expect(pesosToCentavos('12.5')).toBe(1250);
    expect(pesosToCentavos('₱1,250.75')).toBe(125075);
    expect(pesosToCentavos('0.1')).toBe(10);
  });
  it('rejects invalid input', () => {
    expect(pesosToCentavos('')).toBeNull();
    expect(pesosToCentavos('abc')).toBeNull();
    expect(pesosToCentavos('1.234')).toBeNull();
    expect(pesosToCentavos('-5')).toBeNull();
  });
});
