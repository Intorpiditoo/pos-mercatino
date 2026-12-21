import { describe, expect, it } from 'vitest';
import { DRAWINGS, resolveArt, suggestDrawing } from './drawings';

const product = (name: string, extra: { emoji?: string; art?: string } = {}) => ({ name, emoji: '', ...extra });

describe('disegno del prodotto', () => {
  it('riconosce i prodotti del catalogo demo dal nome', () => {
    const expected: Record<string, string> = {
      'Panettone artigianale': 'panettone',
      Pandoro: 'pandoro',
      'Biscotti di pan di zenzero': 'omino',
      'Torrone morbido': 'torrone',
      'Cantucci (sacchetto)': 'cantucci',
      'Vin brulè': 'brule',
      'Cioccolata calda': 'cioccolata',
      'Tè speziato': 'te',
      'Pallina in vetro dipinta': 'pallina',
      'Ghirlanda per la porta': 'ghirlanda',
      'Stella in feltro': 'stella',
      'Candela profumata': 'candela',
      'Presepe in legno': 'presepe',
      'Sciarpa fatta a mano': 'sciarpa',
      "Calendario dell'Avvento": 'calendario',
      'Biglietto lotteria': 'biglietto',
      'Blocchetto 5 biglietti': 'biglietto',
    };
    for (const [name, id] of Object.entries(expected)) expect([name, suggestDrawing(name)]).toEqual([name, id]);
  });

  it('non inventa un disegno per nomi che contengono solo una parte della parola', () => {
    expect(suggestDrawing('Vassoio in rovere')).toBeNull();
    expect(suggestDrawing('Tessuto a metro')).toBeNull();
    expect(suggestDrawing('Portachiavi')).toBeNull();
  });

  it('la scelta esplicita vince sul nome', () => {
    expect(resolveArt(product('Pandoro', { art: 'regalo' }))).toEqual({ kind: 'drawing', id: 'regalo' });
  });

  it('con "none" usa emoji, poi iniziali', () => {
    expect(resolveArt(product('Pandoro', { art: 'none', emoji: '⭐' }))).toEqual({ kind: 'emoji', emoji: '⭐' });
    expect(resolveArt(product('Sapone di Marsiglia', { art: 'none' }))).toEqual({ kind: 'initials', text: 'SM' });
  });

  it('senza disegno adatto ripiega su emoji o iniziali', () => {
    expect(resolveArt(product('Portachiavi', { emoji: '🔑' }))).toEqual({ kind: 'emoji', emoji: '🔑' });
    expect(resolveArt(product('Portachiavi'))).toEqual({ kind: 'initials', text: 'P' });
    expect(resolveArt(product('Portachiavi', { art: 'sconosciuto' }))).toEqual({ kind: 'initials', text: 'P' });
  });

  it('ha id unici', () => {
    expect(new Set(DRAWINGS.map((d) => d.id)).size).toBe(DRAWINGS.length);
  });
});
