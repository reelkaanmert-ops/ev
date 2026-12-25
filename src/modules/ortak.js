import { gunFarki, tarihYaz } from '../lib/bicim.js';

export const BOS = '—';
export const SKT_ESIK = 30; // gün (ilaç)
export const YIYECEK_ESIK = 5; // gün

/** Son kullanma tarihi durumu: { metin, uyari } */
export function sktDurumu(skt, bugun, esik = SKT_ESIK) {
  if (!skt) return { metin: '', uyari: false };
  const g = gunFarki(skt, bugun);
  if (g < 0) return { metin: `SKT geçti (${tarihYaz(skt)})`, uyari: true };
  return { metin: `SKT ${tarihYaz(skt)}`, uyari: g <= esik };
}

export function miktarYaz(miktar, birim) {
  if (miktar === undefined || miktar === null || miktar === '') return '';
  return `${String(miktar).replace('.', ',')} ${birim ?? ''}`.trim();
}

export function buyukHarf(s) {
  return s ? s[0].toLocaleUpperCase('tr') + s.slice(1) : '';
}
