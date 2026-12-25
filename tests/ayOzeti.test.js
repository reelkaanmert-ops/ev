import { test, expect, beforeEach } from 'vitest';
import gelir, { ayDokumu, ayKaydir } from '../src/modules/gelir.js';
import { ayOzetiCiz } from '../src/ui/ayOzeti.js';
import { panelKur } from '../src/ui/panel.js';

const bugun = new Date(2026, 11, 10, 12);
const g = (tarih, tutar, kategori, yon = 'gider') => ({ id: tarih + kategori, tarih, tutar, kategori, yon });
const kayitlar = [
  g('2026-12-01', 62000, 'maaş', 'gelir'),
  g('2026-12-02', 18000, 'kira'),
  g('2026-12-03', 1000, 'market'),
  g('2026-12-09', 500, 'market'),
  g('2026-12-09', 400, 'fatura'),
  g('2026-11-02', 17000, 'kira'),
  g('2026-11-08', 2000, 'market'),
  g('2026-11-10', 300, 'ulaşım'),
  g('2026-11-25', 9000, 'market'),
];

test('ayKaydir yıl sınırını geçer', () => {
  expect(ayKaydir('2027-01', -1)).toBe('2026-12');
  expect(ayKaydir('2026-12', 1)).toBe('2027-01');
});

test('süren ay, geçen ayın aynı gününe kadarıyla karşılaştırılır', () => {
  const d = ayDokumu(kayitlar, bugun);
  expect(d).toMatchObject({ ay: '2026-12', gelir: 62000, gider: 19900, fark: 600, gunSiniri: 10 });
  expect(d.kategoriler).toEqual([
    { ad: 'kira', tutar: 18000, fark: 1000 },
    { ad: 'market', tutar: 1500, fark: -500 },
    { ad: 'fatura', tutar: 400, fark: 400 },
    { ad: 'ulaşım', tutar: 0, fark: -300 },
  ]);
});

test('ileri tarihli kayıt karşılaştırma sınırını uzatır', () => {
  const d = ayDokumu([...kayitlar, g('2026-12-25', 100, 'market')], bugun);
  expect(d.gunSiniri).toBe(25);
  expect(d.fark).toBe(20000 - 28300);
});

test('biten ay ve ayın son günü tam ayla karşılaştırılır', () => {
  expect(ayDokumu(kayitlar, new Date(2026, 11, 31))).toMatchObject({ gunSiniri: null, fark: 19900 - 28300 });
  expect(ayDokumu(kayitlar, new Date(2027, 0, 3), '2026-12')).toMatchObject({ gunSiniri: null, fark: 19900 - 28300 });
  // Şubat'ın son günü: Ocak'ın 29-31'i de sayılır
  const subat = [g('2027-01-31', 50, 'market'), g('2027-02-01', 80, 'market')];
  expect(ayDokumu(subat, new Date(2027, 1, 28)).fark).toBe(30);
});

test('önceki ayda kayıt yoksa fark yok; eksik alanlar bozmaz', () => {
  const d = ayDokumu([{ tarih: '2026-12-01', tutar: 50, yon: 'gider' }, { tutar: 5, yon: 'gider' }], bugun);
  expect(d.fark).toBe(null);
  expect(d.kategoriler).toEqual([{ ad: 'diğer', tutar: 50, fark: null }]);
  expect(ayOzetiCiz(d, () => {}).textContent).toMatch(/kayıt yok/);
});

test('özet metni', () => {
  const metin = ayOzetiCiz(ayDokumu(kayitlar, bugun), () => {}).textContent;
  expect(metin).toContain('Aralık 2026');
  expect(metin).toContain('Gider Kasım ayının ilk 10 gününe göre 600 ₺ fazla');
  expect(metin).not.toMatch(/NaN|undefined/);
});

let el;
beforeEach(() => { document.body.innerHTML = '<section id="panel"></section>'; el = document.getElementById('panel'); });

test('panel: ay değişir, aramada özet gizlenir', () => {
  const simdi = new Date();
  const buAy = `${simdi.getFullYear()}-${String(simdi.getMonth() + 1).padStart(2, '0')}`;
  const items = [g(`${buAy}-01`, 100, 'market'), g(`${ayKaydir(buAy, -1)}-01`, 70, 'kira')];
  const p = panelKur(el, { store: { subscribe: (_, cb) => { cb(items); return () => {}; } }, eveDon() {} });
  p.ac(gelir);
  const [geri, ileri] = el.querySelectorAll('.ay-ust button');
  expect(ileri.disabled).toBe(true);
  geri.click();
  expect(el.querySelector('.ay-kategoriler').textContent).toContain('Kira');
  expect(el.querySelector('.ay-ust button').disabled).toBe(true);
  const ara = el.querySelector('.arama');
  ara.value = 'kira';
  ara.dispatchEvent(new Event('input'));
  expect(el.querySelector('.ay-ozeti')).toBe(null);
});
