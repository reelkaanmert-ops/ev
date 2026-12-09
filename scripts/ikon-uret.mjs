// Uygulama ikonlarını üretir (ek paket gerekmez): node scripts/ikon-uret.mjs
// Lacivert zemin üstünde amber, köşeli bir ev silüeti.
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const LACIVERT_UST = [43, 55, 96], LACIVERT_ALT = [10, 15, 28], AMBER = [255, 190, 120], KOYU = [20, 28, 51];

// Birim kare (0..1) üzerinde çokgenler
const EV = [[0.5, 0.2], [0.8, 0.45], [0.8, 0.8], [0.2, 0.8], [0.2, 0.45]];
const KAPI = [[0.44, 0.58], [0.56, 0.58], [0.56, 0.8], [0.44, 0.8]];
const PENCERE = [[0.27, 0.52], [0.37, 0.52], [0.37, 0.62], [0.27, 0.62]];
const PENCERE2 = [[0.63, 0.52], [0.73, 0.52], [0.73, 0.62], [0.63, 0.62]];

function icinde(x, y, poly) {
  let ic = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ic = !ic;
  }
  return ic;
}

function renk(x, y) {
  if (icinde(x, y, KAPI) || icinde(x, y, PENCERE) || icinde(x, y, PENCERE2)) return KOYU;
  if (icinde(x, y, EV)) return AMBER;
  const t = Math.min(1, Math.hypot(x - 0.5, y - 0.35) / 0.8);
  return LACIVERT_UST.map((c, i) => Math.round(c + (LACIVERT_ALT[i] - c) * t));
}

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function parca(tur, veri) {
  const uz = Buffer.alloc(4); uz.writeUInt32BE(veri.length);
  const tv = Buffer.concat([Buffer.from(tur), veri]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc32(tv));
  return Buffer.concat([uz, tv, c]);
}

function png(boyut, olcek = 1) {
  const SS = 4; // kenar yumuşatma için alt örnekleme
  const satirlar = [];
  for (let y = 0; y < boyut; y++) {
    const satir = Buffer.alloc(1 + boyut * 3);
    for (let x = 0; x < boyut; x++) {
      const top = [0, 0, 0];
      for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
        // olcek < 1: maskable ikon için silüeti güvenli alana küçült
        const u = 0.5 + (((x + (sx + 0.5) / SS) / boyut) - 0.5) / olcek;
        const v = 0.5 + (((y + (sy + 0.5) / SS) / boyut) - 0.5) / olcek;
        const r = renk(u, v);
        top[0] += r[0]; top[1] += r[1]; top[2] += r[2];
      }
      top.forEach((t, i) => { satir[1 + x * 3 + i] = Math.round(t / (SS * SS)); });
    }
    satirlar.push(satir);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(boyut, 0); ihdr.writeUInt32BE(boyut, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8 bit RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    parca('IHDR', ihdr),
    parca('IDAT', deflateSync(Buffer.concat(satirlar))),
    parca('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync('public', { recursive: true });
writeFileSync('public/ikon-192.png', png(192));
writeFileSync('public/ikon-512.png', png(512));
writeFileSync('public/ikon-maskable-512.png', png(512, 0.8));
writeFileSync('public/apple-touch-icon.png', png(180));
console.log('ikonlar public/ altına yazıldı');
