// Yeni sürüm yayınlanınca "Yeni sürüm var · Yenile" çubuğunu gösterir.
import { registerSW } from 'virtual:pwa-register';

export function guncellemeKur(el) {
  const guncelle = registerSW({
    onNeedRefresh() {
      el.innerHTML = '<span>Yeni sürüm var</span><button type="button">Yenile</button>';
      el.hidden = false;
      el.querySelector('button').addEventListener('click', () => guncelle(true));
    },
    onRegisteredSW(_url, kayit) {
      // Uygulama uzun süre açık kalırsa saatte bir yeni sürüm var mı bak.
      if (kayit) setInterval(() => kayit.update(), 60 * 60 * 1000);
    },
  });
}
