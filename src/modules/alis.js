import { BOS } from './ortak.js';

export default {
  id: 'alis',
  ad: 'Alınacaklar',
  ik: '🛒',
  nesne: 'kapi',
  yer: 'Çıkarken kapıda',
  isaretlenir: 'alindi', // satıra dokununca bu alan açılıp kapanır
  alanlar: [
    { ad: 'ad', etiket: 'Ne alınacak?', tur: 'metin', zorunlu: true },
    { ad: 'miktar', etiket: 'Miktar (isteğe bağlı)', tur: 'metin' },
    { ad: 'alindi', etiket: 'Alındı', tur: 'onay' },
    { ad: 'kaynak', tur: 'gizli', varsayilan: 'elle' },
  ],
  satir(item) {
    return { baslik: item.ad, deger: item.miktar || '', uyari: false, alt: item.ekleyen ? `${item.ekleyen} ekledi` : '' };
  },
  ozet(items) {
    if (!items.length) return { metin: BOS, uyari: false };
    return { metin: `${items.filter((it) => !it.alindi).length}`, uyari: false };
  },
};
