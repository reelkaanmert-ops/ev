import { paraYaz, paraKisaYaz, tarihYaz } from '../lib/bicim.js';
import { BOS, buyukHarf } from './ortak.js';

const ayYaz = (yil, ay) => `${yil}-${String(ay).padStart(2, '0')}`;
const ayNo = (d) => ayYaz(d.getFullYear(), d.getMonth() + 1);
const ayda = (iso, ay) => String(iso ?? '').startsWith(ay);
const gunNo = (iso) => Number(String(iso).slice(8, 10));

/** ("2027-01", -1) → "2026-12" */
export function ayKaydir(ay, fark) {
  const [y, a] = ay.split('-').map(Number);
  const d = new Date(y, a - 1 + fark, 1);
  return ayNo(d);
}

const isaretli = (it) => (it.yon === 'gider' ? -1 : 1) * Math.abs(Number(it.tutar) || 0);

function topla(items) {
  const t = { gelir: 0, gider: 0, kategoriler: new Map() };
  for (const it of items) {
    const tutar = Math.abs(isaretli(it));
    if (it.yon !== 'gider') { t.gelir += tutar; continue; }
    t.gider += tutar;
    const k = it.kategori || 'diğer';
    t.kategoriler.set(k, (t.kategoriler.get(k) ?? 0) + tutar);
  }
  return t;
}

/**
 * Bir ayın gider dökümü ve bir önceki ayla farkı.
 * Süren ay, önceki ayın aynı gününe kadarıyla karşılaştırılır; yoksa ay başında hep "az harcandı" görünür.
 * @param {string} [ay] "2026-12"; verilmezse bugünün ayı
 */
export function ayDokumu(items, bugun = new Date(), ay = ayNo(bugun)) {
  const buAyki = items.filter((it) => ayda(it.tarih, ay));
  let oncekiler = items.filter((it) => ayda(it.tarih, ayKaydir(ay, -1)));
  const oncekiVar = oncekiler.length > 0;

  let gunSiniri = null;
  if (ay === ayNo(bugun)) {
    // İleri tarihli girilmiş kayıt varsa sınır o güne uzar: iki taraf aynı günleri kapsasın.
    const gun = Math.max(bugun.getDate(), ...buAyki.map((it) => gunNo(it.tarih)));
    const sonGun = new Date(bugun.getFullYear(), bugun.getMonth() + 1, 0).getDate();
    if (gun < sonGun) {
      gunSiniri = gun;
      oncekiler = oncekiler.filter((it) => gunNo(it.tarih) <= gun);
    }
  }

  const simdi = topla(buAyki);
  const once = topla(oncekiler);
  const kategoriler = [...new Set([...simdi.kategoriler.keys(), ...once.kategoriler.keys()])]
    .map((ad) => {
      const tutar = simdi.kategoriler.get(ad) ?? 0;
      return { ad, tutar, fark: oncekiVar ? tutar - (once.kategoriler.get(ad) ?? 0) : null };
    })
    .sort((a, b) => b.tutar - a.tutar || a.fark - b.fark);

  return {
    ay,
    gelir: simdi.gelir,
    gider: simdi.gider,
    fark: oncekiVar ? simdi.gider - once.gider : null,
    gunSiniri,
    kategoriler,
    ilkAy: items.map((it) => String(it.tarih ?? '').slice(0, 7)).filter(Boolean).sort()[0] ?? ay,
    sonAy: ayNo(bugun),
  };
}

export default {
  id: 'gelir',
  ad: 'Gelir-gider',
  ik: '📈',
  nesne: 'masa',
  yer: 'Salondaki çalışma masası',
  alanlar: [
    { ad: 'tarih', etiket: 'Tarih', tur: 'tarih', zorunlu: true, varsayilan: 'bugun' },
    { ad: 'tutar', etiket: 'Tutar', tur: 'para', zorunlu: true },
    { ad: 'yon', etiket: 'Tür', tur: 'secim', secenekler: ['gider', 'gelir'], zorunlu: true },
    { ad: 'kategori', etiket: 'Kategori', tur: 'secim', secenekler: ['market', 'fatura', 'kira', 'sağlık', 'ulaşım', 'maaş', 'diğer'] },
    { ad: 'not', etiket: 'Not', tur: 'metin' },
  ],
  satir(item) {
    const baslik = item.not || buyukHarf(item.kategori) || 'Kayıt';
    return { baslik, deger: `${paraYaz(isaretli(item))} · ${tarihYaz(item.tarih)}`, uyari: false };
  },
  dokum: ayDokumu,
  ozet(items, bugun = new Date()) {
    const ay = items.filter((it) => ayda(it.tarih, ayNo(bugun)));
    if (!ay.length) return { metin: BOS, uyari: false };
    const net = ay.reduce((t, it) => t + isaretli(it), 0);
    return { metin: paraKisaYaz(net), uyari: net < 0 };
  },
};
