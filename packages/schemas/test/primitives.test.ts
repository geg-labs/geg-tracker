import { describe, expect, it } from 'vitest';
import { Day, Id, PeriodKey, uuidv7 } from '../src';

describe('uuidv7', () => {
  it('gera UUIDv7 válido e ordenável pelo tempo', () => {
    const a = uuidv7(1_000);
    const b = uuidv7(2_000);
    expect(Id.safeParse(a).success).toBe(true);
    expect(a < b).toBe(true);
  });
});

describe('Day', () => {
  it('aceita datas válidas e rejeita inexistentes', () => {
    expect(Day.safeParse('2028-02-29').success).toBe(true);
    expect(Day.safeParse('2026-02-29').success).toBe(false);
    expect(Day.safeParse('2026-1-01').success).toBe(false);
  });
});

describe('PeriodKey', () => {
  it('aceita ano e mês', () => {
    expect(PeriodKey.safeParse('2026').success).toBe(true);
    expect(PeriodKey.safeParse('2026-12').success).toBe(true);
    expect(PeriodKey.safeParse('2026-13').success).toBe(false);
  });
});
