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
import { firebaseHazirMi, firebaseBaslat } from './data/firebase.js';
import { createFirestoreStore } from './data/firestoreStore.js';
import { firebaseConfig, kullanicilar } from './data/firebaseAyar.js';
import { girisKur, bildir } from './ui/giris.js';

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
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tazele(); });

  const nesneModul = new Map(moduller.map((m) => [nesneler[m.nesne], m.id]));
  sahne.nesneTiklaninca([...nesneModul.keys()], (mesh) => odayaGit(nesneModul.get(mesh)));

  let odadaki = null;
  async function odayaGit(id) {
    if (odadaki || sahne.mesgulMu()) return;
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

  panel = panelKur($('panel'), { store, eveDon });
  function paneliAc(m) { panel.ac(m); }
  function paneliKapat() { panel.kapat(); }

  tazele();
  const giris = baglan();
  await sahne.genel(2400);
  etiketler.goster(true);
  await giris;

  // Ayar boşsa yerel depolama (geliştirme), doluysa Firebase + giriş ekranı.
  async function baglan() {
    if (!firebaseHazirMi(firebaseConfig)) {
      const yerel = createStore();
      if (import.meta.env.DEV) (await import('./data/ornek.js')).ornekYukle(yerel);
      store.bagla(yerel);
      return;
    }
    const fb = await firebaseBaslat(firebaseConfig);
    const girisEkrani = girisKur($('giris'), { girisYap: fb.girisYap });
    const hesap = $('hesap');
    let ad = '';
    hesap.addEventListener('click', async () => {
      if (!confirm(`${ad} olarak giriş yapıldı.\nÇıkış yapılsın mı?`)) return;
      await eveDon();
      await fb.cikisYap();
    });
    fb.oturumuIzle((kullanici) => {
      if (kullanici) {
        ad = kullanicilar[kullanici.uid] ?? kullanici.email ?? 'Biri';
        store.bagla(createFirestoreStore({ db: fb.db, ad, hataBildir: bildir, fs: fb.fs }));
        hesap.textContent = ad.slice(0, 1).toLocaleUpperCase('tr-TR');
        hesap.hidden = false;
        girisEkrani.gizle();
      } else {
        store.bagla(null); // önceki kişinin verisi ekranda kalmasın
        hesap.hidden = true;
        girisEkrani.goster();
      }
    });
  }
}

if (!import.meta.env.DEV) guncellemeKur($('guncelleme'));
basla();
