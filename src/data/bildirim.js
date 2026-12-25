// Telefonun bildirim aboneliği. Kayıtlar evler/<ev kodu>/bildirim altında durur:
//   anahtar   → evin gönderme anahtarı (ilk açan telefon üretir)
//   durum     → gönderen işin son çalışma zamanı
//   <cihaz>   → bildirim alan her telefon
// Gönderen: scripts/bildirim-gonder.mjs (GitHub Actions, her sabah).
const CIHAZ = 'ev.bildirim'; // localStorage: bu telefonun kayıt kimliği; varsa bildirim açık demektir

export function base64url(tampon) {
  return btoa(String.fromCharCode(...new Uint8Array(tampon))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function baytlar(metin) {
  const b64 = metin.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

/** Web Push (VAPID) anahtar çifti. */
export async function anahtarUret() {
  const cift = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
  const [acik, ozel] = await Promise.all([
    crypto.subtle.exportKey('raw', cift.publicKey),
    crypto.subtle.exportKey('jwk', cift.privateKey),
  ]);
  return { acik: base64url(acik), ozel: ozel.d };
}

function hata(kod) {
  return Object.assign(new Error(kod), { code: kod });
}

/** Çevrimdışıyken Firestore yazması hiç sonuçlanmaz; kullanıcı beklemede kalmasın. */
function sureli(is, ms = 15000) {
  let z;
  const sure = new Promise((_, red) => { z = setTimeout(() => red(hata('zaman-asimi')), ms); });
  return Promise.race([is, sure]).finally(() => clearTimeout(z));
}

/** @returns {'yok' | 'ana-ekran' | 'engelli' | 'acik' | 'kapali'} */
export function bildirimDurumu(w = globalThis) {
  const destek = 'Notification' in w && 'PushManager' in w && 'serviceWorker' in w.navigator;
  if (!destek) {
    // iPhone'da bildirim yalnız ana ekrana eklenen uygulamada vardır.
    return /iPhone|iPad/.test(w.navigator.userAgent) && !w.navigator.standalone ? 'ana-ekran' : 'yok';
  }
  if (w.Notification.permission === 'denied') return 'engelli';
  return w.Notification.permission === 'granted' && w.localStorage.getItem(CIHAZ) ? 'acik' : 'kapali';
}

export function bildirimServisi({ db, fs, ev, ad }) {
  const belge = (id) => fs.doc(db, 'evler', ev, 'bildirim', id);

  async function evAnahtari() {
    const yeni = await anahtarUret();
    // İki telefon aynı anda açarsa ikisi de aynı anahtarı kullansın.
    return fs.runTransaction(db, async (t) => {
      const var_ = await t.get(belge('anahtar'));
      if (var_.exists()) return var_.data().acik;
      t.set(belge('anahtar'), yeni);
      return yeni.acik;
    });
  }

  async function abone(acik) {
    if (!(await navigator.serviceWorker.getRegistration())) throw hata('hazir-degil');
    const kayit = await navigator.serviceWorker.ready; // abonelik için çalışanın etkin olması gerekir
    const anahtar = baytlar(acik);
    let abonelik = await kayit.pushManager.getSubscription();
    const eski = abonelik?.options?.applicationServerKey;
    if (eski && base64url(eski) !== acik) { // başka bir eve ait
      await abonelik.unsubscribe();
      abonelik = null;
    }
    return abonelik ?? kayit.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: anahtar });
  }

  async function kaydet() {
    const { endpoint, keys } = (await abone(await evAnahtari())).toJSON();
    const id = localStorage.getItem(CIHAZ) ?? crypto.randomUUID();
    await fs.setDoc(belge(id), { endpoint, keys, ad }, { merge: true });
    localStorage.setItem(CIHAZ, id);
  }

  return {
    /** Doğrudan dokunuşla çağrılmalı: iOS izni yalnız o zaman sorar. */
    async ac() {
      if ((await Notification.requestPermission()) !== 'granted') return false;
      await sureli(kaydet());
      return true;
    },
    async kapat() {
      const id = localStorage.getItem(CIHAZ);
      localStorage.removeItem(CIHAZ);
      if (id) fs.deleteDoc(belge(id)).catch((err) => console.error(err));
      const kayit = await navigator.serviceWorker?.getRegistration();
      await (await kayit?.pushManager?.getSubscription())?.unsubscribe();
    },
    /** Telefon aboneliği yenilemiş olabilir; açılışta kaydı tazele. */
    async tazele() {
      if (bildirimDurumu() === 'acik') await sureli(kaydet());
    },
  };
}
