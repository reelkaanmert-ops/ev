import { test, expect } from 'vitest';
import { kodUret, kodCoz, kodYaz } from '../src/lib/evKodu.js';

test('üretilen kod 4x4 gruptur ve geçerlidir', () => {
  for (let i = 0; i < 50; i++) {
    const k = kodUret();
    expect(k).toMatch(/^[a-z2-9]{4}-[a-z2-9]{4}-[a-z2-9]{4}-[a-z2-9]{4}$/);
    expect(k).not.toMatch(/[01ilo]/);
    expect(kodCoz(k)).toBe(k.replaceAll('-', ''));
  }
});

test('büyük harf, boşluk ve tiresiz yazım kabul edilir', () => {
  const k = kodUret();
  const yalin = k.replaceAll('-', '');
  expect(kodCoz(` ${k.toUpperCase()} `)).toBe(yalin);
  expect(kodCoz(yalin)).toBe(yalin);
  expect(kodCoz(yalin.match(/.{4}/g).join(' '))).toBe(yalin);
});

test('tek harf hatası ve eksik kod reddedilir', () => {
  const yalin = kodUret().replaceAll('-', '');
  const harfler = 'abcdefghjkmnpqrstuvwxyz23456789';
  for (let i = 0; i < 16; i++) {
    const yeni = harfler[(harfler.indexOf(yalin[i]) + 1) % harfler.length];
    expect(kodCoz(yalin.slice(0, i) + yeni + yalin.slice(i + 1))).toBeNull();
  }
  expect(kodCoz(yalin.slice(0, 15))).toBeNull();
  expect(kodCoz('')).toBeNull();
  expect(kodCoz('abcd-efgh-jkmn-pqr!')).toBeNull();
});

test('yan yana iki harfin yer değiştirmesi reddedilir', () => {
  let yalin;
  do yalin = kodUret().replaceAll('-', ''); while (yalin[3] === yalin[4]);
  const takas = yalin.slice(0, 3) + yalin[4] + yalin[3] + yalin.slice(5);
  expect(kodCoz(takas)).toBeNull();
});

test('kodYaz tiresiz kodu gruplar', () => {
  expect(kodYaz('abcdefghjkmnpqrs')).toBe('abcd-efgh-jkmn-pqrs');
});
