// Giriş ekranı ve kısa bildirimler.
const HATALAR = {
  'auth/invalid-credential': 'E-posta ya da şifre yanlış.',
  'auth/wrong-password': 'E-posta ya da şifre yanlış.',
  'auth/user-not-found': 'E-posta ya da şifre yanlış.',
  'auth/invalid-email': 'E-posta adresi geçersiz.',
  'auth/network-request-failed': 'İnternet bağlantısı yok.',
  'auth/too-many-requests': 'Çok fazla deneme. Biraz bekleyin.',
  'auth/user-disabled': 'Bu hesap kapatılmış.',
  'auth/configuration-not-found': "Firebase'de e-posta girişi henüz açılmamış.",
  'auth/operation-not-allowed': "Firebase'de e-posta girişi henüz açılmamış.",
};

export function girisHataMetni(kod) {
  return HATALAR[kod] ?? 'Giriş yapılamadı.';
}

/**
 * @param {HTMLElement} el
 * @param {{ girisYap: (eposta: string, sifre: string) => Promise<unknown> }} secenekler
 */
export function girisKur(el, { girisYap }) {
  el.innerHTML = `
    <form class="giris-kart" novalidate>
      <div class="giris-ev" aria-hidden="true">⌂</div>
      <h1>Evimiz</h1>
      <p class="giris-alt">İkimizin evi. Devam etmek için giriş yap.</p>
      <div class="alan">
        <label for="giris-eposta">E-posta</label>
        <input id="giris-eposta" type="email" autocomplete="username" inputmode="email" autocapitalize="off" required>
      </div>
      <div class="alan">
        <label for="giris-sifre">Şifre</label>
        <input id="giris-sifre" type="password" autocomplete="current-password" required>
      </div>
      <div class="form-hata" role="alert"></div>
      <button class="dugme" type="submit">Giriş yap</button>
    </form>`;
  const form = el.querySelector('form');
  const eposta = el.querySelector('#giris-eposta');
  const sifre = el.querySelector('#giris-sifre');
  const hata = el.querySelector('.form-hata');
  const dugme = el.querySelector('button[type=submit]');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hata.textContent = '';
    if (!eposta.value.trim() || !sifre.value) {
      hata.textContent = 'E-posta ve şifreyi yaz.';
      return;
    }
    dugme.disabled = true;
    dugme.textContent = 'Giriliyor…';
    try {
      await girisYap(eposta.value.trim(), sifre.value);
      sifre.value = '';
    } catch (err) {
      console.error(err);
      hata.textContent = girisHataMetni(err?.code);
    } finally {
      dugme.disabled = false;
      dugme.textContent = 'Giriş yap';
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
/** Ekranın üstünde 4 saniyelik kısa bir mesaj. */
export function bildir(metin) {
  const b = document.getElementById('bildirim');
  if (!b) return;
  b.textContent = metin;
  b.hidden = false;
  clearTimeout(bildirimZamani);
  bildirimZamani = setTimeout(() => { b.hidden = true; }, 4000);
}
