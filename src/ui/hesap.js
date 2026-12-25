// Sağ üstteki baş harf düğmesinin penceresi: ev kodunu göster/kopyala, evden çık.
import { kodYaz } from '../lib/evKodu.js';

const GIZLI = '••••-••••-••••-••••';

/**
 * @param {HTMLElement} el
 * @param {{ cik: () => void, kopyala?: (metin: string) => Promise<void> }} secenekler
 */
export function hesapKur(el, { cik, kopyala = (m) => navigator.clipboard.writeText(m) }) {
  function kapat() {
    el.hidden = true;
    el.replaceChildren(); // kod sayfada kalmasın
  }
  el.addEventListener('click', (e) => { if (e.target === el) kapat(); });

  return {
    kapat,
    ac({ ad, kod }) {
      const yazili = kodYaz(kod);
      el.innerHTML = `
        <div class="giris-kart" role="dialog" aria-modal="true" aria-label="Hesap">
          <h1></h1>
          <p class="giris-alt">Ev kodu, yeni bir telefonu bu eve bağlar. Yalnız ikinizde kalsın.</p>
          <div class="ev-kodu-satir">${GIZLI}</div>
          <div class="kod-dugmeler">
            <button type="button" class="dugme ikincil" data-is="goster">Göster</button>
            <button type="button" class="dugme" data-is="kopyala">Kopyala</button>
          </div>
          <button type="button" class="dugme ikincil" data-is="kapat">Kapat</button>
          <button type="button" class="dugme tehlike" data-is="cik">Evden çık</button>
        </div>`;
      el.querySelector('h1').textContent = `${ad} olarak evdesin`;
      const satir = el.querySelector('.ev-kodu-satir');
      const dugme = (is) => el.querySelector(`[data-is=${is}]`);
      const goster = (acik) => {
        satir.textContent = acik ? yazili : GIZLI;
        dugme('goster').textContent = acik ? 'Gizle' : 'Göster';
      };
      dugme('goster').addEventListener('click', () => goster(satir.textContent === GIZLI));
      dugme('kopyala').addEventListener('click', async (e) => {
        const d = e.currentTarget;
        try {
          await kopyala(yazili);
          d.textContent = 'Kopyalandı';
        } catch (err) {
          console.error(err);
          goster(true); // elle seçilip kopyalanabilsin
        }
      });
      dugme('kapat').addEventListener('click', kapat);
      dugme('cik').addEventListener('click', () => { kapat(); cik(); });
      el.hidden = false;
    },
  };
}
