import { gunFarki, paraYaz, tarihYaz } from '../lib/bicim.js';
import { BOS } from './ortak.js';
import { ADLAR, faturaAdi, faturaKaydet } from './faturaAkisi.js';

export const FATURA_ESIK = 7; // gün

function kalanMetni(g) {
  if (g < 0) return 'gecikti';
  if (g === 0) return 'bugün';
  return `${g} gün`;
}

export default {
  id: 'fatura',
  ad: 'Faturalar',
  ik: '🧾',
  nesne: 'sayac',
  yer: 'Girişteki sayaç panosu',
  alanlar: [
    { ad: 'tur', etiket: 'Fatura', tur: 'secim', secenekler: Object.keys(ADLAR), zorunlu: true },
    { ad: 'tutar', etiket: 'Tutar (isteğe bağlı)', tur: 'para' },
    { ad: 'sonOdeme', etiket: 'Son ödeme tarihi', tur: 'tarih', zorunlu: true },
    { ad: 'odendi', etiket: 'Ödendi', tur: 'onay' },
    { ad: 'tekrar', etiket: 'Her ay tekrar eder', tur: 'onay' },
  ],
  kaydet: ({ listeler, ...g }) => faturaKaydet({ ...g, faturalar: listeler.fatura ?? [], gelirler: listeler.gelir ?? [] }),
  satir(item, bugun = new Date()) {
    const baslik = faturaAdi(item.tur);
    if (item.odendi) return { baslik, deger: `ödendi${item.tutar ? ` · ${paraYaz(item.tutar)}` : ''}`, uyari: false };
    if (!item.sonOdeme) return { baslik, deger: '', uyari: false };
    const g = gunFarki(item.sonOdeme, bugun);
    const tarih = g < 0 ? `gecikti · ${tarihYaz(item.sonOdeme)}` : tarihYaz(item.sonOdeme);
    const deger = item.tutar ? `${tarih} · ${paraYaz(item.tutar)}` : tarih;
    return { baslik, deger, uyari: g <= FATURA_ESIK };
  },
  ozet(items, bugun = new Date()) {
    const acik = items.filter((it) => !it.odendi && it.sonOdeme).map((it) => gunFarki(it.sonOdeme, bugun));
    if (!acik.length) return { metin: BOS, uyari: false };
    const g = Math.min(...acik);
    return { metin: kalanMetni(g), uyari: g <= FATURA_ESIK };
  },
};
