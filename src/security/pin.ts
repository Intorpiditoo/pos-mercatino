// PIN delle Impostazioni: si salva solo l'impronta (SHA-256 con sale casuale), mai il PIN in chiaro.

export interface PinRecord {
  salt: string;
  hash: string;
}

export const DEMO_PIN = '1234';

export function isValidPin(pin: string): boolean {
  return /^\d{4,6}$/.test(pin);
}

function toHex(buffer: ArrayBuffer | Uint8Array): string {
  return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashPin(pin: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${pin}`);
  return toHex(await crypto.subtle.digest('SHA-256', data));
}

export async function createPinRecord(pin: string): Promise<PinRecord> {
  if (!isValidPin(pin)) throw new Error('Il PIN deve avere da 4 a 6 cifre');
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  return { salt, hash: await hashPin(pin, salt) };
}

export async function verifyPin(pin: string, record: PinRecord): Promise<boolean> {
  if (!isValidPin(pin)) return false;
  return (await hashPin(pin, record.salt)) === record.hash;
}
