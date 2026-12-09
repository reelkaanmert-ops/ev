// Low-poly maket ev. Ölçüler ve renkler onaylanan deneme sürümünden (ev-3d-deneme.html).
import * as THREE from 'three';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, flatShading: true, ...o });

/**
 * @returns {{ nesneler: Record<string, THREE.Mesh>, noktalar: Record<string, {p:number[], kamera:number[], hedef:number[], dx:number, dy:number}>, kapi: THREE.Group }}
 */
export function evKur(scene) {
  function kutu(w, h, d, x, y, z, mat) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y + h / 2, z);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    return m;
  }

  // kaide
  kutu(16, 0.5, 12, 0, -0.5, 0, M(0x2a3558));
  kutu(16.4, 0.12, 12.4, 0, -0.62, 0, M(0x1d2645));

  // zeminler: salon, yatak, hol, mutfak, banyo
  [[6, 5, -3, -1.5, 0xd8b68a], [5, 3, -3.5, 2.5, 0xc89f76], [3, 3, 0.5, 2.5, 0xbdb3a4], [6, 4, 3, -2, 0xe9e3d6], [4, 4, 4, 2, 0xa6d2d4]]
    .forEach(([w, d, x, z, c]) => kutu(w, 0.08, d, x, 0, z, M(c)));

  // duvarlar
  const W = M(0xf3ede2), H = 2.6, L = 1.0, I = 1.6, T = 0.15;
  kutu(12.15, H, T, 0, 0, -4, W); kutu(T, H, 8.15, -6, 0, 0, W);
  kutu(6, L, T, -3, 0, 4, W); kutu(5, L, T, 3.5, 0, 4, W); kutu(T, L, 8.15, 6, 0, 0, W);
  kutu(4, I, T, 4, 0, 0, W);
  kutu(T, I, 2, 2, 0, 1, W); kutu(T, I, 1, 2, 0, 3.5, W);
  kutu(3.6, I, T, -4.2, 0, 1, W);
  kutu(T, I, 1.2, -1, 0, 1.6, W); kutu(T, I, 0.9, -1, 0, 3.55, W);
  [-4.5, -1.5].forEach((x) => kutu(1.4, 1, 0.05, x, 1.1, -3.92, M(0x9fd0ff, { emissive: 0x2a5a88, emissiveIntensity: 0.5, roughness: 0.2 })));

  // salon
  kutu(3.2, 0.03, 2.2, -3, 0.08, -1.3, M(0xb5543b));
  kutu(2.8, 0.45, 0.9, -3, 0, 0.35, M(0x4d6a8f)); kutu(2.8, 0.55, 0.25, -3, 0.45, 0.72, M(0x4d6a8f));
  kutu(1.2, 0.4, 0.6, -3, 0, -1.3, M(0x8a5a3c));
  kutu(2.4, 0.5, 0.45, -3, 0, -3.7, M(0x5a4636)); kutu(1.8, 1, 0.07, -3, 0.75, -3.85, M(0x111318, { roughness: 0.3 }));
  const masa = kutu(0.8, 0.75, 1.6, -5.5, 0, -2.6, M(0x7a5232));
  kutu(0.45, 0.03, 0.32, -5.45, 0.75, -2.6, M(0x9aa3ad));
  kutu(0.03, 0.3, 0.45, -5.68, 0.78, -2.6, M(0x222233, { emissive: 0x4fd1a5, emissiveIntensity: 0.8 }));
  kutu(0.5, 0.45, 0.5, -4.8, 0, -2.6, M(0x333a4a));
  const saksi = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.4, 7), M(0xc9734a));
  saksi.position.set(-0.6, 0.2, -3.5); scene.add(saksi);
  const yaprak = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), M(0x4f9a5c));
  yaprak.position.set(-0.6, 0.75, -3.5); yaprak.castShadow = true; scene.add(yaprak);

  // yatak odası
  kutu(2, 0.5, 1.7, -4.6, 0, 2.9, M(0xe6e1f0)); kutu(0.5, 0.15, 1.4, -5.4, 0.5, 2.9, M(0xffffff)); kutu(1.1, 0.08, 1.7, -4.1, 0.5, 2.9, M(0x6f7fc4));

  // mutfak
  kutu(4.4, 0.9, 0.7, 2.6, 0, -3.6, M(0x6b7f99)); kutu(4.5, 0.06, 0.78, 2.6, 0.9, -3.6, M(0xf5f4ef));
  const buzdolabi = kutu(0.9, 2.1, 0.8, 5.4, 0, -3.5, M(0xdfe7ef, { metalness: 0.25, roughness: 0.4 }));
  kutu(0.04, 0.6, 0.04, 4.93, 1.2, -3.2, M(0x9aa3ad));
  kutu(2, 0.9, 1, 2.6, 0, -1.5, M(0x6b7f99)); kutu(2.1, 0.06, 1.1, 2.6, 0.9, -1.5, M(0xf5f4ef));
  [2.1, 3.1].forEach((x) => kutu(0.25, 0.12, 0.25, x, 0.96, -1.5, M(0xe0a040)));

  // banyo
  kutu(1, 0.85, 0.5, 4.5, 0, 0.32, M(0xffffff));
  const eczaDolabi = kutu(0.9, 0.62, 0.22, 4.5, 0.98, 0.19, M(0xf8f8f8, { roughness: 0.3 }));
  const yesil = M(0x2fbf71, { emissive: 0x2fbf71, emissiveIntensity: 0.8 });
  kutu(0.3, 0.08, 0.02, 4.5, 1.26, 0.31, yesil); kutu(0.08, 0.3, 0.02, 4.5, 1.15, 0.31, yesil);
  kutu(1, 0.55, 2, 5.4, 0, 2.8, M(0xffffff)); kutu(0.8, 0.06, 1.8, 5.4, 0.5, 2.8, M(0x7fc6e0, { roughness: 0.15 }));
  kutu(0.45, 0.45, 0.6, 3, 0, 3.6, M(0xffffff));

  // giriş
  const kapi = new THREE.Group(); kapi.position.set(0, 0, 4); kapi.rotation.y = 0.9; scene.add(kapi);
  const kapiKanat = new THREE.Mesh(new THREE.BoxGeometry(1, 2.1, 0.08), M(0x8c5a34));
  kapiKanat.position.set(0.5, 1.05, 0); kapiKanat.castShadow = true; kapi.add(kapiKanat);
  kutu(0.9, 0.85, 0.35, 1.5, 0, 3.72, M(0x9c7a5a));
  kutu(0.35, 0.03, 0.25, 1.4, 0.85, 3.72, M(0xffffff)); kutu(0.32, 0.03, 0.22, 1.45, 0.88, 3.7, M(0xf2e6c8));
  const sayac = kutu(0.12, 0.5, 0.6, -0.88, 1.0, 2.45, M(0xffbe78, { roughness: 0.5 }));
  kutu(1, 0.02, 0.6, 0.5, 0.08, 4.5, M(0x55403a));

  // ağaçlar
  [[-7, -5], [7.2, 5], [-7.2, 5], [7, -5.2]].forEach(([x, z], i) => {
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.6 + i * 0.05, 1.6 + i * 0.2, 6), M(0x3f7f55));
    t.position.set(x, 0.8 + i * 0.1, z); t.castShadow = true; scene.add(t);
    kutu(0.15, 0.3, 0.15, x, 0, z, M(0x5a3d2b));
  });

  // Odak hedeflerinin y değeri 1,1 düşük: nesne açılan panelin üstünde kalsın.
  const noktalar = {
    eczaDolabi: { p: [4.5, 1.35, 0.3], dx: 110, dy: -120, kamera: [4.4, 2.6, 3.4], hedef: [4.5, 0.0, 0.3] },
    buzdolabi: { p: [5.4, 2.15, -3.5], dx: 120, dy: -70, kamera: [2.6, 3, 0.6], hedef: [4.6, 0.1, -3.2] },
    sayac: { p: [-0.85, 1.5, 2.45], dx: -150, dy: 40, kamera: [1.7, 2.3, 2.6], hedef: [-0.8, 0.1, 2.45] },
    masa: { p: [-5.5, 1, -2.6], dx: -120, dy: -90, kamera: [-2.8, 2.4, -0.8], hedef: [-5.4, -0.3, -2.6] },
    kapi: { p: [0.5, 2.15, 4.1], dx: -60, dy: 110, kamera: [1.4, 2.6, 8], hedef: [0.4, 0.0, 3.4] },
  };

  return { nesneler: { eczaDolabi, buzdolabi, sayac, masa, kapi: kapiKanat }, noktalar, kapi };
}
