import { describe, expect, it } from 'vitest';
import { createPinRecord, isValidPin, verifyPin } from './pin';

describe('PIN impostazioni', () => {
  it('accetta solo 4-6 cifre', () => {
    expect(isValidPin('1234')).toBe(true);
    expect(isValidPin('123456')).toBe(true);
    expect(isValidPin('123')).toBe(false);
    expect(isValidPin('12a4')).toBe(false);
  });

  it('salva solo l\'impronta e la verifica', async () => {
    const record = await createPinRecord('2468');
    expect(JSON.stringify(record)).not.toContain('2468');
    expect(await verifyPin('2468', record)).toBe(true);
    expect(await verifyPin('1357', record)).toBe(false);
  });

  it('due PIN uguali hanno impronte diverse (sale casuale)', async () => {
    const a = await createPinRecord('1234');
    const b = await createPinRecord('1234');
    expect(a.hash).not.toBe(b.hash);
  });
});
