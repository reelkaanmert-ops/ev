// Stok bölümleri (yiyecek, ecza) ile Alınacaklar arasındaki bağ. Yalnız hesap yapar; yazmayı panel yapar.
// Stoktan gelen madde şu ek alanları taşır: kaynak 'stok', stokBolum, stokId, stokBirim; stoğa dönünce stokta: true.
import { paraOku, gunFarki } from '../lib/bicim.js';

export const STOK_BOLUMLERI = ['yiyecek', 'ecza'];

const sade = (s) => String(s ?? '').trim().toLocaleLowerCase('tr');
const gecmis = (kayit, bugun) => !!kayit.skt && gunFarki(kayit.skt, bugun) < 0;

/** Ürünün alınacaklardaki açık (alınmamış) maddesi; yoksa null. Elle yazılmış aynı adlı madde de sayılır. */
export function listedekiMadde(bolum, urun, alis) {
  const acik = alis.filter((m) => !m.alindi);
  return acik.find((m) => m.stokBolum === bolum && m.stokId === urun.id)
    ?? acik.find((m) => sade(m.ad) === sade(urun.ad))
    ?? null;
}

/** Stok ürününden alınacaklar maddesi. */
export function maddeYap(bolum, urun) {
  return {
    ad: urun.ad, miktar: null, alindi: false, kaynak: 'stok',
    stokBolum: bolum, stokId: urun.id, stokBirim: urun.birim ?? null,
  };
}

/** Maddenin stoktaki karşılığı: { bolum, kayit }. Ürün stoktan silinmişse kayit null; hiç bağı yoksa sonuç null. */
export function stokKarsiligi(madde, stoklar, bugun = new Date()) {
  if (madde.stokBolum && madde.stokId) {
    const kayit = (stoklar[madde.stokBolum] ?? []).find((k) => k.id === madde.stokId);
    if (kayit) return { bolum: madde.stokBolum, kayit };
  }
  for (const bolum of STOK_BOLUMLERI) {
    const ayni = (stoklar[bolum] ?? []).filter((k) => sade(k.ad) === sade(madde.ad));
    if (ayni.length) return { bolum, kayit: ayni.find((k) => !gecmis(k, bugun)) ?? ayni[0] };
  }
  return madde.stokBolum ? { bolum: madde.stokBolum, kayit: null } : null;
}

/** Alınan madde için stoğa ekleme önerisi: { birim, miktar, adim, bitti }; önerilecek bir şey yoksa null. */
export function stokOnerisi(madde, stoklar, bugun = new Date()) {
  if (!madde.alindi) return null;
  const k = stokKarsiligi(madde, stoklar, bugun);
  if (!k) return null;
  const birim = (k.kayit ? k.kayit.birim : madde.stokBirim) ?? '';
  const adim = birim === 'g' ? 100 : birim === 'kg' || birim === 'lt' ? 0.5 : 1;
  // "2 lt" yazılmışsa ve birim tutuyorsa öneri oradan gelir.
  const [, sayi, yazilan] = String(madde.miktar ?? '').trim().match(/^([\d.,]+)\s*(.*)$/) ?? [];
  const okunan = sayi && (!yazilan || sade(yazilan) === sade(birim)) ? paraOku(sayi) : null;
  return { birim, adim, miktar: okunan || (birim === 'g' ? 500 : 1), bitti: !!madde.stokta };
}

/**
 * Stoğa geri ekleme işlemi: { bolum, id, veri }; id null ise yeni kayıt açılır.
 * Evde tarihi geçmiş ürün hâlâ duruyorsa yenisi ayrı kayıt olur, eskinin uyarısı kaybolmaz.
 */
export function stokIslemi(madde, stoklar, miktar, bugun = new Date()) {
  const k = stokKarsiligi(madde, stoklar, bugun);
  if (!k) return null;
  const { bolum, kayit } = k;
  if (!kayit) return { bolum, id: null, veri: { ad: madde.ad, miktar, birim: madde.stokBirim ?? null } };
  if (kayit.miktar === 0) return { bolum, id: kayit.id, veri: { miktar, skt: null } }; // biten ürünün eski tarihi yenisine geçmesin
  if (gecmis(kayit, bugun)) {
    const veri = { ad: kayit.ad, miktar, birim: kayit.birim ?? null };
    if (kayit.yer) veri.yer = kayit.yer;
    return { bolum, id: null, veri };
  }
  return { bolum, id: kayit.id, veri: { miktar: Math.round(((kayit.miktar ?? 0) + miktar) * 1000) / 1000 } };
}
