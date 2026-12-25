// Low-poly maket ev: yerleşim plan.js'teki kat planından gelir, eşyalar burada.
import * as THREE from 'three';
import { S, sx, sz, ODALAR, BALKON, KAPILAR, duvarlar } from './plan.js';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, flatShading: true, ...o });

/**
 * @returns {{ nesneler: Record<string, THREE.Mesh>, noktalar: Record<string, {p:number[], kamera:number[], hedef:number[], dx:number, dy:number}>, kapi: THREE.Group }}
 */
export function evKur(scene) {
  function kutu(w, h, d, x, y, z, mat, ust = scene) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y + h / 2, z);
    m.castShadow = m.receiveShadow = true;
    ust.add(m);
    return m;
  }
  // Plandaki [x, y, genişlik, derinlik] (cm) dikdörtgenini yükselt. h ve y 3D birimdir.
  const pk = ([x, y, w, d], h, taban, mat) => kutu(w * S, h, d * S, sx(x + w / 2), taban, sz(y + d / 2), mat);

  const Z = 0.08; // zemin üstü
  const beyaz = M(0xf8f8f6), ahsap = M(0x9a6b45), koyuAhsap = M(0x6b4a33), tezgah = M(0xf0ede4);
  const dolap = M(0x6b7f99), koltuk = M(0x4d6a8f), minder = M(0x6484ab), gri = M(0x8d97a3), koyu = M(0x2b303c, { roughness: 0.3 });
  const cam = M(0x9fd0ff, { emissive: 0x2a5a88, emissiveIntensity: 0.5, roughness: 0.2 });

  // kaide
  kutu(16, 0.5, 12, 0, -0.5, 0, M(0x2a3558));
  kutu(16.4, 0.12, 12.4, 0, -0.62, 0, M(0x1d2645));

  // zeminler: gri seramik ve krem laminat; kapı boşlukları koridorla aynı
  const seramik = M(0xaab4bb), laminat = M(0xdcc39a);
  for (const o of Object.values(ODALAR)) pk(o.r, Z, 0, o.zemin === 'seramik' ? seramik : laminat);
  for (const k of KAPILAR) pk(k.g, Z - 0.002, 0, seramik);
  pk(BALKON, Z - 0.03, 0, M(0x8f9aa2));

  // duvarlar
  const duvar = M(0xf3ede2), YUKSEK = 2.3, ALCAK = 1.0;
  for (const { r, yuksek, tur } of duvarlar()) {
    const H = yuksek ? YUKSEK : ALCAK;
    if (tur === 'giris') pk(r, H - 1.95, 1.95, duvar);
    else if (tur === 'pencere') {
      const alt = yuksek ? 0.8 : 0.45, ust = yuksek ? 1.8 : 0.95;
      const [x, y, w, d] = r;
      pk(r, alt, 0, duvar); pk(r, H - ust, ust, duvar);
      pk(w < d ? [x + w / 2 - 3, y, 6, d] : [x, y + d / 2 - 3, w, 6], ust - alt, alt, cam);
    } else pk(r, H, 0, duvar);
  }
  // balkon korkuluğu
  const korkuluk = M(0xc9d2da);
  pk([15, 735, 5, 265], 0.6, 0, korkuluk); pk([20, 995, 400, 5], 0.6, 0, korkuluk); pk([20, 735, 45, 5], 0.6, 0, korkuluk);

  // yatak odası
  pk([206, 17, 170, 10], 1.0, Z, koyuAhsap);
  pk([210, 27, 162, 193], 0.42, Z, M(0xe6e1f0)); pk([210, 120, 162, 102], 0.07, Z + 0.42, M(0x6f7fc4));
  pk([222, 32, 66, 32], 0.12, Z + 0.42, beyaz); pk([294, 32, 66, 32], 0.12, Z + 0.42, beyaz);
  pk([165, 19, 38, 36], 0.42, Z, ahsap); pk([380, 19, 38, 36], 0.42, Z, ahsap);
  pk([440, 22, 53, 135], 1.75, Z, beyaz); pk([438, 88, 2, 3], 1.6, Z + 0.08, gri);

  // ebeveyn banyosu ve yüklük
  pk([697, 17, 76, 121], 0.08, Z, beyaz); pk([695, 17, 3, 121], 1.3, Z, cam);
  pk([717, 152, 56, 151], 1.45, Z, ahsap);

  // banyo: klozet, duş, çamaşır makinesi, lavabo ve üstünde ecza dolabı
  pk([800, 17, 46, 16], 0.75, Z, beyaz); pk([805, 33, 36, 50], 0.38, Z, beyaz);
  pk([912, 17, 81, 81], 0.08, Z, beyaz); pk([910, 17, 3, 81], 1.3, Z, cam); pk([910, 97, 83, 3], 1.3, Z, cam);
  pk([796, 243, 60, 60], 0.75, Z, beyaz); pk([855, 256, 3, 34], 0.32, Z + 0.22, koyu);
  pk([955, 120, 38, 100], 0.68, Z, dolap); pk([953, 118, 42, 104], 0.07, Z + 0.68, beyaz);
  pk([992, 115, 14, 110], 1.75, Z, M(0xa6d2d4));
  const eczaDolabi = pk([975, 130, 20, 80], 0.6, 1.1, M(0xf8f8f8, { roughness: 0.3 }));
  const yesil = M(0x2fbf71, { emissive: 0x2fbf71, emissiveIntensity: 0.8 });
  pk([973, 154, 2, 32], 0.09, 1.355, yesil); pk([973, 165, 2, 10], 0.29, 1.255, yesil);

  // mutfak: L tezgâh, masa ve buzdolabı
  pk([87, 322, 58, 178], 0.8, Z, dolap); pk([145, 322, 158, 56], 0.8, Z, dolap);
  pk([86, 322, 62, 180], 0.05, Z + 0.8, tezgah); pk([148, 322, 157, 58], 0.05, Z + 0.8, tezgah);
  pk([200, 330, 50, 34], 0.02, Z + 0.85, gri); pk([93, 385, 44, 50], 0.02, Z + 0.85, koyu);
  pk([170, 520, 160, 80], 0.05, Z + 0.62, ahsap); pk([240, 550, 20, 20], 0.62, Z, koyuAhsap);
  for (const r of [[190, 490, 36, 28], [274, 490, 36, 28], [190, 602, 36, 28], [274, 602, 36, 28], [140, 542, 28, 36], [332, 542, 28, 36]]) pk(r, 0.4, Z, gri);
  const buzdolabi = pk([375, 470, 48, 100], 1.7, Z, M(0xdfe7ef, { metalness: 0.25, roughness: 0.4 }));
  pk([372, 517, 3, 3], 0.7, 0.8, gri); pk([372, 524, 3, 3], 0.7, 0.8, gri);

  // antre: gardırop, giriş kapısının solunda elektrik sayacı
  pk([1210, 178, 53, 250], 1.75, Z, beyaz);
  [240, 303, 366].forEach((y) => pk([1208, y - 1, 2, 3], 1.6, Z + 0.08, gri));
  const sayac = pk([1040, 175, 52, 12], 0.65, 1.0, M(0xffbe78, { roughness: 0.5 }));
  pk([1050, 187, 32, 2], 0.18, 1.35, koyu);
  // Kapı kolu main.js'te rotation.y ile sallanır; z aynası kanadı evin içine açar.
  const kapiYon = new THREE.Group(); kapiYon.position.set(sx(1125), Z, sz(172)); kapiYon.scale.z = -1; scene.add(kapiYon);
  const kapi = new THREE.Group(); kapi.rotation.y = 0.9; kapiYon.add(kapi);
  const kapiKanat = kutu(90 * S, 1.85, 0.07, 45 * S, 0, 0, M(0x8c5a34), kapi);
  kutu(0.05, 0.05, 0.16, 80 * S, 0.85, 0, M(0xd9c07a), kapi);
  pk([1125, 95, 90, 52], 0.03, 0, M(0x55403a));

  // salon
  pk([535, 660, 220, 180], 0.02, Z, M(0xb5543b));
  pk([442, 600, 83, 240], 0.36, Z, koltuk); pk([442, 600, 22, 240], 0.72, Z, koltuk); pk([466, 612, 57, 106], 0.08, Z + 0.36, minder); pk([466, 722, 57, 106], 0.08, Z + 0.36, minder);
  pk([612, 880, 230, 83], 0.36, Z, koltuk); pk([612, 941, 230, 22], 0.72, Z, koltuk); pk([624, 882, 101, 57], 0.08, Z + 0.36, minder); pk([729, 882, 101, 57], 0.08, Z + 0.36, minder);
  pk([530, 880, 78, 83], 0.36, Z, minder); pk([530, 941, 78, 22], 0.7, Z, minder);
  pk([605, 712, 90, 56], 0.32, Z, ahsap);
  pk([803, 560, 40, 240], 0.4, Z, koyuAhsap); pk([812, 600, 6, 160], 0.8, Z + 0.46, koyu);
  pk([470, 442, 220, 40], 0.72, Z, ahsap);
  pk([500, 520, 200, 90], 0.05, Z + 0.62, ahsap); pk([530, 545, 14, 40], 0.62, Z, koyuAhsap); pk([656, 545, 14, 40], 0.62, Z, koyuAhsap);
  for (const x of [520, 580, 640]) { pk([x, 492, 40, 26], 0.4, Z, gri); pk([x, 612, 40, 26], 0.4, Z, gri); }

  // çalışma odası
  const masa = pk([862, 660, 60, 240], 0.66, Z, M(0x7a5232));
  pk([870, 710, 6, 90], 0.42, Z + 0.72, M(0x222233, { emissive: 0x4fd1a5, emissiveIntensity: 0.8 }));
  pk([890, 735, 18, 42], 0.03, Z + 0.66, M(0x9aa3ad)); pk([932, 752, 36, 38], 0.42, Z, koyu);
  pk([1015, 680, 83, 260], 0.36, Z, koltuk); pk([1076, 680, 22, 260], 0.72, Z, koltuk); pk([1017, 692, 57, 116], 0.08, Z + 0.36, minder); pk([1017, 812, 57, 116], 0.08, Z + 0.36, minder);
  pk([1005, 442, 90, 30], 1.3, Z, ahsap);

  // giyinme odası: koyu camlı dolap
  pk([1312, 530, 56, 290], 1.75, Z, M(0x39424f, { roughness: 0.25, metalness: 0.2 }));
  [602, 675, 748].forEach((y) => pk([1310, y - 1, 2, 3], 1.65, Z + 0.05, gri));

  // balkon bitkisi
  const saksi = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.35, 7), M(0xc9734a));
  saksi.position.set(sx(60), 0.23, sz(955)); saksi.castShadow = true; scene.add(saksi);
  const yaprak = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 0), M(0x4f9a5c));
  yaprak.position.set(sx(60), 0.7, sz(955)); yaprak.castShadow = true; scene.add(yaprak);

  // ağaçlar
  [[-7.2, -5.2], [7.2, 5.2], [-7.2, 5.2], [7.2, -5.2]].forEach(([x, z], i) => {
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.6 + i * 0.05, 1.6 + i * 0.2, 6), M(0x3f7f55));
    t.position.set(x, 0.8 + i * 0.1, z); t.castShadow = true; scene.add(t);
    kutu(0.15, 0.3, 0.15, x, 0, z, M(0x5a3d2b));
  });

  // Hedefin y değeri nesneden düşük: nesne açılan panelin üstünde kalsın.
  const nokta = (x, y, h, kx, ky, kh, hedefH, dx, dy) => ({ p: [sx(x), h, sz(y)], kamera: [sx(kx), kh, sz(ky)], hedef: [sx(x), hedefH, sz(y)], dx, dy });
  const noktalar = {
    eczaDolabi: nokta(975, 170, 1.5, 700, 480, 4.2, 0.1, -70, -190),
    buzdolabi: nokta(385, 520, 1.8, 60, 830, 4.2, 0.1, -110, -170),
    sayac: nokta(1066, 187, 1.5, 1130, 640, 3.6, 0.1, 40, -240),
    masa: nokta(890, 780, 0.8, 1180, 1100, 3.8, -0.4, 40, 130),
    kapi: nokta(1150, 200, 1.9, 1100, 700, 4, 0.1, 130, -120),
  };

  return { nesneler: { eczaDolabi, buzdolabi, sayac, masa, kapi: kapiKanat }, noktalar, kapi };
}
