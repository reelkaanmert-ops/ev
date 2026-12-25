import { test, expect, vi, beforeEach } from 'vitest';
import { hesapKur } from '../src/ui/hesap.js';

const KOD = 'abcdefghjkmnpqrs';
let el, cik, kopyala, h;
beforeEach(() => {
  document.body.innerHTML = '<div id="hesap-pencere" hidden></div>';
  el = document.getElementById('hesap-pencere');
  cik = vi.fn();
  kopyala = vi.fn(() => Promise.resolve());
  h = hesapKur(el, { cik, kopyala });
  h.ac({ ad: 'Kaan', kod: KOD });
});
const dugme = (metin) => [...el.querySelectorAll('button')].find((b) => b.textContent.includes(metin));

test('kod kapalı açılır, istenince görünür', () => {
  expect(el.hidden).toBe(false);
  expect(el.textContent).toContain('Kaan');
  expect(el.innerHTML).not.toContain('abcd');
  dugme('Göster').click();
  expect(el.textContent).toContain('abcd-efgh-jkmn-pqrs');
  dugme('Gizle').click();
  expect(el.textContent).not.toContain('abcd');
});

test('kopyala kodu tireli kopyalar ve söyler', async () => {
  dugme('Kopyala').click();
  await new Promise((r) => setTimeout(r, 0));
  expect(kopyala).toHaveBeenCalledWith('abcd-efgh-jkmn-pqrs');
  expect(el.textContent).toContain('Kopyalandı');
});

test('kopyalanamazsa kod görünür, elle seçilebilir', async () => {
  kopyala.mockImplementation(() => Promise.reject(new Error('izin yok')));
  dugme('Kopyala').click();
  await new Promise((r) => setTimeout(r, 0));
  expect(el.textContent).toContain('abcd-efgh-jkmn-pqrs');
});

test('kapanınca kod sayfada kalmaz', () => {
  dugme('Göster').click();
  dugme('Kapat').click();
  expect(el.hidden).toBe(true);
  expect(el.innerHTML).not.toContain('abcd');
});

test('evden çık pencereyi kapatıp cik çağırır', () => {
  dugme('Evden çık').click();
  expect(cik).toHaveBeenCalled();
  expect(el.hidden).toBe(true);
});
