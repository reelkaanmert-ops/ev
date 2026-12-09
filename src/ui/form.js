// Bölüm tanımındaki `alanlar` listesinden form çizer ve okur.
import { paraOku } from '../lib/bicim.js';
import { buyukHarf } from '../modules/ortak.js';

function bugunIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function sayiMetni(n) {
  return n === null || n === undefined || n === '' ? '' : String(n).replace('.', ',');
}

function girdi(alan, deger) {
  const { ad, tur } = alan;
  if (tur === 'secim') {
    const s = document.createElement('select');
    s.name = ad;
    const bos = new Option(alan.zorunlu ? 'Seçin…' : '—', '');
    s.add(bos);
    alan.secenekler.forEach((o) => s.add(new Option(buyukHarf(o), o)));
    s.value = deger ?? '';
    return s;
  }
  const i = document.createElement('input');
  i.name = ad;
  if (tur === 'tarih') {
    i.type = 'date';
    i.value = deger ?? (alan.varsayilan === 'bugun' ? bugunIso() : '');
  } else if (tur === 'onay') {
    i.type = 'checkbox';
    i.checked = !!deger;
  } else if (tur === 'sayi' || tur === 'para') {
    i.type = 'text';
    i.inputMode = 'decimal';
    i.autocomplete = 'off';
    i.placeholder = tur === 'para' ? '0,00 ₺' : '';
    i.value = sayiMetni(deger);
  } else if (tur === 'gizli') {
    i.type = 'hidden';
    i.value = deger ?? alan.varsayilan ?? '';
  } else {
    i.type = 'text';
    i.autocomplete = 'off';
    i.value = deger ?? '';
  }
  return i;
}

/** @returns {HTMLFormElement} */
export function formCiz(modul, kayit = {}) {
  const form = document.createElement('form');
  form.className = 'form';
  form.noValidate = true;
  let ilkMetin = true;
  for (const alan of modul.alanlar) {
    const el = girdi(alan, kayit[alan.ad]);
    if (alan.tur === 'gizli') { form.append(el); continue; }
    const kap = document.createElement('div');
    kap.className = `alan${alan.tur === 'onay' ? ' onay' : ''}`;
    kap.dataset.alan = alan.ad;
    const id = `f-${modul.id}-${alan.ad}`;
    el.id = id;
    const lbl = document.createElement('label');
    lbl.htmlFor = id;
    lbl.textContent = alan.etiket;
    const hata = document.createElement('div');
    hata.className = 'hata';
    kap.append(lbl, el, hata);
    if (alan.tur === 'metin' && ilkMetin) { el.enterKeyHint = 'done'; ilkMetin = false; }
    form.append(kap);
  }
  return form;
}

/** @returns {{ veri: object, hatalar: Record<string,string> }} */
export function formOku(modul, form) {
  const veri = {};
  const hatalar = {};
  for (const alan of modul.alanlar) {
    const el = form.elements.namedItem(alan.ad);
    if (!el) continue;
    let deger;
    if (alan.tur === 'onay') deger = el.checked;
    else if (alan.tur === 'sayi' || alan.tur === 'para') {
      const ham = el.value.trim();
      deger = ham ? paraOku(ham) : null;
      if (ham && deger === null) hatalar[alan.ad] = 'Geçerli bir sayı yazın (örn. 1.250,50)';
    } else {
      deger = el.value.trim() || null;
    }
    if (alan.zorunlu && (deger === null || deger === '') && !hatalar[alan.ad]) hatalar[alan.ad] = 'Bu alan gerekli';
    veri[alan.ad] = deger;
  }
  return { veri, hatalar };
}

export function hatalariGoster(form, hatalar) {
  form.querySelectorAll('.alan').forEach((kap) => {
    const h = hatalar[kap.dataset.alan];
    kap.classList.toggle('hatali', !!h);
    kap.querySelector('.hata').textContent = h ?? '';
  });
  const ilk = form.querySelector('.alan.hatali input, .alan.hatali select');
  ilk?.focus();
}
