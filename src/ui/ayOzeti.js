// Gelir-giderin üstündeki ay özeti: toplamlar, geçen ayla fark ve kategori dökümü.
import { paraKisaYaz } from '../lib/bicim.js';
import { ayKaydir } from '../modules/gelir.js';
import { buyukHarf } from '../modules/ortak.js';

function oge(etiket, sinif, metin) {
  const e = document.createElement(etiket);
  if (sinif) e.className = sinif;
  if (metin !== undefined) e.textContent = metin;
  return e;
}

const tutarYaz = (n) => paraKisaYaz(n).replace('+', '');

function ayAdi(ay, secenek) {
  const [y, a] = ay.split('-').map(Number);
  return new Date(y, a - 1, 1).toLocaleDateString('tr-TR', secenek);
}

function farkMetni({ ay, fark, gunSiniri }) {
  const onceki = ayAdi(ayKaydir(ay, -1), { month: 'long' });
  if (fark === null) return `${onceki} ayında kayıt yok, karşılaştırılamıyor`;
  const donem = gunSiniri ? `${onceki} ayının ilk ${gunSiniri} gününe` : `${onceki} ayına`;
  const f = Math.round(fark);
  if (!f) return `Gider ${donem} göre aynı`;
  return `Gider ${donem} göre ${tutarYaz(Math.abs(f))} ${f > 0 ? 'fazla' : 'az'}`;
}

function kategoriCiz({ ad, tutar, fark }, toplam) {
  const li = oge('li');
  const satir = oge('div', 'ay-satir');
  satir.append(oge('span', 'ad', buyukHarf(ad)));
  const f = Math.round(fark ?? 0);
  if (f) {
    const degisim = oge('span', 'degisim', `${f > 0 ? '↑' : '↓'} ${tutarYaz(Math.abs(f))}`);
    degisim.setAttribute('aria-label', `geçen aydan ${tutarYaz(Math.abs(f))} ${f > 0 ? 'fazla' : 'az'}`);
    satir.append(degisim);
  }
  satir.append(oge('span', 'tutar', tutarYaz(tutar)));
  const cubuk = oge('div', 'cubuk');
  const dolu = oge('span');
  dolu.style.width = `${toplam ? (tutar / toplam) * 100 : 0}%`;
  cubuk.append(dolu);
  li.append(satir, cubuk);
  return li;
}

/** @param {(ay: string) => void} aySec */
export function ayOzetiCiz(dokum, aySec) {
  const kap = oge('section', 'ay-ozeti');

  const ust = oge('div', 'ay-ust');
  const gec = (metin, etiket, fark, kapali) => {
    const b = oge('button', '', metin);
    b.type = 'button';
    b.disabled = kapali;
    b.setAttribute('aria-label', etiket);
    b.addEventListener('click', () => aySec(ayKaydir(dokum.ay, fark)));
    return b;
  };
  ust.append(
    gec('←', 'Önceki ay', -1, dokum.ay <= dokum.ilkAy),
    oge('strong', '', ayAdi(dokum.ay, { month: 'long', year: 'numeric' })),
    gec('→', 'Sonraki ay', 1, dokum.ay >= dokum.sonAy),
  );

  const toplam = oge('div', 'ay-toplam');
  for (const [ad, tutar] of [['Gider', dokum.gider], ['Gelir', dokum.gelir]]) {
    const d = oge('div');
    d.append(oge('small', '', ad), oge('b', '', tutarYaz(tutar)));
    toplam.append(d);
  }

  kap.append(ust, toplam, oge('p', 'ay-fark', farkMetni(dokum)));
  if (dokum.kategoriler.length) {
    const ul = oge('ul', 'ay-kategoriler');
    ul.append(...dokum.kategoriler.map((k) => kategoriCiz(k, dokum.gider)));
    kap.append(ul);
  }
  return kap;
}
