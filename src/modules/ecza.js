import { BOS, sktDurumu, miktarYaz } from './ortak.js';

export default {
  id: 'ecza',
  ad: 'Ecza dolabı',
  ik: '💊',
  nesne: 'eczaDolabi',
  yer: 'Banyodaki aynalı dolap',
  alanlar: [
    { ad: 'ad', etiket: 'İlaç adı', tur: 'metin', zorunlu: true },
    { ad: 'miktar', etiket: 'Miktar', tur: 'sayi' },
    { ad: 'birim', etiket: 'Birim', tur: 'secim', secenekler: ['kutu', 'tablet', 'şişe', 'adet'] },
    { ad: 'skt', etiket: 'Son kullanma tarihi', tur: 'tarih' },
    { ad: 'not', etiket: 'Not', tur: 'metin' },
  ],
  satir(item, bugun = new Date()) {
    const skt = sktDurumu(item.skt, bugun);
    return { baslik: item.ad, alt: miktarYaz(item.miktar, item.birim), deger: skt.metin, uyari: skt.uyari };
  },
  ozet(items, bugun = new Date()) {
    if (!items.length) return { metin: BOS, uyari: false };
    const n = items.filter((it) => sktDurumu(it.skt, bugun).uyari).length;
    return n ? { metin: `${n} uyarı`, uyari: true } : { metin: `${items.length}`, uyari: false };
  },
};
