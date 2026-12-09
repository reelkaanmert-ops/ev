const paraBicim = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const tamBicim = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 });
const EKSI = '\u2212';

/** 1250.5 → "1.250,50 ₺" */
export function paraYaz(n) {
  const metin = paraBicim.format(Math.abs(n));
  return `${n < 0 ? EKSI : ''}${metin} ₺`;
}

/** 34550 → "+34.550 ₺" (kuruşsuz, işaretli; etiketler için) */
export function paraKisaYaz(n) {
  const isaret = n > 0 ? '+' : n < 0 ? EKSI : '';
  return `${isaret}${tamBicim.format(Math.abs(Math.round(n)))} ₺`;
}

/** "1.250,50" → 1250.5 · geçersizse null */
export function paraOku(s) {
  const temiz = String(s ?? '').replace(/\s|₺/g, '');
  if (!temiz) return null;
  const sayi = temiz.includes(',')
    ? temiz.replace(/\./g, '').replace(',', '.')
    : temiz.replace(/\.(?=\d{3}(\.|$))/g, '');
  if (!/^-?\d+(\.\d+)?$/.test(sayi)) return null;
  return Number(sayi);
}

/** "2027-01-05" → "05.01.2027" */
export function tarihYaz(iso) {
  if (!iso) return '';
  const [y, a, g] = iso.slice(0, 10).split('-');
  return `${g}.${a}.${y}`;
}

function gunBasi(d) {
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Bugünden ISO tarihe kalan tam gün; geçmişse eksi. */
export function gunFarki(iso, bugun = new Date()) {
  const [y, a, g] = iso.slice(0, 10).split('-').map(Number);
  const hedef = Date.UTC(y, a - 1, g);
  const b = bugun instanceof Date ? bugun : new Date(bugun);
  const bas = gunBasi(Number.isNaN(b.getTime()) ? new Date() : b);
  return Math.round((hedef - bas) / 86400000);
}

/** Yerel gece yarısına kalan milisaniye (gün değişince etiketleri tazelemek için). */
export function geceYarisinaMs(simdi = new Date()) {
  const yarin = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate() + 1);
  return yarin - simdi;
}
