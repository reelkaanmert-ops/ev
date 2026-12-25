// Evin kat planı. Ölçüler cm: x sağa (doğu), y aşağı (güney). 3D birime çevrim: sx, sz, S.
export const S = 0.009;
export const sx = (x) => (x - 702) * S;
export const sz = (y) => (y - 497) * S;

// [x, y, genişlik, derinlik]
export const ODALAR = {
  yatak: { r: [85, 15, 410, 285], zemin: 'laminat' },
  ebeveynBanyo: { r: [505, 15, 270, 125], zemin: 'seramik' },
  yukluk: { r: [505, 150, 270, 155], zemin: 'laminat' },
  banyo: { r: [790, 15, 205, 290], zemin: 'seramik' },
  mutfak: { r: [85, 320, 340, 395], zemin: 'seramik' },
  koridor: { r: [450, 318, 560, 112], zemin: 'seramik' },
  antre: { r: [1010, 175, 255, 255], zemin: 'seramik' },
  salon: { r: [440, 440, 405, 525], zemin: 'laminat' },
  calisma: { r: [860, 440, 240, 525], zemin: 'laminat' },
  giyinme: { r: [1115, 475, 255, 490], zemin: 'laminat' },
};
export const BALKON = [15, 735, 405, 265];

// Dış hat; balkon bunun dışında kalır.
const DIS = [[65, -5, 950, 740], [1015, 155, 270, 300], [420, 455, 970, 530]];

export const KAPILAR = [
  { g: [425, 330, 25, 85] }, { g: [455, 299, 80, 20] }, { g: [494, 160, 12, 80] }, { g: [520, 139, 70, 12] },
  { g: [895, 304, 80, 15] }, { g: [755, 429, 80, 12] }, { g: [865, 429, 80, 12] }, { g: [1125, 429, 80, 47] },
  { g: [1125, 154, 90, 22], giris: true }, { g: [325, 714, 80, 22] }, { g: [419, 860, 22, 85] },
];
// Dış duvarın içinde kalan pencere boşlukları.
export const PENCERELER = [
  [65, 70, 20, 180], [65, 500, 20, 160], [480, 965, 320, 20], [895, 965, 165, 20], [1165, 965, 165, 20],
];

const icinde = ([x, y, w, h], px, py) => px > x && px < x + w && py > y && py < y + h;

/**
 * Plandaki boşluklardan arta kalan alanı üst üste binmeyen duvar dikdörtgenlerine böler.
 * yuksek: kuzey ve batı dış duvarı (evin arkası); diğerleri içerisi görünsün diye alçaktır.
 * @returns {{ r:number[], yuksek:boolean, tur:'duvar'|'pencere'|'giris' }[]}
 */
export function duvarlar() {
  const bos = [...Object.values(ODALAR).map((o) => o.r), ...KAPILAR.filter((k) => !k.giris).map((k) => k.g)];
  const giris = KAPILAR.find((k) => k.giris).g;
  const hepsi = [...DIS, ...bos, giris, ...PENCERELER];
  const uclar = (i) => [...new Set([...hepsi.flatMap((r) => [r[i], r[i] + r[i + 2]]), i ? 15 : 85, i ? 175 : 995])].sort((a, b) => a - b);
  const xs = uclar(0), ys = uclar(1);

  const sinif = (px, py) => {
    if (!DIS.some((d) => icinde(d, px, py)) || bos.some((b) => icinde(b, px, py))) return null;
    const yuksek = py < 15 || px < 85 || (py < 175 && px > 995);
    const tur = icinde(giris, px, py) ? 'giris' : PENCERELER.some((p) => icinde(p, px, py)) ? 'pencere' : 'duvar';
    return { yuksek, tur };
  };

  // Aynı sınıftaki yan yana hücreleri önce yatay, sonra dikey birleştir.
  const parcalar = [];
  for (let j = 0; j < ys.length - 1; j++) {
    let son = null;
    for (let i = 0; i < xs.length - 1; i++) {
      const s = sinif((xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2);
      const w = xs[i + 1] - xs[i];
      if (s && son && son.tur === s.tur && son.yuksek === s.yuksek) son.r[2] += w;
      else { son = s && { ...s, r: [xs[i], ys[j], w, ys[j + 1] - ys[j]] }; if (son) parcalar.push(son); }
    }
  }
  const sonuc = [];
  for (const p of parcalar) {
    const ust = sonuc.find((q) => q.r[0] === p.r[0] && q.r[2] === p.r[2] && q.r[1] + q.r[3] === p.r[1] && q.tur === p.tur && q.yuksek === p.yuksek);
    if (ust) ust.r[3] += p.r[3]; else sonuc.push(p);
  }
  return sonuc;
}
