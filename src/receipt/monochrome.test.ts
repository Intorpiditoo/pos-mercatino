import { describe, expect, it } from 'vitest';
import { decodeBitmap, encodeBitmap, fitSize, getPixel, toMonochrome } from './monochrome';

function solid(w: number, h: number, rgba: [number, number, number, number]) {
  const data = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set(rgba, i * 4);
  return data;
}

describe('logo in bianco e nero', () => {
  it('nero resta nero, bianco e trasparente diventano bianchi', () => {
    expect(getPixel(toMonochrome(solid(3, 1, [0, 0, 0, 255]), 3, 1), 2, 0)).toBe(true);
    expect(getPixel(toMonochrome(solid(3, 1, [255, 255, 255, 255]), 3, 1), 0, 0)).toBe(false);
    expect(getPixel(toMonochrome(solid(3, 1, [0, 0, 0, 0]), 3, 1), 0, 0)).toBe(false);
  });

  it('con il dithering un grigio medio diventa circa metà puntini', () => {
    const w = 40;
    const h = 40;
    const bmp = toMonochrome(solid(w, h, [128, 128, 128, 255]), w, h, { dither: true });
    let black = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (getPixel(bmp, x, y)) black++;
    expect(black / (w * h)).toBeGreaterThan(0.4);
    expect(black / (w * h)).toBeLessThan(0.6);
  });

  it('ridimensiona mantenendo le proporzioni', () => {
    expect(fitSize(1000, 500, 256, 160)).toEqual({ width: 256, height: 128 });
    expect(fitSize(100, 400, 256, 160)).toEqual({ width: 40, height: 160 });
    expect(fitSize(50, 20, 256, 160)).toEqual({ width: 50, height: 20 });
  });

  it('salva e rilegge il logo', () => {
    const bmp = toMonochrome(solid(12, 3, [0, 0, 0, 255]), 12, 3);
    const back = decodeBitmap(encodeBitmap(bmp));
    expect(back).toEqual(bmp);
    expect(() => decodeBitmap({ width: 100, height: 100, base64: 'AA==' })).toThrow();
  });
});
