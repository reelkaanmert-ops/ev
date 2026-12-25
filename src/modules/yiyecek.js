import { BOS, YIYECEK_ESIK, sktDurumu, miktarYaz } from './ortak.js';

const durum = (item, bugun) => sktDurumu(item.skt, bugun, YIYECEK_ESIK);

export default {
  id: 'yiyecek',
  ad: 'Yiyecek stoğu',
  ik: '🥫',
  nesne: 'buzdolabi',
  yer: 'Mutfak · buzdolabı ve kiler',
  alanlar: [
    { ad: 'ad', etiket: 'Ürün', tur: 'metin', zorunlu: true },
    { ad: 'miktar', etiket: 'Miktar', tur: 'sayi' },
    { ad: 'birim', etiket: 'Birim', tur: 'secim', secenekler: ['adet', 'kg', 'g', 'lt', 'paket'] },
    { ad: 'yer', etiket: 'Yeri', tur: 'secim', secenekler: ['buzdolabı', 'dondurucu', 'kiler'] },
    { ad: 'skt', etiket: 'Son kullanma tarihi (isteğe bağlı)', tur: 'tarih' },
  ],
  satir(item, bugun = new Date()) {
    const skt = durum(item, bugun);
    const miktar = miktarYaz(item.miktar, item.birim);
    return { baslik: item.ad, alt: [miktar, item.yer].filter(Boolean).join(' · '), deger: skt.metin, uyari: skt.uyari };
  },
  ozet(items, bugun = new Date()) {
    if (!items.length) return { metin: BOS, uyari: false };
    return { metin: `${items.length}`, uyari: items.some((it) => durum(it, bugun).uyari) };
  },
};
