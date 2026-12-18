import { useEffect, useRef } from 'react';
import { getPixel, type MonoBitmap } from '../../receipt/monochrome';

/** Disegna un'immagine a 1 bit esattamente come la stamperebbe la stampante termica. */
export function BitmapImage({ bitmap, scale = 0.5 }: { bitmap: MonoBitmap; scale?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const image = ctx.createImageData(bitmap.width, bitmap.height);
    for (let y = 0; y < bitmap.height; y++) {
      for (let x = 0; x < bitmap.width; x++) {
        const v = getPixel(bitmap, x, y) ? 0 : 255;
        const i = (y * bitmap.width + x) * 4;
        image.data[i] = v;
        image.data[i + 1] = v;
        image.data[i + 2] = v;
        image.data[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
  }, [bitmap]);

  return (
    <canvas
      ref={ref}
      width={bitmap.width}
      height={bitmap.height}
      className="bitmap"
      style={{ width: bitmap.width * scale, height: bitmap.height * scale }}
      aria-label="Logo"
    />
  );
}
