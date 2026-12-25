import { test, expect, describe } from 'vitest';
import { faturaKaydet, birAySonra } from '../src/modules/faturaAkisi.js';

const bugun = new Date('2026-12-25T12:00:00');
const acik = { id: 'f1', tur: 'elektrik', tutar: 500, sonOdeme: '2026-12-28', odendi: false, tekrar: true };
const kaydet = (onceki, degisen, ek = {}) =>
  faturaKaydet({ id: 'f1', onceki, degisen, faturalar: onceki ? [onceki] : [], gelirler: [], bugun, ...ek });
const bul = (sonuc, tur, col) => sonuc.islemler.filter((i) => i.tur === tur && i.col === col);

describe('birAySonra', () => {
  test('aynı gün, gelecek ay; yıl döner', () => {
    expect(birAySonra('2026-12-28')).toBe('2027-01-28');
  });
  test('kısa ayda son güne iner, sonra asıl güne döner', () => {
    expect(birAySonra('2027-01-31')).toBe('2027-02-28');
    expect(birAySonra('2027-02-28', 31)).toBe('2027-03-31');
  });
  test('kullanıcı günü elle değiştirdiyse eski gün dayatılmaz', () => {
    expect(birAySonra('2027-02-15', 31)).toBe('2027-03-15');
  });
});

describe('ödendi', () => {
  test('gidere bugünün tarihiyle yazılır', () => {
    const [g] = bul(kaydet(acik, { odendi: true }), 'ekle', 'gelir');
    expect(g).toMatchObject({
      id: 'fatura-f1',
      veri: { tarih: '2026-12-25', tutar: 500, yon: 'gider', kategori: 'fatura', not: 'Elektrik faturası', faturaId: 'f1' },
    });
  });

  test('gelecek ayın faturası tutarsız ve ödenmemiş açılır', () => {
    const [f] = bul(kaydet(acik, { odendi: true }), 'ekle', 'fatura');
    expect(f).toMatchObject({
      id: 'f1-2027-01',
      veri: { tur: 'elektrik', tutar: null, sonOdeme: '2027-01-28', odendi: false, tekrar: true },
    });
  });

  test('zincir ikinci ayda da aynı kökten devam eder', () => {
    const ocak = { ...acik, id: 'f1-2027-01', kok: 'f1', sonOdeme: '2027-01-28' };
    const s = kaydet(ocak, { odendi: true }, { id: ocak.id });
    expect(bul(s, 'ekle', 'fatura')[0].id).toBe('f1-2027-02');
  });

  test('tekrar etmeyen faturanın yenisi açılmaz', () => {
    expect(bul(kaydet({ ...acik, tekrar: false }, { odendi: true }), 'ekle', 'fatura')).toEqual([]);
  });

  test('gelecek ayınki elle girilmişse ikinci kez açılmaz', () => {
    const elle = { id: 'x', tur: 'elektrik', sonOdeme: '2027-01-20', odendi: false };
    expect(bul(kaydet(acik, { odendi: true }, { faturalar: [acik, elle] }), 'ekle', 'fatura')).toEqual([]);
  });

  test('tutar yoksa gider yazılmaz ve söylenir; tutar sonradan girilince yazılır', () => {
    const s = kaydet({ ...acik, tutar: null }, { odendi: true });
    expect(bul(s, 'ekle', 'gelir')).toEqual([]);
    expect(s.mesaj).toMatch(/tutar/i);
    const odenmis = { ...acik, tutar: null, odendi: true, odemeTarihi: '2026-12-25' };
    expect(bul(kaydet(odenmis, { tutar: 430 }), 'ekle', 'gelir')[0].veri.tutar).toBe(430);
  });

  test('yeni eklenen fatura baştan ödenmişse de işler', () => {
    const { id, ...veri } = acik;
    const s = kaydet(null, { ...veri, odendi: true });
    expect(bul(s, 'ekle', 'fatura').map((i) => i.id)).toEqual(['f1', 'f1-2027-01']);
    expect(bul(s, 'ekle', 'gelir')).toHaveLength(1);
  });
});

describe('sonradan düzeltme', () => {
  const odenmis = { ...acik, odendi: true, odemeTarihi: '2026-12-25' };
  const gider = { id: 'fatura-f1', tarih: '2026-12-25', tutar: 500, yon: 'gider', faturaId: 'f1' };
  const sonraki = { id: 'f1-2027-01', kok: 'f1', tur: 'elektrik', tutar: null, sonOdeme: '2027-01-28', odendi: false, tekrar: true };
  const ek = { faturalar: [odenmis, sonraki], gelirler: [gider] };

  test('tutar değişince gider de değişir', () => {
    const s = kaydet(odenmis, { tutar: 520 }, ek);
    expect(bul(s, 'guncelle', 'gelir')).toEqual([{ tur: 'guncelle', col: 'gelir', id: 'fatura-f1', veri: { tutar: 520, not: 'Elektrik faturası' } }]);
    expect(bul(s, 'ekle', 'fatura')).toEqual([]);
  });

  test('ödeme geri alınınca gider ve dokunulmamış yeni ay silinir', () => {
    const s = kaydet(odenmis, { odendi: false }, ek);
    expect(s.islemler.filter((i) => i.tur === 'sil').map((i) => i.id)).toEqual(['fatura-f1', 'f1-2027-01']);
  });

  test('tutarı girilmiş yeni ay, ödeme geri alınınca silinmez', () => {
    const s = kaydet(odenmis, { odendi: false }, { ...ek, faturalar: [odenmis, { ...sonraki, tutar: 610 }] });
    expect(s.islemler.filter((i) => i.tur === 'sil').map((i) => i.id)).toEqual(['fatura-f1']);
  });

  test('özellikten önce ödenmiş eski fatura düzeltilince gider yazılmaz (çift sayım olmasın)', () => {
    const eski = { ...acik, odendi: true };
    const s = kaydet(eski, { tutar: 520 });
    expect(s.islemler).toEqual([{ tur: 'guncelle', col: 'fatura', id: 'f1', veri: { tutar: 520 } }]);
  });
});
