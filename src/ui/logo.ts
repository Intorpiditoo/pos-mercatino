import { encodeBitmap, fitSize, toMonochrome, type StoredBitmap } from '../receipt/monochrome';

/** Larghezza e altezza massime del logo in punti di stampa (su 384 disponibili a 58 mm). */
export const LOGO_MAX_WIDTH = 256;
export const LOGO_MAX_HEIGHT = 128;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Impossibile leggere l'immagine"));
    img.src = src;
  });
}

/** Carica un'immagine (file o indirizzo), la ridimensiona e la converte in bianco e nero con dithering. */
export async function imageToLogo(source: File | string, dither = true): Promise<StoredBitmap> {
  const url = typeof source === 'string' ? source : URL.createObjectURL(source);
  try {
    const img = await loadImage(url);
    const w = img.naturalWidth || LOGO_MAX_WIDTH;
    const h = img.naturalHeight || LOGO_MAX_HEIGHT;
    const size = fitSize(w, h, LOGO_MAX_WIDTH, LOGO_MAX_HEIGHT);
    const canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas non disponibile');
    ctx.drawImage(img, 0, 0, size.width, size.height);
    const { data } = ctx.getImageData(0, 0, size.width, size.height);
    return encodeBitmap(toMonochrome(data, size.width, size.height, { dither }));
  } finally {
    if (typeof source !== 'string') URL.revokeObjectURL(url);
  }
}
