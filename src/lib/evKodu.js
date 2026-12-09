// Ev kodu: iki telefonu aynı eve bağlayan, tahmin edilemeyen kod (abcd-efgh-jkmn-pqrs).
// Karışan karakterler yok (0/o, 1/l/i). 15 rastgele karakter (~74 bit) + 1 doğrulama hanesi:
// tek harf hatası ve yan yana iki harfin yer değiştirmesi yakalanır (31 asal, ağırlıklar 1..15).
const HARFLER = 'abcdefghjkmnpqrstuvwxyz23456789';
const N = HARFLER.length; // 31

function denetim(govde) {
  let t = 0;
  for (let i = 0; i < govde.length; i++) t += HARFLER.indexOf(govde[i]) * (i + 1);
  return HARFLER[t % N];
}

export function kodYaz(yalin) {
  return yalin.match(/.{1,4}/g).join('-');
}

export function kodUret() {
  const rastgele = new Uint32Array(15);
  globalThis.crypto.getRandomValues(rastgele);
  const govde = [...rastgele].map((x) => HARFLER[x % N]).join('');
  return kodYaz(govde + denetim(govde));
}

/** Yazılan kodu tiresiz küçük harfe çevirir; geçersizse null. */
export function kodCoz(metin) {
  const yalin = String(metin ?? '').toLowerCase().replace(/[\s-]/g, '');
  if (yalin.length !== 16 || [...yalin].some((c) => !HARFLER.includes(c))) return null;
  return denetim(yalin.slice(0, 15)) === yalin[15] ? yalin : null;
}
