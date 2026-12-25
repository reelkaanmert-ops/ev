// Yalnız `npm run dev` sırasında yüklenen örnek veriler. Yayına çıkmaz.
function gun(fark) {
  const d = new Date();
  d.setDate(d.getDate() + fark);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const ORNEK = {
  ecza: [
    { ad: 'Parol 500 mg', miktar: 1, birim: 'kutu', skt: gun(24) },
    { ad: 'Aferin Forte', miktar: 12, birim: 'tablet', skt: gun(400) },
    { ad: 'Burun spreyi', miktar: 1, birim: 'şişe', skt: gun(-3) },
    { ad: 'Yara bandı', miktar: 1, birim: 'kutu' },
  ],
  yiyecek: [
    { ad: 'Süt', miktar: 1, birim: 'lt', yer: 'buzdolabı', skt: gun(2) },
    { ad: 'Makarna', miktar: 4, birim: 'paket', yer: 'kiler' },
    { ad: 'Zeytinyağı', miktar: 0.5, birim: 'lt', yer: 'kiler' },
    { ad: 'Yumurta', miktar: 10, birim: 'adet', yer: 'buzdolabı' },
    { ad: 'Kıyma', miktar: 1, birim: 'kg', yer: 'dondurucu' },
  ],
  fatura: [
    { tur: 'elektrik', sonOdeme: gun(3), odendi: false, tekrar: true },
    { tur: 'doğalgaz', sonOdeme: gun(10), odendi: false, tekrar: true },
    { tur: 'internet', sonOdeme: gun(16), odendi: false, tekrar: true },
    { tur: 'su', tutar: 412.3, sonOdeme: gun(-6), odendi: true, tekrar: true },
  ],
  gelir: [
    { tarih: gun(-7), tutar: 62000, yon: 'gelir', kategori: 'maaş' },
    { tarih: gun(-6), tutar: 18000, yon: 'gider', kategori: 'kira' },
    { tarih: gun(-2), tutar: 1840.75, yon: 'gider', kategori: 'market', not: 'Haftalık market' },
    { tarih: gun(-32), tutar: 18000, yon: 'gider', kategori: 'kira' },
    { tarih: gun(-33), tutar: 2310.5, yon: 'gider', kategori: 'market' },
    { tarih: gun(-35), tutar: 640, yon: 'gider', kategori: 'ulaşım' },
  ],
  alis: [
    { ad: 'Süt', miktar: '2 lt', alindi: false, kaynak: 'elle' },
    { ad: 'Deterjan', alindi: false, kaynak: 'elle' },
    { ad: 'Parol', alindi: false, kaynak: 'stok' },
    { ad: 'Ekmek', alindi: true, kaynak: 'elle' },
  ],
};

/** Hafıza boşsa örnek verileri yükler. */
export function ornekYukle(store) {
  for (const [col, items] of Object.entries(ORNEK)) {
    if (store.list(col).length) continue;
    items.forEach((it) => store.add(col, it));
  }
}
