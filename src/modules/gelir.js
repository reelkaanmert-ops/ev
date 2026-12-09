import { paraYaz, paraKisaYaz, tarihYaz } from '../lib/bicim.js';
import { BOS, buyukHarf } from './ortak.js';

function buAy(iso, bugun) {
  const ay = `${bugun.getFullYear()}-${String(bugun.getMonth() + 1).padStart(2, '0')}`;
  return String(iso ?? '').startsWith(ay);
}

const isaretli = (it) => (it.yon === 'gider' ? -1 : 1) * Math.abs(Number(it.tutar) || 0);

export default {
  id: 'gelir',
  ad: 'Gelir-gider',
  ik: '📈',
  nesne: 'masa',
  yer: 'Salondaki çalışma masası',
  alanlar: [
    { ad: 'tarih', etiket: 'Tarih', tur: 'tarih', zorunlu: true, varsayilan: 'bugun' },
    { ad: 'tutar', etiket: 'Tutar', tur: 'para', zorunlu: true },
    { ad: 'yon', etiket: 'Tür', tur: 'secim', secenekler: ['gider', 'gelir'], zorunlu: true },
    { ad: 'kategori', etiket: 'Kategori', tur: 'secim', secenekler: ['market', 'fatura', 'kira', 'sağlık', 'ulaşım', 'maaş', 'diğer'] },
    { ad: 'not', etiket: 'Not', tur: 'metin' },
  ],
  satir(item) {
    const baslik = item.not || buyukHarf(item.kategori) || 'Kayıt';
    return { baslik, deger: `${paraYaz(isaretli(item))} · ${tarihYaz(item.tarih)}`, uyari: false };
  },
  ozet(items, bugun = new Date()) {
    const ay = items.filter((it) => buAy(it.tarih, bugun));
    if (!ay.length) return { metin: BOS, uyari: false };
    const net = ay.reduce((t, it) => t + isaretli(it), 0);
    return { metin: paraKisaYaz(net), uyari: net < 0 };
  },
};
