import { test, expect } from 'vitest';
import { formCiz, formOku } from '../src/ui/form.js';
import ecza from '../src/modules/ecza.js';
import gelir from '../src/modules/gelir.js';
import alis from '../src/modules/alis.js';

function doldur(form, ad, deger) {
  const el = form.elements.namedItem(ad);
  if (el.type === 'checkbox') el.checked = deger;
  else el.value = deger;
}

test('zorunlu alan boşsa hata', () => {
  const f = formCiz(ecza);
  const { hatalar } = formOku(ecza, f);
  expect(hatalar.ad).toBeTruthy();
});

test('Türkçe tutar okunur', () => {
  const f = formCiz(gelir);
  doldur(f, 'tutar', '1.250,50');
  doldur(f, 'tarih', '2026-12-08');
  const { veri, hatalar } = formOku(gelir, f);
  expect(hatalar.tutar).toBeUndefined();
  expect(veri.tutar).toBe(1250.5);
});

test('geçersiz tutar hata verir', () => {
  const f = formCiz(gelir);
  doldur(f, 'tutar', 'abc');
  expect(formOku(gelir, f).hatalar.tutar).toBeTruthy();
});

test('tarih ISO biçiminde okunur', () => {
  const f = formCiz(ecza);
  doldur(f, 'ad', 'Parol');
  doldur(f, 'skt', '2027-01-05');
  const { veri, hatalar } = formOku(ecza, f);
  expect(hatalar).toEqual({});
  expect(veri.skt).toBe('2027-01-05');
});

test('var olan kayıtla form dolu gelir', () => {
  const f = formCiz(ecza, { ad: 'Parol', miktar: 2, birim: 'kutu', skt: '2027-01-05' });
  expect(f.elements.namedItem('ad').value).toBe('Parol');
  expect(f.elements.namedItem('skt').value).toBe('2027-01-05');
  expect(f.elements.namedItem('birim').value).toBe('kutu');
});

test('onay ve gizli alanlar', () => {
  const f = formCiz(alis);
  doldur(f, 'ad', 'Süt');
  doldur(f, 'alindi', true);
  const { veri } = formOku(alis, f);
  expect(veri).toMatchObject({ ad: 'Süt', alindi: true, kaynak: 'elle' });
});

test('bugün varsayılanı', () => {
  const f = formCiz(gelir);
  expect(f.elements.namedItem('tarih').value).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});
