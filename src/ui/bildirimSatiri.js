// Faturalar listesinin altındaki "haber ver" satırı.
import { bildirimDurumu } from '../data/bildirim.js';

const METIN = {
  kapali: 'Son ödeme günü yaklaşınca bu telefona haber gelsin.',
  acik: 'Bildirim açık. 3 gün kala, 1 gün kala ve son gün sabah haber gelir.',
  engelli: 'Bildirim izni kapalı. iPhone Ayarlar → Bildirimler → Evimiz’den açabilirsin.',
  'ana-ekran': 'Bildirim için Evimiz’i ana ekrandaki simgesinden aç.',
};

const HATALAR = {
  'permission-denied': 'Bildirim için Firebase kuralı henüz güncellenmemiş.',
  'hazir-degil': 'Uygulama hazırlanıyor. Kapatıp açınca tekrar dene.',
};

/** @param {{ durum?: () => string }} secenekler */
export function bildirimSatiriKur({ durum = bildirimDurumu } = {}) {
  const el = document.createElement('div');
  el.className = 'haber';
  el.innerHTML = '<span class="haber-ik" aria-hidden="true">🔔</span><p role="status"></p><button type="button" class="dugme"></button>';
  const p = el.querySelector('p');
  const dugme = el.querySelector('button');
  let servis = null;

  function ciz(hata) {
    const d = durum();
    el.hidden = !servis || !METIN[d];
    p.textContent = hata ?? METIN[d] ?? '';
    dugme.hidden = d !== 'kapali' && d !== 'acik';
    dugme.textContent = d === 'acik' ? 'Kapat' : 'Aç';
    dugme.classList.toggle('ikincil', d === 'acik');
  }

  dugme.addEventListener('click', async () => {
    dugme.disabled = true;
    let hata;
    try {
      if (durum() === 'acik') await servis.kapat();
      else await servis.ac();
    } catch (err) {
      console.error(err);
      hata = HATALAR[err?.code] ?? 'Olmadı. İnternetini kontrol edip tekrar dene.';
    }
    dugme.disabled = false;
    ciz(hata);
  });

  ciz();
  return {
    el,
    /** Eve bağlanınca servis, çıkınca null. */
    bagla(yeni) { servis = yeni; ciz(); },
    yenile() { ciz(); },
  };
}
