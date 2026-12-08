import { translate } from './translate';
import { TRANSLATIONS } from './translations';

const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();

describe('translate', () => {
  it('translates and fills placeholders', () => {
    expect(translate('ceb', 'Left: {amount}', { amount: '₱5.00' })).toBe('Nahabilin: ₱5.00');
    expect(translate('tl', 'Save')).toBe('I-save');
    expect(translate('en', 'Save')).toBe('Save');
  });

  it('leaves unknown text alone', () => {
    expect(translate('ceb', 'Coke 1.5L')).toBe('Coke 1.5L');
    expect(translate('ceb', 'constructor')).toBe('constructor');
  });

  it('keeps the same placeholders in every language', () => {
    for (const [english, others] of Object.entries(TRANSLATIONS)) {
      for (const other of others) {
        expect(other).not.toBe('');
        expect(placeholders(other)).toEqual(placeholders(english));
      }
    }
  });
});
