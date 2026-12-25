import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { duvarlar, ODALAR, KAPILAR, PENCERELER } from '../src/scene/plan.js';
import { evKur } from '../src/scene/ev.js';
import { moduller } from '../src/modules/index.js';

const ortusur = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];

describe('kat planı', () => {
  const d = duvarlar();
  it('duvarlar odaları ve iç kapıları kapatmaz', () => {
    const bos = [...Object.values(ODALAR).map((o) => o.r), ...KAPILAR.filter((k) => !k.giris).map((k) => k.g)];
    for (const p of d) for (const b of bos) expect(ortusur(p.r, b), `${p.r} / ${b}`).toBe(false);
  });
  it('duvar parçaları üst üste binmez', () => {
    d.forEach((a, i) => d.slice(i + 1).forEach((b) => expect(ortusur(a.r, b.r)).toBe(false)));
  });
  it('bütün pencereler ve tek giriş duvarda yer alır', () => {
    const alan = (t) => d.filter((p) => p.tur === t).reduce((s, p) => s + p.r[2] * p.r[3], 0);
    expect(alan('pencere')).toBe(PENCERELER.reduce((s, p) => s + p[2] * p[3], 0));
    expect(d.filter((p) => p.tur === 'giris').length).toBeGreaterThan(0);
  });
});

describe('3D ev', () => {
  const scene = new THREE.Scene();
  const ev = evKur(scene);
  scene.updateMatrixWorld(true);
  it('her bölümün tıklanan nesnesi ve kamera noktası var', () => {
    for (const m of moduller) {
      expect(ev.nesneler[m.nesne]?.isMesh, m.nesne).toBe(true);
      const n = ev.noktalar[m.nesne];
      for (const k of ['p', 'kamera', 'hedef']) expect(n[k].every(Number.isFinite), `${m.nesne}.${k}`).toBe(true);
    }
  });
  it('etiket noktası nesnesinin yanında durur', () => {
    for (const m of moduller) {
      const kutu = new THREE.Box3().setFromObject(ev.nesneler[m.nesne]);
      expect(kutu.distanceToPoint(new THREE.Vector3(...ev.noktalar[m.nesne].p)), m.nesne).toBeLessThan(0.6);
    }
  });
});
