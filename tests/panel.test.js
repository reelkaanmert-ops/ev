import { test, expect, vi, beforeEach } from 'vitest';
import { panelKur } from '../src/ui/panel.js';
import alis from '../src/modules/alis.js';

function sahteStore(items = []) {
  const dinleyiciler = [];
  return {
    list: vi.fn(() => { throw new Error('UI store.list kullanmamalı'); }),
    subscribe: (col, cb) => { dinleyiciler.push(cb); cb(items); return () => {}; },
    add: vi.fn(() => { throw new Error('kota doldu'); }),
    update: vi.fn(),
    remove: vi.fn(),
    yay: (yeni) => dinleyiciler.forEach((cb) => cb(yeni)),
  };
}

let el;
beforeEach(() => { document.body.innerHTML = '<section id="panel"></section>'; el = document.getElementById('panel'); });

test('arama son gelen listeyi kullanır, store.list çağrılmaz', () => {
  const store = sahteStore([{ id: '1', ad: 'Süt' }, { id: '2', ad: 'Ekmek' }]);
  const p = panelKur(el, { store, eveDon() {} });
  p.ac(alis);
  const ara = el.querySelector('.arama');
  ara.value = 'ekm';
  ara.dispatchEvent(new Event('input'));
  expect([...el.querySelectorAll('.satir .b')].map((b) => b.textContent)).toEqual(['Ekmek']);
});

test('kayıt hatası: form açık kalır ve mesaj gösterir', async () => {
  const store = sahteStore([]);
  const p = panelKur(el, { store, eveDon() {} });
  p.ac(alis);
  el.querySelector('.bos .dugme').click();
  const form = el.querySelector('form');
  form.elements.namedItem('ad').value = 'Süt';
  form.dispatchEvent(new Event('submit', { cancelable: true }));
  await new Promise((r) => setTimeout(r, 0));
  expect(el.querySelector('form')).toBeTruthy();
  expect(el.querySelector('.form-hata').textContent).toMatch(/kaydedilemedi/i);
});

test('pointercancel sürüklemeyi sıfırlar', () => {
  const eveDon = vi.fn();
  const p = panelKur(el, { store: sahteStore([]), eveDon });
  p.ac(alis);
  const t = el.querySelector('.tutamak');
  const ev = (tur, y) => { const e = new Event(tur); e.clientY = y; e.pointerId = 1; t.dispatchEvent(e); };
  ev('pointerdown', 500);
  ev('pointercancel', 500);
  ev('pointerup', 600);
  expect(eveDon).not.toHaveBeenCalled();
  expect(p.durum).toBe('yarim');
});

test('form açıkken aşağı kaydırmak eve dönmez (yazılanlar kaybolmasın)', () => {
  const eveDon = vi.fn();
  const p = panelKur(el, { store: sahteStore([]), eveDon });
  p.ac(alis);
  el.querySelector('.arac .dugme').click(); // + Ekle → form açılır
  expect(el.querySelector('form')).toBeTruthy();
  const t = el.querySelector('.tutamak');
  const ev = (tur, y) => { const e = new Event(tur); e.clientY = y; e.pointerId = 1; t.dispatchEvent(e); };
  ev('pointerdown', 300); ev('pointerup', 400); // tam → yarım
  ev('pointerdown', 300); ev('pointerup', 400); // yarımdan da aşağı
  expect(eveDon).not.toHaveBeenCalled();
  expect(p.durum).toBe('yarim');
});
