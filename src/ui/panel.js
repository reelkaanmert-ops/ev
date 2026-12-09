// Odaya yaklaşınca alttan açılan buzlu panel: yarım → tam, aşağı kaydırınca bir kademe iner.
import { listeCiz } from './liste.js';
import { formCiz, formOku, hatalariGoster } from './form.js';

/**
 * @param {HTMLElement} el
 * @param {{ store, eveDon: () => void }} secenekler
 */
export function panelKur(el, { store, eveDon }) {
  el.innerHTML = `
    <div class="tutamak"><span></span></div>
    <div class="ust">
      <h2></h2>
      <p class="alt-baslik"></p>
    </div>
    <div class="govde"></div>`;
  const h2 = el.querySelector('h2');
  const alt = el.querySelector('.alt-baslik');
  const govde = el.querySelector('.govde');
  const tutamak = el.querySelector('.tutamak');

  let modul = null;
  let birak = null;
  let arama = '';
  let formAcik = false;

  function durumYap(d) { el.dataset.durum = d; }

  // Araç çubuğu (arama + Ekle) bir kez kurulur; yazarken yalnız liste yenilenir, odak kaybolmaz.
  const arac = document.createElement('div');
  arac.className = 'arac';
  const ara = Object.assign(document.createElement('input'), { className: 'arama', type: 'search', placeholder: 'Ara…' });
  ara.addEventListener('input', () => { arama = ara.value; ciz(); });
  ara.addEventListener('focus', () => durumYap('tam'));
  const ekle = Object.assign(document.createElement('button'), { type: 'button', className: 'dugme', textContent: '+ Ekle' });
  ekle.addEventListener('click', () => formGoster());
  arac.append(ara, ekle);
  const listeKap = document.createElement('div');

  function listeGoster(items) {
    if (formAcik) return;
    listeKap.replaceChildren(listeCiz(modul, items, {
      arama,
      ekle: () => formGoster(),
      duzenle: (item) => formGoster(item),
      alindiDegistir: (item) => store.update(modul.id, item.id, { [modul.isaretlenir]: !item[modul.isaretlenir] }),
    }));
    arac.hidden = !items.length;
    if (govde.firstChild !== arac) govde.replaceChildren(arac, listeKap);
  }

  function ciz() { listeGoster(store.list(modul.id)); }

  function formGoster(kayit) {
    formAcik = true;
    durumYap('tam');
    const form = formCiz(modul, kayit ?? {});
    const dugmeler = document.createElement('div');
    dugmeler.className = 'dugmeler';
    const vazgec = Object.assign(document.createElement('button'), { type: 'button', className: 'dugme ikincil', textContent: 'Vazgeç' });
    const kaydet = Object.assign(document.createElement('button'), { type: 'submit', className: 'dugme', textContent: 'Kaydet' });
    dugmeler.append(vazgec, kaydet);
    if (kayit) {
      const sil = Object.assign(document.createElement('button'), { type: 'button', className: 'dugme tehlike', textContent: 'Sil' });
      sil.addEventListener('click', () => {
        if (!confirm('Bu kayıt silinsin mi?')) return;
        store.remove(modul.id, kayit.id);
        formKapat();
      });
      dugmeler.prepend(sil);
    }
    form.append(dugmeler);
    vazgec.addEventListener('click', formKapat);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const { veri, hatalar } = formOku(modul, form);
      if (Object.keys(hatalar).length) { hatalariGoster(form, hatalar); return; }
      if (kayit) store.update(modul.id, kayit.id, veri);
      else store.add(modul.id, veri);
      formKapat();
    });
    alt.textContent = kayit ? 'Kaydı düzenle' : 'Yeni kayıt';
    govde.replaceChildren(form);
    govde.scrollTop = 0;
    if (!kayit) setTimeout(() => form.querySelector('input:not([type=hidden]), select')?.focus(), 350);
  }

  function formKapat() {
    formAcik = false;
    alt.textContent = modul.yer;
    ciz();
  }

  // Tutamaktan ve başlıktan sürükleme
  let basY = null;
  const surukle = [tutamak, el.querySelector('.ust')];
  surukle.forEach((s) => {
    s.addEventListener('pointerdown', (e) => { basY = e.clientY; s.setPointerCapture(e.pointerId); });
    s.addEventListener('pointerup', (e) => {
      if (basY === null) return;
      const dy = e.clientY - basY;
      basY = null;
      if (dy < -40) durumYap('tam');
      else if (dy > 40) el.dataset.durum === 'tam' ? durumYap('yarim') : eveDon();
      else if (Math.abs(dy) < 6 && s === tutamak) durumYap(el.dataset.durum === 'tam' ? 'yarim' : 'tam');
    });
  });

  return {
    ac(m) {
      modul = m;
      arama = '';
      ara.value = '';
      govde.replaceChildren();
      formAcik = false;
      h2.innerHTML = '';
      h2.append(Object.assign(document.createElement('span'), { textContent: m.ik }), m.ad);
      alt.textContent = m.yer;
      birak = store.subscribe(m.id, (items) => listeGoster(items));
      durumYap('yarim');
    },
    kapat() {
      birak?.();
      birak = null;
      formAcik = false;
      durumYap('kapali');
    },
    get durum() { return el.dataset.durum ?? 'kapali'; },
  };
}
