import { formatClock, remainingSeconds } from './timer';

describe('remainingSeconds', () => {
  const start = '2026-01-01T10:00:00.000Z';
  const startMs = Date.parse(start);

  it('өткөн убакытты алып салат', () => {
    expect(remainingSeconds(start, 900, startMs + 60_000)).toBe(840);
  });

  it('башталышта толук убакыт', () => {
    expect(remainingSeconds(start, 900, startMs)).toBe(900);
  });

  it('нөлдөн төмөн түшпөйт', () => {
    expect(remainingSeconds(start, 900, startMs + 5_000_000)).toBe(0);
  });
});

describe('formatClock', () => {
  it('мүнөт:секунд форматы', () => {
    expect(formatClock(754)).toBe('12:34');
    expect(formatClock(0)).toBe('00:00');
  });

  it('терс маани 00:00 болот', () => {
    expect(formatClock(-5)).toBe('00:00');
  });
});
