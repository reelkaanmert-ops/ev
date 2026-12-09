import { test, expect, vi } from 'vitest';
import { createStore } from '../src/data/store.js';

function sahteBackend() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    _m: m,
  };
}

test('add → list, id ve olusturma alanı', () => {
  const s = createStore(sahteBackend());
  const k = s.add('ecza', { ad: 'Parol' });
  expect(k.id).toBeTruthy();
  expect(k.olusturma).toBeTruthy();
  expect(s.list('ecza')).toEqual([k]);
});

test('update yalnız verilen alanları değiştirir', () => {
  const s = createStore(sahteBackend());
  const k = s.add('ecza', { ad: 'Parol', miktar: 2 });
  s.update('ecza', k.id, { miktar: 1 });
  expect(s.list('ecza')[0]).toMatchObject({ ad: 'Parol', miktar: 1 });
});

test('remove', () => {
  const s = createStore(sahteBackend());
  const k = s.add('alis', { ad: 'Süt' });
  s.remove('alis', k.id);
  expect(s.list('alis')).toEqual([]);
});

test('subscribe her değişiklikte güncel listeyle çağrılır', () => {
  const s = createStore(sahteBackend());
  const cb = vi.fn();
  const birak = s.subscribe('alis', cb);
  expect(cb).toHaveBeenLastCalledWith([]);
  const k = s.add('alis', { ad: 'Süt' });
  expect(cb).toHaveBeenLastCalledWith([k]);
  birak();
  s.add('alis', { ad: 'Ekmek' });
  expect(cb).toHaveBeenCalledTimes(2);
});

test('bozuk JSON çökertmez', () => {
  const b = sahteBackend();
  b.setItem('ev.v1.ecza', '{bozuk');
  const s = createStore(b);
  expect(s.list('ecza')).toEqual([]);
});

test('yanlış şekilli JSON (null/sayı öğeler) ayıklanır', () => {
  const b = sahteBackend();
  b.setItem('ev.v1.ecza', JSON.stringify([null, 1, 'x', { ad: 'Parol', id: 'a' }]));
  expect(createStore(b).list('ecza')).toEqual([{ ad: 'Parol', id: 'a' }]);
});
