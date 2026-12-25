// Bir bölümün kayıt listesi.
import { miktarYaz } from '../modules/ortak.js';

const SIRALAMA = {
  ecza: (a, b) => (a.skt || '9999').localeCompare(b.skt || '9999'),
  yiyecek: (a, b) => (a.skt || '9999').localeCompare(b.skt || '9999') || String(a.ad).localeCompare(String(b.ad), 'tr'),
  fatura: (a, b) => Number(!!a.odendi) - Number(!!b.odendi) || (a.sonOdeme || '').localeCompare(b.sonOdeme || ''),
  gelir: (a, b) => (b.tarih || '').localeCompare(a.tarih || ''),
  alis: (a, b) => Number(!!a.alindi) - Number(!!b.alindi) || (a.olusturma || '').localeCompare(b.olusturma || ''),
};

function eslesir(modul, item, arama) {
  if (!arama) return true;
  const s = modul.satir(item);
  return `${s.baslik} ${s.alt ?? ''} ${s.deger}`.toLocaleLowerCase('tr').includes(arama.toLocaleLowerCase('tr'));
}

function dugme(sinif, metin, etiket, tiklaninca) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = sinif;
  b.textContent = metin;
  if (etiket) b.setAttribute('aria-label', etiket);
  b.addEventListener('click', (e) => { e.stopPropagation(); tiklaninca(); }); // satırın kendi dokunuşu çalışmasın
  return b;
}

/** Alınan maddenin altındaki "Stoğa ekle" şeridi. */
function stokSeridi(item, o, eylemler) {
  const li = document.createElement('li');
  li.className = 'stok-serit';
  const metin = document.createElement('span');
  metin.className = 'stok-metin';
  if (o.bitti) {
    metin.textContent = '✓ Stoğa eklendi';
    li.append(metin);
    return li;
  }
  metin.textContent = 'Stoğa ekle';
  const m = document.createElement('span');
  m.className = 'stok-miktar';
  m.textContent = miktarYaz(o.miktar, o.birim);
  li.append(
    metin,
    dugme('adim', '−', `${item.ad}: azalt`, () => eylemler.stokMiktar(item, Math.max(o.adim, o.miktar - o.adim))),
    m,
    dugme('adim', '+', `${item.ad}: artır`, () => eylemler.stokMiktar(item, o.miktar + o.adim)),
    dugme('dugme kucuk', 'Ekle', `${item.ad}: stoğa ekle`, () => eylemler.stogaEkle(item, o.miktar)),
  );
  return li;
}

/**
 * @param {{ duzenle(item), alindiDegistir?(item), ekle(), arama?: string,
 *   listede?(item): boolean, listeyeEkle?(item),
 *   stokOnerisi?(item), stokMiktar?(item, miktar), stogaEkle?(item, miktar) }} eylemler
 *   listeyeEkle verilirse satırda 🛒 düğmesi, stokOnerisi verilirse alınanların altında stok şeridi çıkar.
 */
export function listeCiz(modul, items, eylemler) {
  const kap = document.createElement('div');
  const gorunen = items.filter((it) => eslesir(modul, it, eylemler.arama)).sort(SIRALAMA[modul.id] ?? (() => 0));

  if (!items.length) {
    kap.className = 'bos';
    const p = document.createElement('div');
    p.textContent = 'Henüz kayıt yok';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'dugme';
    b.textContent = '+ Ekle';
    b.addEventListener('click', eylemler.ekle);
    kap.append(p, b);
    return kap;
  }
  if (!gorunen.length) {
    kap.className = 'bos';
    kap.textContent = 'Aramayla eşleşen kayıt yok';
    return kap;
  }

  const ul = document.createElement('ul');
  ul.className = 'liste';
  gorunen.forEach((item, i) => {
    const s = modul.satir(item);
    const li = document.createElement('li');
    li.className = 'satir';
    li.style.animationDelay = `${Math.min(i, 8) * 40}ms`;
    if (modul.isaretlenir) {
      const isaretli = !!item[modul.isaretlenir];
      li.classList.toggle('alindi', isaretli);
      const kutu = document.createElement('span');
      kutu.className = 'kutu';
      kutu.textContent = isaretli ? '✓' : '';
      kutu.setAttribute('role', 'checkbox');
      kutu.setAttribute('aria-checked', String(isaretli));
      li.append(kutu);
    }
    const b = document.createElement('span');
    b.className = 'b';
    b.textContent = s.baslik;
    if (s.alt) {
      const a = document.createElement('small');
      a.textContent = s.alt;
      b.append(a);
    }
    const d = document.createElement('span');
    d.className = `d${s.uyari ? ' uyari' : ''}`;
    d.textContent = s.deger;
    if (s.alt) {
      const kim = document.createElement('small');
      kim.textContent = s.alt;
      const sutun = document.createElement('span');
      sutun.className = 'sutun';
      sutun.append(b, kim);
      li.append(sutun, d);
    } else {
      li.append(b, d);
    }
    if (eylemler.listeyeEkle) {
      const var_ = eylemler.listede(item);
      const sepet = dugme('sepet', var_ ? '✓ Listede' : '🛒', `${item.ad}: alınacaklara ekle`, () => eylemler.listeyeEkle(item));
      sepet.setAttribute('aria-pressed', String(var_));
      li.append(sepet);
    }
    if (modul.isaretlenir) {
      // Markette kolay olsun: satırın tamamı işaretler, düzenleme ayrı düğmede.
      const duz = document.createElement('button');
      duz.type = 'button';
      duz.className = 'duzenle';
      duz.setAttribute('aria-label', 'Düzenle');
      duz.textContent = '⋯';
      duz.addEventListener('click', (e) => { e.stopPropagation(); eylemler.duzenle(item); });
      li.append(duz);
      li.addEventListener('click', () => eylemler.alindiDegistir?.(item));
    } else {
      li.addEventListener('click', () => eylemler.duzenle(item));
    }
    ul.append(li);
    const oneri = eylemler.stokOnerisi?.(item);
    if (oneri) {
      li.classList.add('seritli');
      ul.append(stokSeridi(item, oneri, eylemler));
    }
  });
  kap.append(ul);
  return kap;
}
