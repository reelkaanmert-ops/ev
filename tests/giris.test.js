import { test, expect, vi, beforeEach } from 'vitest';
import { baglantiHataMetni, kodEkraniKur, bildir } from '../src/ui/giris.js';
import { kodUret } from '../src/lib/evKodu.js';

beforeEach(() => {
  document.body.innerHTML = '<div id="giris" hidden></div><div id="bildirim" hidden></div>';
});

function doldur(el, kod, ad) {
  el.querySelector('#ev-kodu').value = kod;
  el.querySelector('#ev-ad').value = ad;
  el.querySelector('form').dispatchEvent(new Event('submit', { cancelable: true }));
  return new Promise((r) => setTimeout(r, 0));
}

test('bağlantı hataları Türkçe mesaja çevrilir', () => {
  expect(baglantiHataMetni('auth/network-request-failed')).toBe('İnternet bağlantısı yok. Bağlanınca tekrar dene.');
  expect(baglantiHataMetni('auth/admin-restricted-operation')).toBe("Firebase'de anonim giriş henüz açılmamış.");
  expect(baglantiHataMetni('auth/operation-not-allowed')).toBe("Firebase'de anonim giriş henüz açılmamış.");
  expect(baglantiHataMetni('baska')).toBe('Bağlanılamadı. Tekrar dene.');
});

test('hatalı kod bağlanmayı denemez', async () => {
  const el = document.getElementById('giris');
  const baglan = vi.fn();
  kodEkraniKur(el, { baglan }).goster();
  await doldur(el, 'abcd-efgh-jkmn-pqrs', 'Kaan');
  expect(baglan).not.toHaveBeenCalled();
  expect(el.querySelector('.form-hata').textContent).toBe('Kod hatalı. Harfleri kontrol et.');
});

test('ad boşsa sorulur', async () => {
  const el = document.getElementById('giris');
  const baglan = vi.fn();
  kodEkraniKur(el, { baglan }).goster();
  await doldur(el, kodUret(), '  ');
  expect(baglan).not.toHaveBeenCalled();
  expect(el.querySelector('.form-hata').textContent).toBe('Adını yaz.');
});

test('doğru kod ve adla bağlanır; hata olursa mesaj ve düğme geri gelir', async () => {
  const el = document.getElementById('giris');
  const kod = kodUret();
  const baglan = vi.fn(() => Promise.reject(Object.assign(new Error('x'), { code: 'auth/network-request-failed' })));
  const ekran = kodEkraniKur(el, { baglan });
  ekran.goster();
  expect(el.hidden).toBe(false);
  await doldur(el, kod.toUpperCase(), ' Kaan ');
  expect(baglan).toHaveBeenCalledWith(kod.replaceAll('-', ''), 'Kaan');
  expect(el.querySelector('.form-hata').textContent).toBe('İnternet bağlantısı yok. Bağlanınca tekrar dene.');
  expect(el.querySelector('button[type=submit]').disabled).toBe(false);
  ekran.gizle();
  expect(el.hidden).toBe(true);
});

test('bildir mesajı gösterir ve 4 saniye sonra gizler', () => {
  vi.useFakeTimers();
  bildir('Kaydedilemedi: izin yok.');
  const b = document.getElementById('bildirim');
  expect(b.hidden).toBe(false);
  expect(b.textContent).toBe('Kaydedilemedi: izin yok.');
  vi.advanceTimersByTime(4100);
  expect(b.hidden).toBe(true);
  vi.useRealTimers();
});
