import { test, expect } from 'vitest';
import { donguKur } from '../src/scene/dongu.js';

function sahteRaf() {
  let id = 0;
  const bekleyen = new Map();
  return {
    raf: (cb) => { bekleyen.set(++id, cb); return id; },
    caf: (i) => bekleyen.delete(i),
    calistir(t = 0) { const cbs = [...bekleyen.values()]; bekleyen.clear(); cbs.forEach((cb) => cb(t)); },
    get sayi() { return bekleyen.size; },
  };
}

test('tekrar tekrar başlatılsa da tek döngü kalır', () => {
  const r = sahteRaf();
  let kareler = 0;
  const d = donguKur(() => kareler++, r);
  d.baslat(); d.baslat(); d.baslat();
  expect(r.sayi).toBe(1);
  r.calistir(); r.calistir();
  expect(kareler).toBe(2);
  expect(r.sayi).toBe(1);
});

test('durdur bekleyen kareyi iptal eder, baslat yeniden tek döngü kurar', () => {
  const r = sahteRaf();
  const d = donguKur(() => {}, r);
  d.baslat();
  d.durdur();
  expect(r.sayi).toBe(0);
  d.baslat(); d.baslat();
  expect(r.sayi).toBe(1);
});
