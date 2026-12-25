import { test, expect, vi } from 'vitest';
import { createFirestoreStore } from '../src/data/firestoreStore.js';

function sahteFs({ setDoc = () => new Promise(() => {}) } = {}) {
  let sayac = 0;
  const fs = {
    collection: vi.fn((db, ...yol) => ({ yol: yol.join('/') })),
    // Gerçek Firestore gibi: yeni kimlik yalnız tek argümanla üretilir; açık undefined hata verir.
    doc: vi.fn(function (ref, id) {
      if (arguments.length > 1 && id === undefined) throw new Error('Function doc() cannot be called with an empty path.');
      const kimlik = arguments.length === 1 ? `yeni${++sayac}` : id;
      return { id: kimlik, yol: `${ref.yol}/${kimlik}` };
    }),
    onSnapshot: vi.fn(),
    setDoc: vi.fn(setDoc),
    updateDoc: vi.fn(() => Promise.resolve()),
    deleteDoc: vi.fn(() => Promise.resolve()),
  };
  return fs;
}

test('subscribe anlık görüntüyü {id, ...data} listesine çevirir', () => {
  const fs = sahteFs();
  const birak = vi.fn();
  fs.onSnapshot.mockImplementation((ref, ok) => {
    ok({ docs: [{ id: 'a', data: () => ({ ad: 'Parol' }) }] });
    return birak;
  });
  const s = createFirestoreStore({ db: {}, ev: 'ev1', ad: 'Kaan', hataBildir() {}, fs });
  const cb = vi.fn();
  const kapat = s.subscribe('ecza', cb);
  expect(fs.collection).toHaveBeenCalledWith({}, 'evler', 'ev1', 'ecza');
  expect(cb).toHaveBeenCalledWith([{ id: 'a', ad: 'Parol' }]);
  kapat();
  expect(birak).toHaveBeenCalled();
});

test('add sunucu onayını beklemeden döner (çevrimdışı)', () => {
  const fs = sahteFs(); // setDoc hiç çözülmez
  const s = createFirestoreStore({ db: {}, ev: 'ev1', ad: 'Kaan', hataBildir() {}, fs });
  const k = s.add('alis', { ad: 'Süt', miktar: undefined });
  expect(k.id).toBe('yeni1');
  const [, veri] = fs.setDoc.mock.calls[0];
  expect(veri).toMatchObject({ ad: 'Süt', miktar: null, ekleyen: 'Kaan' });
  expect(veri.olusturma).toBeTruthy();
  expect(veri.id).toBeUndefined();
});

test('reddedilen yazma bildirilir', async () => {
  const hataBildir = vi.fn();
  const fs = sahteFs({ setDoc: () => Promise.reject(Object.assign(new Error('x'), { code: 'permission-denied' })) });
  const s = createFirestoreStore({ db: {}, ev: 'ev1', ad: 'Kaan', hataBildir, fs });
  s.add('alis', { ad: 'Süt' });
  await new Promise((r) => setTimeout(r, 0));
  expect(hataBildir).toHaveBeenCalledWith(expect.stringMatching(/kaydedilemedi/i));
});

test('update yalnız patch alanlarını, id olmadan gönderir', () => {
  const fs = sahteFs();
  const s = createFirestoreStore({ db: {}, ev: 'ev1', ad: 'Kaan', hataBildir() {}, fs });
  s.update('alis', 'k1', { alindi: true, id: 'k1' });
  const [ref, patch] = fs.updateDoc.mock.calls[0];
  expect(ref.yol).toBe('evler/ev1/alis/k1');
  expect(patch).toEqual({ alindi: true });
});

test('remove deleteDoc çağırır', () => {
  const fs = sahteFs();
  const s = createFirestoreStore({ db: {}, ev: 'ev1', ad: 'Kaan', hataBildir() {}, fs });
  s.remove('alis', 'k1');
  expect(fs.deleteDoc.mock.calls[0][0].yol).toBe('evler/ev1/alis/k1');
});

test('ev kodu olmadan store kurulmaz', () => {
  expect(() => createFirestoreStore({ db: {}, ad: 'Kaan', hataBildir() {}, fs: sahteFs() })).toThrow();
});

test('eşin sildiği kaydı düzenlemek "silinmiş" der', async () => {
  const hataBildir = vi.fn();
  const fs = sahteFs();
  fs.updateDoc.mockImplementation(() => Promise.reject(Object.assign(new Error('x'), { code: 'not-found' })));
  const s = createFirestoreStore({ db: {}, ev: 'ev1', ad: 'Kaan', hataBildir, fs });
  s.update('alis', 'k1', { alindi: true });
  await new Promise((r) => setTimeout(r, 0));
  expect(hataBildir).toHaveBeenCalledWith('Kaydedilemedi: kayıt silinmiş.');
});

test('toplu bütün yazmaları tek pakette gönderir', () => {
  const fs = sahteFs();
  const paket = { set: vi.fn(), update: vi.fn(), delete: vi.fn(), commit: vi.fn(() => new Promise(() => {})) };
  fs.writeBatch = vi.fn(() => paket);
  const s = createFirestoreStore({ db: {}, ev: 'ev1', ad: 'Kaan', hataBildir() {}, fs });
  s.toplu([
    { tur: 'ekle', col: 'gelir', id: 'fatura-f1', veri: { tutar: 5, not: undefined } },
    { tur: 'guncelle', col: 'fatura', id: 'f1', veri: { odendi: true } },
    { tur: 'sil', col: 'fatura', id: 'f2' },
  ]);
  const [ref, veri] = paket.set.mock.calls[0];
  expect(ref.yol).toBe('evler/ev1/gelir/fatura-f1');
  expect(veri).toMatchObject({ tutar: 5, not: null, ekleyen: 'Kaan' });
  expect(paket.update.mock.calls[0][1]).toEqual({ odendi: true });
  expect(paket.delete.mock.calls[0][0].yol).toBe('evler/ev1/fatura/f2');
  expect(paket.commit).toHaveBeenCalledTimes(1);
  expect(s.yeniKimlik('fatura')).toBe('yeni1');
});

test('toplu reddedilirse bildirilir', async () => {
  const hataBildir = vi.fn();
  const fs = sahteFs();
  const red = Object.assign(new Error('x'), { code: 'permission-denied' });
  fs.writeBatch = () => ({ set() {}, commit: () => Promise.reject(red) });
  const s = createFirestoreStore({ db: {}, ev: 'ev1', ad: 'Kaan', hataBildir, fs });
  s.toplu([{ tur: 'ekle', col: 'gelir', id: 'a', veri: {} }]);
  await new Promise((r) => setTimeout(r, 0));
  expect(hataBildir).toHaveBeenCalledWith('Kaydedilemedi: izin yok.');
});
