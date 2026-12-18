import { layoutReceipt, type Align } from './lines';
import { bytesPerRow, PRINTER_DOTS_58MM, type MonoBitmap } from './monochrome';
import type { Receipt } from './receipt';

// Renderer ESC/POS: i byte da inviare a una stampante termica (Epson e compatibili).
// Riferimento comandi: ESC @ (init), ESC t (code page), ESC a (allineamento), ESC E (grassetto),
// GS ! (dimensione), GS v 0 (immagine raster), GS ( k (QR code), ESC d (avanzamento), GS V (taglio).

const ESC = 0x1b;
const GS = 0x1d;
const LF = 0x0a;

/** Code page PC858 (= PC850 con il simbolo €): copre accenti italiani ed euro. */
export const CODEPAGE_PC858 = 19;

const PC858: Record<string, number> = {
  'Ç': 0x80, 'ü': 0x81, 'é': 0x82, 'â': 0x83, 'ä': 0x84, 'à': 0x85, 'å': 0x86, 'ç': 0x87,
  'ê': 0x88, 'ë': 0x89, 'è': 0x8a, 'ï': 0x8b, 'î': 0x8c, 'ì': 0x8d, 'Ä': 0x8e, 'Å': 0x8f,
  'É': 0x90, 'ô': 0x93, 'ö': 0x94, 'ò': 0x95, 'û': 0x96, 'ù': 0x97, 'Ö': 0x99, 'Ü': 0x9a,
  '£': 0x9c, 'á': 0xa0, 'í': 0xa1, 'ó': 0xa2, 'ú': 0xa3, 'ñ': 0xa4, 'Ñ': 0xa5, '«': 0xae,
  '»': 0xaf, 'Á': 0xb5, 'Â': 0xb6, 'À': 0xb7, 'Ê': 0xd2, 'Ë': 0xd3, 'È': 0xd4, '€': 0xd5,
  'Í': 0xd6, 'Î': 0xd7, 'Ï': 0xd8, 'Ì': 0xde, 'Ó': 0xe0, 'Ô': 0xe2, 'Ò': 0xe3, 'Ú': 0xe9,
  'Û': 0xea, 'Ù': 0xeb, '°': 0xf8, '·': 0xfa,
};

const FALLBACK: Record<string, string> = {
  '‘': "'", '’': "'", '“': '"', '”': '"', '–': '-', '—': '-', '…': '...', '\u00a0': ' ', '×': 'x',
};

/** Codifica il testo per la stampante: ASCII invariato, accenti ed € in PC858, il resto traslitterato o "?". */
export function encodeText(text: string): number[] {
  const out: number[] = [];
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0x3f;
    if (code >= 0x20 && code < 0x7f) out.push(code);
    else if (PC858[ch] !== undefined) out.push(PC858[ch]);
    else if (FALLBACK[ch] !== undefined) out.push(...encodeText(FALLBACK[ch]));
    else {
      // "ā" → "a": toglie i segni diacritici; se non basta, punto interrogativo.
      const base = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const b = base.codePointAt(0) ?? 0;
      out.push(base.length === 1 && b >= 0x20 && b < 0x7f ? b : 0x3f);
    }
  }
  return out;
}

export class EscPosBuilder {
  private bytes: number[] = [];

  init(): this {
    return this.raw(ESC, 0x40);
  }

  codepage(n: number): this {
    return this.raw(ESC, 0x74, n);
  }

  align(a: Align): this {
    return this.raw(ESC, 0x61, a === 'left' ? 0 : a === 'center' ? 1 : 2);
  }

  bold(on: boolean): this {
    return this.raw(ESC, 0x45, on ? 1 : 0);
  }

  /** Caratteri doppi in larghezza e altezza (GS ! 0x11) o normali (GS ! 0). */
  double(on: boolean): this {
    return this.raw(GS, 0x21, on ? 0x11 : 0x00);
  }

  line(text = ''): this {
    this.bytes.push(...encodeText(text), LF);
    return this;
  }

  feed(lines: number): this {
    return this.raw(ESC, 0x64, Math.max(0, Math.min(255, lines)));
  }

  /** Taglio parziale con avanzamento (GS V 66 n). */
  cut(): this {
    return this.raw(GS, 0x56, 0x42, 0x00);
  }

  /** QR code nativo della stampante (modello 2, correzione errori M). */
  qr(data: string, moduleSize = 6): this {
    const payload = encodeText(data);
    const len = payload.length + 3;
    this.raw(GS, 0x28, 0x6b, 0x04, 0x00, 0x31, 0x41, 0x32, 0x00); // modello 2
    this.raw(GS, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x43, moduleSize); // dimensione modulo
    this.raw(GS, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x45, 0x31); // correzione errori M
    this.raw(GS, 0x28, 0x6b, len & 0xff, (len >> 8) & 0xff, 0x31, 0x50, 0x30, ...payload); // memorizza
    return this.raw(GS, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x51, 0x30); // stampa
  }

  /** Immagine raster a 1 bit (GS v 0), centrata dall'allineamento corrente. */
  raster(bmp: MonoBitmap): this {
    const xBytes = bytesPerRow(bmp.width);
    this.raw(GS, 0x76, 0x30, 0x00, xBytes & 0xff, (xBytes >> 8) & 0xff, bmp.height & 0xff, (bmp.height >> 8) & 0xff);
    for (const byte of bmp.data) this.bytes.push(byte);
    return this.raw(LF);
  }

  raw(...data: number[]): this {
    this.bytes.push(...data);
    return this;
  }

  build(): Uint8Array {
    return Uint8Array.from(this.bytes);
  }
}

export function renderReceiptEscPos(receipt: Receipt): Uint8Array {
  const b = new EscPosBuilder().init().codepage(CODEPAGE_PC858);
  for (const op of layoutReceipt(receipt)) {
    switch (op.op) {
      case 'text':
        b.align(op.align).bold(op.bold).double(op.double).line(op.text);
        if (op.bold) b.bold(false);
        if (op.double) b.double(false);
        break;
      case 'rule':
        b.align('left').line('-'.repeat(receipt.columns));
        break;
      case 'blank':
        b.line();
        break;
      case 'logo':
        if (op.bitmap.width <= PRINTER_DOTS_58MM * (receipt.paperWidth === 80 ? 1.5 : 1)) {
          b.align('center').raster(op.bitmap);
        }
        break;
      case 'qr':
        b.align('center').qr(op.url);
        break;
      case 'feed':
        b.feed(op.lines);
        break;
      case 'cut':
        b.cut();
        break;
    }
  }
  return b.align('left').build();
}
