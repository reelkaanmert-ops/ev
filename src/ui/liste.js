// Bir bölümün kayıt listesi.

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

/**
 * @param {{ duzenle(item), alindiDegistir?(item), ekle(), arama?: string }} eylemler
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
    b.append(Object.assign(document.createElement('span'), { className: 'ad', textContent: s.baslik }));
    if (s.alt) {
      const a = document.createElement('small');
      a.textContent = s.alt;
      b.append(a);
    }
    const d = document.createElement('span');
    d.className = `d${s.uyari ? ' uyari' : ''}`;
    d.textContent = s.deger;
    li.append(b, d);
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
  });
  kap.append(ul);
  return kap;
}
