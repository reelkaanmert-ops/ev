// Odaya yaklaşınca alttan açılan buzlu panel: yarım → tam, aşağı kaydırınca bir kademe iner.
import { listeCiz } from './liste.js';
import { STOK_BOLUMLERI, listedekiMadde, maddeYap, stokOnerisi, stokIslemi } from '../modules/stok.js';
import { formCiz, formOku, hatalariGoster } from './form.js';

/**
 * @param {HTMLElement} el
 * @param {{ store, eveDon: () => void, bildir?: (metin: string, bilgi?: boolean) => void, listeler?: () => object }} secenekler
 *   listeler: bütün bölümlerin son listeleri (bölümler arası kayıtlar için)
 */
export function panelKur(el, { store, eveDon, bildir = () => {}, listeler = () => ({}) }) {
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
  let yan = {}; // bağlı bölümlerin son listeleri: stokta alis, alis'te stok bölümleri
  let stokMiktarlari = new Map(); // madde id → şeritte seçilen miktar
  let sonItems = []; // subscribe'tan gelen son liste; UI store.list okumaz (Aşama 2: Firebase)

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
  const temizle = Object.assign(document.createElement('button'), { type: 'button', className: 'dugme ikincil temizle' });
  temizle.addEventListener('click', alinanlariTemizle);

  function listeGoster(items) {
    sonItems = items;
    if (formAcik) return;
    listeKap.replaceChildren(listeCiz(modul, items, {
      arama,
      ekle: () => formGoster(),
      duzenle: (item) => formGoster(item),
      alindiDegistir,
      ...bagEylemleri(),
    }));
    const alinan = modul.id === 'alis' && !arama ? items.filter((it) => it.alindi).length : 0;
    temizle.textContent = `Alınanları temizle (${alinan})`;
    temizle.hidden = !alinan;
    arac.hidden = !items.length;
    if (govde.firstChild !== arac) govde.replaceChildren(arac, listeKap, temizle);
  }

  function alindiDegistir(item) {
    const patch = { [modul.isaretlenir]: !item[modul.isaretlenir] };
    if (item.stokta) patch.stokta = false; // işareti kaldırılan madde yeniden alınınca öneri yine çıksın
    return guvenli(() => store.update(modul.id, item.id, patch));
  }

  /** Stok ↔ Alınacaklar bağının liste eylemleri; diğer bölümlerde boş. */
  function bagEylemleri() {
    const bolum = modul.id;
    if (STOK_BOLUMLERI.includes(bolum)) {
      return {
        listede: (urun) => !!listedekiMadde(bolum, urun, yan.alis ?? []),
        listeyeEkle(urun) {
          const madde = listedekiMadde(bolum, urun, yan.alis ?? []);
          if (!madde) return guvenli(() => store.add('alis', maddeYap(bolum, urun)));
          // İkinci dokunuş geri alır; elle yazılmış maddeye dokunmaz.
          if (madde.stokId === urun.id) return guvenli(() => store.remove('alis', madde.id));
        },
      };
    }
    if (bolum !== 'alis') return {};
    return {
      stokOnerisi(madde) {
        const o = stokOnerisi(madde, yan);
        return o && { ...o, miktar: stokMiktarlari.get(madde.id) ?? o.miktar };
      },
      stokMiktar(madde, miktar) { stokMiktarlari.set(madde.id, miktar); ciz(); },
      stogaEkle: (madde, miktar) => guvenli(async () => {
        const is = stokIslemi(madde, yan, miktar);
        if (!is) return;
        await store.toplu([
          { tur: is.id ? 'guncelle' : 'ekle', col: is.bolum, id: is.id ?? store.yeniKimlik(is.bolum), veri: is.veri },
          { tur: 'guncelle', col: 'alis', id: madde.id, veri: { stokta: true } },
        ]);
        stokMiktarlari.delete(madde.id);
      }),
    };
  }

  function alinanlariTemizle() {
    const alinanlar = sonItems.filter((it) => it.alindi);
    const bekleyen = alinanlar.filter((it) => { const o = stokOnerisi(it, yan); return o && !o.bitti; }).length;
    const not = bekleyen ? `\n${bekleyen} tanesi henüz stoğa eklenmedi.` : '';
    if (!confirm(`Alınan ${alinanlar.length} madde listeden silinsin mi?${not}`)) return;
    return guvenli(() => store.toplu(alinanlar.map((it) => ({ tur: 'sil', col: 'alis', id: it.id }))));
  }

  function ciz() { listeGoster(sonItems); }

  // Yazma işlemleri: şimdi eşzamanlı, Aşama 2'de Promise döner. Hata olursa mesaj göster.
  async function guvenli(is, hataEl) {
    try {
      await is();
      return true;
    } catch (err) {
      console.error(err);
      const mesaj = 'Kaydedilemedi. Tekrar deneyin.';
      if (hataEl) hataEl.textContent = mesaj;
      else alert(mesaj);
      return false;
    }
  }

  // Yalnız değişen alanlar yazılır: form açıkken eşin yaptığı değişiklik ezilmesin.
  function degisenler(kayit, veri) {
    const ayni = (alan) => (alan.tur === 'onay' ? !!kayit[alan.ad] === veri[alan.ad] : (kayit[alan.ad] ?? null) === veri[alan.ad]);
    return Object.fromEntries(modul.alanlar.filter((a) => a.tur !== 'gizli' && a.ad in veri && !ayni(a)).map((a) => [a.ad, veri[a.ad]]));
  }

  function kaydiYaz(kayit, veri) {
    const degisen = kayit ? degisenler(kayit, veri) : veri;
    if (!Object.keys(degisen).length) return;
    if (modul.kaydet) {
      const id = kayit?.id ?? store.yeniKimlik(modul.id);
      const onceki = kayit ? sonItems.find((it) => it.id === id) ?? kayit : null;
      const { islemler, mesaj } = modul.kaydet({ id, onceki, degisen, listeler: { ...listeler(), [modul.id]: sonItems } });
      store.toplu(islemler);
      if (mesaj) bildir(mesaj, true);
    } else if (kayit) store.update(modul.id, kayit.id, degisen);
    else store.add(modul.id, veri);
  }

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
      sil.addEventListener('click', async () => {
        if (!confirm('Bu kayıt silinsin mi?')) return;
        if (await guvenli(() => store.remove(modul.id, kayit.id), formHata)) formKapat();
      });
      dugmeler.prepend(sil);
    }
    const formHata = Object.assign(document.createElement('div'), { className: 'form-hata' });
    form.append(formHata, dugmeler);
    vazgec.addEventListener('click', formKapat);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const { veri, hatalar } = formOku(modul, form);
      if (Object.keys(hatalar).length) { hatalariGoster(form, hatalar); return; }
      formHata.textContent = '';
      kaydet.disabled = true;
      const tamam = await guvenli(() => kaydiYaz(kayit, veri), formHata);
      kaydet.disabled = false;
      if (tamam) formKapat();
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
    s.addEventListener('pointerdown', (e) => { basY = e.clientY; s.setPointerCapture?.(e.pointerId); });
    s.addEventListener('pointercancel', () => { basY = null; });
    s.addEventListener('pointerup', (e) => {
      if (basY === null) return;
      const dy = e.clientY - basY;
      basY = null;
      if (dy < -40) durumYap('tam');
      else if (dy > 40) el.dataset.durum === 'tam' || formAcik ? durumYap('yarim') : eveDon();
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
      sonItems = [];
      h2.innerHTML = '';
      h2.append(Object.assign(document.createElement('span'), { textContent: m.ik }), m.ad);
      alt.textContent = m.yer;
      yan = {};
      stokMiktarlari = new Map();
      let hazir = false; // yan listeler bölümün kendi listesinden önce gelirse boş liste çizilmesin
      const yanlar = m.id === 'alis' ? STOK_BOLUMLERI : STOK_BOLUMLERI.includes(m.id) ? ['alis'] : [];
      const birakanlar = yanlar.map((col) => store.subscribe(col, (items) => { yan[col] = items; if (hazir) ciz(); }));
      birakanlar.push(store.subscribe(m.id, (items) => { hazir = true; listeGoster(items); }));
      birak = () => birakanlar.forEach((b) => b());
      durumYap('yarim');
    },
    kapat() {
      birak?.();
      birak = null;
      formAcik = false;
      durumYap('kapali');
    },
    /** Gün değişince satırlardaki uyarıları yeniden hesaplamak için. */
    yenile() { if (modul) ciz(); },
    get durum() { return el.dataset.durum ?? 'kapali'; },
  };
}
