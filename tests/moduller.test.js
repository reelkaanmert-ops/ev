import { test, expect, describe } from 'vitest';
import { moduller } from '../src/modules/index.js';
import ecza from '../src/modules/ecza.js';
import yiyecek from '../src/modules/yiyecek.js';
import fatura from '../src/modules/fatura.js';
import gelir from '../src/modules/gelir.js';
import alis from '../src/modules/alis.js';

const bugun = new Date('2026-12-08T12:00:00');

test('sıra ve nesne eşleşmesi', () => {
  expect(moduller.map((m) => [m.id, m.nesne])).toEqual([
    ['ecza', 'eczaDolabi'], ['yiyecek', 'buzdolabi'], ['fatura', 'sayac'], ['gelir', 'masa'], ['alis', 'kapi'],
  ]);
});

describe('ozet', () => {
  test('ecza: geçmiş ve 30 gün içindeki SKT uyarıdır', () => {
    const items = [{ ad: 'A', skt: '2026-12-01' }, { ad: 'B', skt: '2026-12-30' }, { ad: 'C', skt: '2028-01-01' }];
    expect(ecza.ozet(items, bugun)).toEqual({ metin: '2 uyarı', uyari: true });
    expect(ecza.ozet([], bugun)).toEqual({ metin: '—', uyari: false });
  });

  test('yiyecek: ürün sayısı', () => {
    const items = Array.from({ length: 34 }, (_, i) => ({ ad: `U${i}` }));
    expect(yiyecek.ozet(items, bugun).metin).toBe('34');
  });

  test('fatura: en yakın ödenmemiş', () => {
    expect(fatura.ozet([{ tur: 'elektrik', sonOdeme: '2026-12-11', odendi: false }], bugun)).toEqual({ metin: '3 gün', uyari: true });
    expect(fatura.ozet([{ tur: 'su', sonOdeme: '2026-12-05', odendi: false }], bugun)).toEqual({ metin: 'gecikti', uyari: true });
    expect(fatura.ozet([{ tur: 'su', sonOdeme: '2026-12-05', odendi: true }], bugun).metin).toBe('—');
  });

  test('gelir: bu ayın neti', () => {
    const items = [
      { tarih: '2026-12-01', tutar: 62000, yon: 'gelir' },
      { tarih: '2026-12-02', tutar: 18000, yon: 'gider' },
      { tarih: '2026-12-05', tutar: 9450, yon: 'gider' },
      { tarih: '2026-11-20', tutar: 5000, yon: 'gider' },
    ];
    expect(gelir.ozet(items, bugun).metin).toBe('+34.550 ₺');
  });

  test('alis: açık madde sayısı', () => {
    const items = [...Array(7)].map(() => ({ ad: 'x', alindi: false })).concat([{ ad: 'y', alindi: true }, { ad: 'z', alindi: true }]);
    expect(alis.ozet(items, bugun)).toEqual({ metin: '7', uyari: false });
  });

  test.each(moduller.map((m) => [m.id, m]))('%s: boş listede NaN/undefined yok', (_, m) => {
    const { metin } = m.ozet([], bugun);
    expect(metin).not.toMatch(/NaN|undefined|Infinity/);
  });
});

test('satir her bölümde başlık ve değer verir', () => {
  const ornek = {
    ecza: { ad: 'Parol', miktar: 1, birim: 'kutu', skt: '2027-01-05' },
    yiyecek: { ad: 'Süt', miktar: 1, birim: 'lt', yer: 'buzdolabı' },
    fatura: { tur: 'elektrik', sonOdeme: '2026-12-11', odendi: false },
    gelir: { tarih: '2026-12-01', tutar: 62000, yon: 'gelir', kategori: 'maaş' },
    alis: { ad: 'Süt', alindi: false },
  };
  for (const m of moduller) {
    const s = m.satir(ornek[m.id], bugun);
    expect(s.baslik).toBeTruthy();
    expect(typeof s.deger).toBe('string');
    expect(s.deger).not.toMatch(/NaN|undefined/);
  }
});

test('ecza satırı: tarihi olan ilacın miktarı da görünür', () => {
  const s = ecza.satir({ ad: 'Parol', miktar: 1, birim: 'kutu', skt: '2027-01-05' }, bugun);
  expect(s.alt).toBe('1 kutu');
  expect(s.deger).toBe('SKT 05.01.2027');
});

test('yiyecek: uyarı son 5 günde başlar, miktar ve yer uyarıda da görünür', () => {
  const sut = (skt) => yiyecek.satir({ ad: 'Süt', miktar: 1, birim: 'lt', yer: 'buzdolabı', skt }, bugun);
  expect(sut('2026-12-14')).toMatchObject({ uyari: false, alt: '1 lt · buzdolabı' });
  expect(sut('2026-12-13')).toMatchObject({ uyari: true, alt: '1 lt · buzdolabı', deger: 'SKT 13.12.2026' });
  expect(yiyecek.ozet([{ ad: 'Süt', skt: '2026-12-14' }], bugun).uyari).toBe(false);
});
