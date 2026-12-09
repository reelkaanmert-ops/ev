import { test, expect } from 'vitest';
import { paraYaz, paraOku, tarihYaz, gunFarki } from '../src/lib/bicim.js';

test('paraYaz Türkçe biçim', () => {
  expect(paraYaz(1250.5)).toBe('1.250,50 ₺');
  expect(paraYaz(-18000)).toBe('−18.000,00 ₺');
});

test('paraOku', () => {
  expect(paraOku('1.250,50')).toBe(1250.5);
  expect(paraOku('62000')).toBe(62000);
  expect(paraOku('abc')).toBeNull();
  expect(paraOku('')).toBeNull();
});

test('tarihYaz', () => {
  expect(tarihYaz('2027-01-05')).toBe('05.01.2027');
});

test('gunFarki', () => {
  expect(gunFarki('2026-12-11', new Date('2026-12-08'))).toBe(3);
  expect(gunFarki('2026-12-01', new Date('2026-12-08'))).toBe(-7);
});

import { geceYarisinaMs } from '../src/lib/bicim.js';
test('geceYarisinaMs yerel gece yarısına kalan süre', () => {
  expect(geceYarisinaMs(new Date(2026, 11, 8, 23, 59, 0))).toBe(60000);
  expect(geceYarisinaMs(new Date(2026, 11, 8, 0, 0, 0))).toBe(86400000);
});
