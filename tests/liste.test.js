import { test, expect, vi } from 'vitest';
import { listeCiz } from '../src/ui/liste.js';
import alis from '../src/modules/alis.js';
import ecza from '../src/modules/ecza.js';

test('alınacaklarda satıra dokunmak işaretler, düzenle düğmesi formu açar', () => {
  const alindiDegistir = vi.fn(), duzenle = vi.fn();
  const item = { id: '1', ad: 'Süt', alindi: false };
  const el = listeCiz(alis, [item], { alindiDegistir, duzenle, ekle() {} });
  el.querySelector('.satir').click();
  expect(alindiDegistir).toHaveBeenCalledWith(item);
  expect(duzenle).not.toHaveBeenCalled();
  el.querySelector('.satir .duzenle').click();
  expect(duzenle).toHaveBeenCalledWith(item);
  expect(alindiDegistir).toHaveBeenCalledTimes(1);
});

test('diğer bölümlerde satıra dokunmak düzenler', () => {
  const duzenle = vi.fn();
  const item = { id: '1', ad: 'Parol' };
  listeCiz(ecza, [item], { duzenle, ekle() {} }).querySelector('.satir').click();
  expect(duzenle).toHaveBeenCalledWith(item);
});

test('miktar satırda görünür ve aramayla bulunur', () => {
  const item = { id: '1', ad: 'Parol', miktar: 1, birim: 'kutu', skt: '2030-01-05' };
  const el = listeCiz(ecza, [item], { duzenle() {}, ekle() {}, arama: 'kutu' });
  expect(el.querySelector('.satir').textContent).toContain('1 kutu');
});
