import { describe, expect, it } from 'vitest';
import { HoldingSchema } from './investing';

describe('HoldingSchema', () => {
  it('preserves a nullable halal verdict as unassessed', () => {
    const result = HoldingSchema.safeParse({
      public_id: 'holding-1',
      symbol: 'TEST',
      halal_verdict: null,
    });

    expect(result.success).toBe(true);
    if (result.success) expect(result.data.halal_verdict).toBeNull();
  });
});
