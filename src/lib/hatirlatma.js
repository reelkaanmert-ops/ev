// Hangi fatura için ne zaman, hangi metinle bildirim gideceği. Gönderen: scripts/bildirim-gonder.mjs
import fatura from '../modules/fatura.js';
import { gunFarki, paraYaz } from './bicim.js';

/** Son ödemeye bu kadar gün kala haber verilir. */
export const HATIRLATMA_GUNLERI = [3, 1, 0];

function neZaman(g) {
  if (g === 0) return 'bugün';
  if (g === 1) return 'yarın';
  return `${g} gün sonra`;
}

/** Bugün haber verilecek bir şey yoksa null. */
export function hatirlatma(faturalar, bugun = new Date()) {
  const yakin = faturalar
    .filter((f) => !f.odendi && f.sonOdeme)
    .map((f) => ({ ad: fatura.satir(f, bugun).baslik, tutar: f.tutar, g: gunFarki(f.sonOdeme, bugun) }))
    .filter((f) => HATIRLATMA_GUNLERI.includes(f.g))
    .sort((a, b) => a.g - b.g || a.ad.localeCompare(b.ad, 'tr'));
  if (!yakin.length) return null;
  const tutar = (f) => (f.tutar ? ` · ${paraYaz(f.tutar)}` : '');
  if (yakin.length === 1) {
    const [f] = yakin;
    return { baslik: `${f.ad} faturası`, metin: `Son ödeme ${neZaman(f.g)}${tutar(f)}` };
  }
  return {
    baslik: `${yakin.length} faturanın son ödemesi yaklaştı`,
    metin: yakin.map((f) => `${f.ad}: ${neZaman(f.g)}${tutar(f)}`).join('\n'),
  };
}
