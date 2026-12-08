import { monthGrid } from './periods';

describe('monthGrid', () => {
  it('starts on Monday and covers the whole month', () => {
    const weeks = monthGrid('2026-12');
    expect(weeks[0][0]).toBe('2026-11-30');
    expect(weeks).toHaveLength(5);
    expect(weeks[4]).toContain('2026-12-31');
  });

  it('handles a February that is exactly four weeks', () => {
    expect(monthGrid('2027-02')).toHaveLength(4);
  });
});
