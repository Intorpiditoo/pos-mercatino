import { describe, expect, it } from 'vitest';
import { EscPosBuilder, encodeText } from './escpos';
import { toMonochrome } from './monochrome';

describe('codifica testo', () => {
  it('converte accenti ed euro in PC858', () => {
    // Valori verificati con il codec cp858 di Python: '€àèéìòùÀÈÉÌÒÙç°·«»'.encode('cp858')
    expect(encodeText('€àèéìòùÀÈÉÌÒÙç°·«»')).toEqual([
      0xd5, 0x85, 0x8a, 0x82, 0x8d, 0x95, 0x97, 0xb7, 0xd4, 0x90, 0xde, 0xe3, 0xeb, 0x87, 0xf8, 0xfa, 0xae, 0xaf,
    ]);
  });

  it('lascia invariato l\'ASCII e traslittera il resto', () => {
    expect(encodeText('Vin 3,00')).toEqual([...'Vin 3,00'].map((c) => c.charCodeAt(0)));
    expect(encodeText('l’albero — ō')).toEqual([...("l'albero - o")].map((c) => c.charCodeAt(0)));
    expect(encodeText('🎄')).toEqual([0x3f]);
  });
});

describe('builder ESC/POS', () => {
  it('produce le sequenze attese', () => {
    const bytes = new EscPosBuilder().init().align('center').bold(true).line('Città').double(true).cut().build();
    expect([...bytes]).toEqual([
      0x1b, 0x40,
      0x1b, 0x61, 0x01,
      0x1b, 0x45, 0x01,
      0x43, 0x69, 0x74, 0x74, 0x85, 0x0a,
      0x1d, 0x21, 0x11,
      0x1d, 0x56, 0x42, 0x00,
    ]);
  });

  it('codifica il QR con la lunghezza corretta', () => {
    const url = 'https://example.org';
    const bytes = [...new EscPosBuilder().qr(url).build()];
    // GS ( k pL pH 49 80 48 dati: pL/pH = lunghezza dei dati + 3
    const store = bytes.findIndex(
      (_, i) => bytes[i] === 0x1d && bytes[i + 1] === 0x28 && bytes[i + 2] === 0x6b && bytes[i + 5] === 0x31 && bytes[i + 6] === 0x50,
    );
    expect(store).toBeGreaterThan(0);
    expect(bytes[store + 3] + bytes[store + 4] * 256).toBe(url.length + 3);
  });

  it('impacchetta il logo come raster GS v 0', () => {
    // 10x2 pixel: prima riga nera, seconda bianca.
    const rgba = new Uint8Array(10 * 2 * 4);
    for (let i = 0; i < 20; i++) {
      const v = i < 10 ? 0 : 255;
      rgba.set([v, v, v, 255], i * 4);
    }
    const bmp = toMonochrome(rgba, 10, 2, { dither: false });
    const bytes = [...new EscPosBuilder().raster(bmp).build()];
    expect(bytes.slice(0, 8)).toEqual([0x1d, 0x76, 0x30, 0x00, 2, 0, 2, 0]);
    expect(bytes.slice(8, 12)).toEqual([0xff, 0xc0, 0x00, 0x00]);
  });
});
