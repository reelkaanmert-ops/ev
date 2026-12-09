import { test, expect, vi } from 'vitest';
import { firebaseHazirMi, firebaseKullanilsinMi } from '../src/data/firebase.js';
import { degisebilirStore } from '../src/data/degisebilir.js';

test('firebaseHazirMi yalnız gerekli alanlar doluysa true', () => {
  expect(firebaseHazirMi(null)).toBe(false);
  expect(firebaseHazirMi({ apiKey: 'x' })).toBe(false);
  expect(firebaseHazirMi({ apiKey: 'x', projectId: 'y', appId: 'z' })).toBe(true);
});

function sahteStore(veri) {
  const kapatilan = [];
  return {
    kapatilan,
    subscribe: vi.fn((col, cb) => { cb(veri[col] ?? []); return () => kapatilan.push(col); }),
    add: vi.fn(() => ({ id: 'y' })),
    update: vi.fn(),
    remove: vi.fn(),
  };
}

test('store yokken abone boş liste alır, yazma hata verir', () => {
  const s = degisebilirStore();
  const cb = vi.fn();
  s.subscribe('alis', cb);
  expect(cb).toHaveBeenLastCalledWith([]);
  expect(() => s.add('alis', { ad: 'x' })).toThrow();
});

test('store bağlanınca aboneler yeniden bağlanır, çıkışta veri temizlenir', () => {
  const s = degisebilirStore();
  const cb = vi.fn();
  s.subscribe('alis', cb);
  const ic = sahteStore({ alis: [{ id: 'a', ad: 'Süt' }] });
  s.bagla(ic);
  expect(cb).toHaveBeenLastCalledWith([{ id: 'a', ad: 'Süt' }]);
  s.add('alis', { ad: 'Ekmek' });
  expect(ic.add).toHaveBeenCalledWith('alis', { ad: 'Ekmek' });
  s.bagla(null); // çıkış
  expect(ic.kapatilan).toEqual(['alis']);
  expect(cb).toHaveBeenLastCalledWith([]); // önceki kişinin verisi ekranda kalmaz
});

test('abonelik bırakılınca iç abonelik de kapanır ve yeniden bağlanmaz', () => {
  const s = degisebilirStore();
  const ic = sahteStore({});
  s.bagla(ic);
  const birak = s.subscribe('ecza', () => {});
  birak();
  expect(ic.kapatilan).toEqual(['ecza']);
  const ic2 = sahteStore({});
  s.bagla(ic2);
  expect(ic2.subscribe).not.toHaveBeenCalled();
});

test('geliştirmede gerçek veriye yalnız istenirse bağlanılır', () => {
  const ayar = { apiKey: 'x', projectId: 'y', appId: 'z' };
  expect(firebaseKullanilsinMi(ayar, { dev: false })).toBe(true);
  expect(firebaseKullanilsinMi(ayar, { dev: true })).toBe(false);
  expect(firebaseKullanilsinMi(ayar, { dev: true, zorla: '1' })).toBe(true);
  expect(firebaseKullanilsinMi(null, { dev: false })).toBe(false);
});
