// Conversione del logo in bianco e nero per la carta termica (1 bit per punto).
// Una stampante 58 mm stampa 384 punti per riga (203 dpi).

export const PRINTER_DOTS_58MM = 384;

export interface MonoBitmap {
  width: number;
  height: number;
  /** Righe impacchettate a 8 punti per byte, bit più significativo a sinistra. 1 = nero. */
  data: Uint8Array;
}

export function bytesPerRow(width: number): number {
  return Math.ceil(width / 8);
}

export function getPixel(bmp: MonoBitmap, x: number, y: number): boolean {
  const byte = bmp.data[y * bytesPerRow(bmp.width) + (x >> 3)];
  return (byte & (0x80 >> (x & 7))) !== 0;
}

/**
 * Converte pixel RGBA (come quelli di un canvas) in un'immagine a 1 bit.
 * Con dither = true usa Floyd–Steinberg: le sfumature diventano puntini, più leggibili su carta termica.
 * I pixel trasparenti diventano bianchi.
 */
export function toMonochrome(
  rgba: ArrayLike<number>,
  width: number,
  height: number,
  options: { dither: boolean; threshold?: number } = { dither: true },
): MonoBitmap {
  const threshold = options.threshold ?? 128;
  const gray = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const r = rgba[i * 4];
    const g = rgba[i * 4 + 1];
    const b = rgba[i * 4 + 2];
    const a = rgba[i * 4 + 3] / 255;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    gray[i] = 255 - a * (255 - lum);
  }

  const rowBytes = bytesPerRow(width);
  const data = new Uint8Array(rowBytes * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const old = gray[i];
      const black = old < threshold;
      if (black) data[y * rowBytes + (x >> 3)] |= 0x80 >> (x & 7);
      if (!options.dither) continue;
      const err = old - (black ? 0 : 255);
      if (x + 1 < width) gray[i + 1] += (err * 7) / 16;
      if (y + 1 < height) {
        if (x > 0) gray[i + width - 1] += (err * 3) / 16;
        gray[i + width] += (err * 5) / 16;
        if (x + 1 < width) gray[i + width + 1] += err / 16;
      }
    }
  }
  return { width, height, data };
}

/** Dimensioni del logo stampato: larghezza massima e altezza massima in punti, proporzioni mantenute. */
export function fitSize(width: number, height: number, maxWidth: number, maxHeight: number) {
  const scale = Math.min(1, maxWidth / width, maxHeight / height);
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export interface StoredBitmap {
  width: number;
  height: number;
  base64: string;
}

export function encodeBitmap(bmp: MonoBitmap): StoredBitmap {
  let binary = '';
  for (const byte of bmp.data) binary += String.fromCharCode(byte);
  return { width: bmp.width, height: bmp.height, base64: btoa(binary) };
}

export function decodeBitmap(stored: StoredBitmap): MonoBitmap {
  const binary = atob(stored.base64);
  const data = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) data[i] = binary.charCodeAt(i);
  if (data.length !== bytesPerRow(stored.width) * stored.height) throw new Error('Logo salvato non valido');
  return { width: stored.width, height: stored.height, data };
}
