import { test, expect, vi, beforeEach } from 'vitest';
import { girisHataMetni, girisKur, bildir } from '../src/ui/giris.js';

beforeEach(() => {
  document.body.innerHTML = '<div id="giris" hidden></div><div id="bildirim" hidden></div>';
});

test('Firebase hata kodları Türkçe mesaja çevrilir', () => {
  expect(girisHataMetni('auth/invalid-credential')).toBe('E-posta ya da şifre yanlış.');
  expect(girisHataMetni('auth/network-request-failed')).toBe('İnternet bağlantısı yok.');
  expect(girisHataMetni('auth/too-many-requests')).toBe('Çok fazla deneme. Biraz bekleyin.');
  expect(girisHataMetni('auth/baska-bir-sey')).toBe('Giriş yapılamadı.');
});

test('giriş reddedilince mesaj görünür, düğme yeniden etkin olur', async () => {
  const el = document.getElementById('giris');
  const girisYap = vi.fn(() => Promise.reject(Object.assign(new Error('x'), { code: 'auth/invalid-credential' })));
  const g = girisKur(el, { girisYap });
  g.goster();
  expect(el.hidden).toBe(false);
  el.querySelector('input[type=email]').value = 'a@b.c';
  el.querySelector('input[type=password]').value = '123456';
  el.querySelector('form').dispatchEvent(new Event('submit', { cancelable: true }));
  await new Promise((r) => setTimeout(r, 0));
  expect(girisYap).toHaveBeenCalledWith('a@b.c', '123456');
  expect(el.querySelector('.form-hata').textContent).toBe('E-posta ya da şifre yanlış.');
  expect(el.querySelector('button[type=submit]').disabled).toBe(false);
});

test('başarılı girişte şifre alanı temizlenir', async () => {
  const el = document.getElementById('giris');
  const g = girisKur(el, { girisYap: () => Promise.resolve() });
  g.goster();
  el.querySelector('input[type=email]').value = 'a@b.c';
  el.querySelector('input[type=password]').value = '123456';
  el.querySelector('form').dispatchEvent(new Event('submit', { cancelable: true }));
  await new Promise((r) => setTimeout(r, 0));
  expect(el.querySelector('input[type=password]').value).toBe('');
  g.gizle();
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
