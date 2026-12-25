import * as THREE from 'three';
import './style.css';
import { createStore } from './data/store.js';
import { moduller, modulBul } from './modules/index.js';
import { sahneKur, oranCarpani } from './scene/sahne.js';
import { evKur } from './scene/ev.js';
import { etiketKur } from './scene/etiketler.js';
import { panelKur } from './ui/panel.js';
import { guncellemeKur } from './ui/guncelleme.js';
import { geceYarisinaMs } from './lib/bicim.js';
import { degisebilirStore } from './data/degisebilir.js';
import { firebaseKullanilsinMi, firebaseBaslat } from './data/firebase.js';
import { createFirestoreStore } from './data/firestoreStore.js';
import { firebaseConfig } from './data/firebaseAyar.js';
import { kodEkraniKur, baglantiHataMetni, bildir } from './ui/giris.js';
import { bildirimServisi } from './data/bildirim.js';
import { bildirimSatiriKur } from './ui/bildirimSatiri.js';
import { hesapKur } from './ui/hesap.js';
import { kodCoz } from './lib/evKodu.js';

const $ = (id) => document.getElementById(id);

async function basla() {

  let panel = null;
  const store = degisebilirStore(); // asıl store oturuma göre aşağıda bağlanır

  const sahne = sahneKur($('sahne'));
  const { nesneler, noktalar, kapi } = evKur(sahne.scene);
  const etiketler = etiketKur({
    kamera: sahne.kamera, noktalar, moduller, tiklaninca: odayaGit,
    kapsayici: $('etiketler'), svg: $('cizgiler'),
  });
  sahne.herKare((simdi) => {
    kapi.rotation.y = 0.9 + Math.sin(simdi / 1600) * 0.06;
    etiketler.guncelle();
  });

  const ozetler = {};
  const sonListeler = {};
  for (const m of moduller) {
    store.subscribe(m.id, (items) => {
      sonListeler[m.id] = items;
      ozetler[m.id] = m.ozet(items);
      etiketler.metinleriYenile(ozetler);
    });
  }

  // Uygulama telefonda günlerce açık kalabilir: gün değişince ve ekrana dönünce
  // tarihi, etiketleri ve açık paneli bugüne göre yeniden hesapla.
  function tazele() {
    $('tarih').textContent = new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
    for (const m of moduller) ozetler[m.id] = m.ozet(sonListeler[m.id] ?? []);
    etiketler.metinleriYenile(ozetler);
    panel?.yenile();
  }
  (function geceYarisiKur() {
    setTimeout(() => { tazele(); geceYarisiKur(); }, geceYarisinaMs() + 1000);
  })();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { tazele(); haber.yenile(); } });

  const nesneModul = new Map(moduller.map((m) => [nesneler[m.nesne], m.id]));
  sahne.nesneTiklaninca([...nesneModul.keys()], (mesh) => odayaGit(nesneModul.get(mesh)));

  let odadaki = null;
  async function odayaGit(id) {
    if (odadaki || sahne.mesgulMu() || document.body.classList.contains('girissiz')) return;
    const m = modulBul(id);
    const n = noktalar[m.nesne];
    odadaki = m;
    etiketler.goster(false);
    document.body.classList.add('odada');
    const hedef = new THREE.Vector3(...n.hedef);
    // Dikey ekranda odayı biraz daha uzaktan göster.
    const konum = new THREE.Vector3(...n.kamera).sub(hedef).multiplyScalar(Math.min(1.5, oranCarpani())).add(hedef);
    await sahne.ucus(konum, hedef, 1500);
    paneliAc(m);
  }

  async function eveDon() {
    if (!odadaki || sahne.mesgulMu()) return;
    paneliKapat();
    document.body.classList.remove('odada');
    await sahne.genel(1500);
    odadaki = null;
    etiketler.goster(true);
  }
  $('geri').addEventListener('click', eveDon);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') eveDon(); });

  const haber = bildirimSatiriKur();
  panel = panelKur($('panel'), { store, eveDon, bildir, listeler: () => sonListeler, ekler: { fatura: haber.el } });
  function paneliAc(m) { panel.ac(m); }
  function paneliKapat() { panel.kapat(); }

  tazele();
  const giris = baglan();
  await sahne.genel(2400);
  etiketler.goster(true);
  await giris;

  // Geliştirmede yerel depolama + örnek veri; yayında Firebase + ev kodu.
  async function baglan() {
    if (!firebaseKullanilsinMi(firebaseConfig, { dev: import.meta.env.DEV, zorla: import.meta.env.VITE_FIREBASE })) {
      const yerel = createStore();
      if (import.meta.env.DEV) (await import('./data/ornek.js')).ornekYukle(yerel);
      store.bagla(yerel);
      return;
    }
    document.body.classList.add('girissiz'); // bağlanana kadar odalara girilmesin
    let fb;
    try {
      fb = await firebaseBaslat(firebaseConfig);
    } catch (err) {
      console.error(err);
      document.body.classList.remove('girissiz');
      bildir('Bağlantı kurulamadı. Uygulamayı kapatıp yeniden aç.');
      return;
    }
    const hesap = $('hesap');
    let ad = '';
    let bildirimler = null;
    let evKodu = '';
    const evYap = (kod, kisi) => {
      ad = kisi;
      evKodu = kod;
      store.bagla(createFirestoreStore({ db: fb.db, ev: kod, ad, hataBildir: bildir, fs: fb.fs }));
      bildirimler = bildirimServisi({ db: fb.db, fs: fb.fs, ev: kod, ad });
      haber.bagla(bildirimler);
      bildirimler.tazele().catch((err) => console.error(err));
      hesap.textContent = ad.slice(0, 1).toLocaleUpperCase('tr-TR');
      hesap.hidden = false;
      ekran.gizle();
    };
    const ekran = kodEkraniKur($('giris'), {
      async baglan(kod, kisi) {
        await fb.anonimBaglan();
        localStorage.setItem('ev.kod', kod);
        localStorage.setItem('ev.ad', kisi);
        evYap(kod, kisi);
      },
    });
    const pencere = hesapKur($('hesap-pencere'), { cik: evdenCik });
    hesap.addEventListener('click', () => pencere.ac({ ad, kod: evKodu }));
    async function evdenCik() {
      if (!confirm(`Bu telefon evden çıkarılsın mı? Ev kodunu yeniden yazman gerekir.`)) return;
      await eveDon();
      bildirimler?.kapat().catch((err) => console.error(err)); // bu telefona artık haber gitmesin
      haber.bagla(null);
      store.bagla(null); // önceki verinin ekranda kalmaması için
      localStorage.removeItem('ev.kod');
      localStorage.removeItem('ev.ad');
      hesap.hidden = true;
      ekran.goster();
    }

    const kayitliKod = kodCoz(localStorage.getItem('ev.kod'));
    const kayitliAd = localStorage.getItem('ev.ad');
    if (!kayitliKod || !kayitliAd) return ekran.goster();
    try {
      await fb.anonimBaglan();
      evYap(kayitliKod, kayitliAd);
    } catch (err) {
      console.error(err);
      ekran.goster();
      bildir(baglantiHataMetni(err?.code));
    }
  }
}

if (!import.meta.env.DEV) guncellemeKur($('guncelleme'));
basla();
