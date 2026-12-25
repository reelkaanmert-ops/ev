// Ev kodu ekranı (telefon başına bir kez) ve kısa bildirimler.
import { kodCoz } from '../lib/evKodu.js';

const HATALAR = {
  'auth/network-request-failed': 'İnternet bağlantısı yok. Bağlanınca tekrar dene.',
  'auth/admin-restricted-operation': "Firebase'de anonim giriş henüz açılmamış.",
  'auth/operation-not-allowed': "Firebase'de anonim giriş henüz açılmamış.",
  'auth/too-many-requests': 'Çok fazla deneme. Biraz bekleyin.',
};

export function baglantiHataMetni(kod) {
  return HATALAR[kod] ?? 'Bağlanılamadı. Tekrar dene.';
}

/**
 * @param {HTMLElement} el
 * @param {{ baglan: (kod: string, ad: string) => Promise<unknown> }} secenekler
 *   kod tiresiz küçük harf gelir.
 */
export function kodEkraniKur(el, { baglan }) {
  el.innerHTML = `
    <form class="giris-kart" novalidate autocomplete="off">
      <div class="giris-ev" aria-hidden="true">⌂</div>
      <h1>Evimiz</h1>
      <p class="giris-alt">Bu telefonu evine bağla. Yalnız bir kez sorulur.</p>
      <div class="alan">
        <label for="ev-kodu">Ev kodu</label>
        <input id="ev-kodu" type="text" placeholder="abcd-efgh-jkmn-pqrs" autocapitalize="off" autocorrect="off" spellcheck="false">
      </div>
      <div class="alan">
        <label for="ev-ad">Adın</label>
        <input id="ev-ad" type="text" placeholder="ör. Kaan" autocomplete="given-name" maxlength="20">
      </div>
      <div class="form-hata" role="alert"></div>
      <button class="dugme" type="submit">Bağlan</button>
    </form>`;
  const form = el.querySelector('form');
  const kodAlan = el.querySelector('#ev-kodu');
  const adAlan = el.querySelector('#ev-ad');
  const hata = el.querySelector('.form-hata');
  const dugme = el.querySelector('button[type=submit]');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hata.textContent = '';
    const kod = kodCoz(kodAlan.value);
    if (!kod) { hata.textContent = 'Kod hatalı. Harfleri kontrol et.'; return; }
    const ad = adAlan.value.trim();
    if (!ad) { hata.textContent = 'Adını yaz.'; return; }
    dugme.disabled = true;
    dugme.textContent = 'Bağlanıyor…';
    try {
      await baglan(kod, ad);
    } catch (err) {
      console.error(err);
      hata.textContent = baglantiHataMetni(err?.code);
    } finally {
      dugme.disabled = false;
      dugme.textContent = 'Bağlan';
    }
  });

  return {
    goster() {
      el.hidden = false;
      document.body.classList.add('girissiz');
    },
    gizle() {
      el.hidden = true;
      hata.textContent = '';
      document.body.classList.remove('girissiz');
    },
  };
}

let bildirimZamani = null;
/** Ekranın altında 4 saniyelik kısa bir mesaj. bilgi: hata değil, haber. */
export function bildir(metin, bilgi = false) {
  const b = document.getElementById('bildirim');
  if (!b) return;
  b.textContent = metin;
  b.classList.toggle('bilgi', bilgi);
  b.hidden = false;
  clearTimeout(bildirimZamani);
  bildirimZamani = setTimeout(() => { b.hidden = true; }, 4000);
}
