import { test, expect, vi, beforeEach } from 'vitest';
import { createStore } from '../src/data/store.js';
import { panelKur } from '../src/ui/panel.js';
import alis from '../src/modules/alis.js';
import yiyecek from '../src/modules/yiyecek.js';

let store, panel, el;
const $ = (s) => el.querySelector(s);
beforeEach(() => {
  const m = new Map();
  store = createStore({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) });
  document.body.innerHTML = '<section id="panel"></section>';
  el = document.getElementById('panel');
  panel = panelKur(el, { store, eveDon() {} });
});

test('temizle onay ister ve yalnız alınanları siler', () => {
  store.add('alis', { ad: 'Süt', alindi: false });
  store.add('alis', { ad: 'Ekmek', alindi: true });
  store.add('alis', { ad: 'Un', alindi: true });
  panel.ac(alis);
  expect($('.temizle').textContent).toBe('Alınanları temizle (2)');
  window.confirm = vi.fn(() => false);
  $('.temizle').click();
  expect(store.list('alis')).toHaveLength(3);
  window.confirm = vi.fn(() => true);
  $('.temizle').click();
  expect(store.list('alis').map((x) => x.ad)).toEqual(['Süt']);
  expect($('.temizle').hidden).toBe(true);
});

test('temizle diğer bölümlerde çıkmaz', () => {
  store.add('yiyecek', { ad: 'Süt' });
  panel.ac(yiyecek);
  expect($('.temizle').hidden).toBe(true);
});

test('ekleyen görünür; bilinmiyorsa satır boş kalmaz', () => {
  expect(alis.satir({ ad: 'Süt', ekleyen: 'Kaan' }).alt).toBe('Kaan ekledi');
  expect(alis.satir({ ad: 'Süt' }).alt).toBe('');
});
