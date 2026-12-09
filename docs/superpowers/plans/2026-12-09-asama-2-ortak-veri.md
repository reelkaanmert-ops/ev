# Ev Uygulaması · Aşama 2 (Ortak Veri) Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** İki kişinin aynı veriyi anında gördüğü, e-posta ve şifreyle girilen, çevrimdışı da çalışan bir sürüm. Veriler Firebase Firestore'da tutulur.

**Architecture:**
- `createStore` (localStorage) yalnız geliştirme ve testler için kalır.
- Yayında `createFirestoreStore` kullanılır. İki store'un arayüzü aynıdır: `subscribe`, `add`, `update` ve `remove`.
- Yazmalar yerel önbelleğe hemen uygulanır. Sunucu onayı beklenmez, böylece çevrimdışıyken form takılmaz.
- Sunucunun sonradan reddettiği yazmalar (izin hatası gibi) ekranda bir bildirimle gösterilir.
- Veri yolu: `evler/ortak/<bölüm>/<kayıtId>`.

**Tech Stack:** firebase 13 (modüler SDK: `firebase/app`, `firebase/auth`, `firebase/firestore`), mevcut Vite, Vitest ve jsdom.

**Spec:** `docs/superpowers/specs/2026-12-08-ev-uygulamasi-design.md` (§3, §7 Aşama 2, §8).

## Global Constraints

- Kredi kartı yok, Spark planı. Sunucu fonksiyonu kullanılmaz.
- Giriş e-posta ve şifreyle yapılır, oturum uzun süre açık kalır. Uygulamada kayıt ekranı yoktur, hesaplar Firebase konsolunda elle açılır.
- Güvenlik kuralları okuma ve yazmayı yalnız iki UID'ye izin verir. Firebase'de kayıt API'si herkese açık olduğu için UID kontrolü şarttır.
- Firebase web yapılandırması ve UID'ler depoya girebilir, bunlar gizli değildir. Şifre ve e-posta depoya girmez.
- Çevrimdışı önbellek: `persistentLocalCache` ve `persistentMultipleTabManager`.
- `ekleyen` alanında giriş yapan kişinin adı yazar. Adlar `src/data/firebaseAyar.js` içindeki UID → ad tablosundan gelir.
- Arayüz Türkçe, mevcut görünüş korunur. Giriş ekranı aynı buzlu cam diliyle çizilir.
- Aşama 1'de telefonlara girilmiş yerel veriler taşınmaz. Kullanıcıya ciddi veri girmemesi söylenmişti.

## Review Focus

1. **Çevrimdışı kayıt:** İnternet yokken "Kaydet"e basınca form hemen kapanır, kayıt listede görünür. İnternet gelince kayıt gönderilir. (Görev 1'de test edilir.)
2. **İzin hatası:** Kurallar yazmayı reddederse kayıt listeden düşer ve "Kaydedilemedi" bildirimi çıkar. Uygulama sessizce yanlış durumda kalmaz. (Görev 1'de test edilir.)
3. **Yanlış şifre ya da internet yok:** Giriş ekranında anlaşılır bir Türkçe mesaj çıkar. Düğme kilitli kalmaz. (Görev 2'de test edilir.)
4. **Oturum kapanması:** Çıkış yapılınca dinleyiciler kapanır ve giriş ekranı gelir. Önceki kişinin verisi ekranda kalmaz. (Görev 3'te elle doğrulanır.)
5. **Firebase ayarı boşken (geliştirme):** Uygulama yerel store ve örnek verilerle açılır, çökmez. (Görev 3'te test edilir.)

---

### Task 1: Firestore store'u

**Files:**
- Create: `src/data/firestoreStore.js`, `tests/firestoreStore.test.js`

**Interfaces:**
- Produces: `createFirestoreStore({ db, ad, hataBildir, fs }) -> Store`
  - `fs`: firestore fonksiyonları (`collection`, `doc`, `onSnapshot`, `setDoc`, `updateDoc`, `deleteDoc`). Testte sahteleri verilir.
  - `subscribe(col, cb, hataCb?) -> unsubscribe`. `cb` her anlık görüntüde `[{ id, ...data }]` listesiyle çağrılır.
  - `add(col, data) -> { id, ... }`: Hemen döner. `setDoc` hatası `hataBildir(mesaj)` ile bildirilir.
  - `update(col, id, patch)` ve `remove(col, id)`: Aynı mantıkla çalışır.
  - Yol: `evler/ortak/<col>`.

- [ ] **Step 1:** Testleri yaz.
  - `subscribe`, sahte anlık görüntünün belgelerini `{ id, ...data() }` biçimine çevirir.
  - `add`, `setDoc` çağrısını `ekleyen: 'Kaan'` ve `olusturma` alanlarıyla yapar ve `id` alanını hemen döndürür. Bu durum, `setDoc` hiç çözülmeyen bir Promise döndürse de geçerlidir (çevrimdışı durum).
  - `setDoc` reddedilirse `hataBildir` çağrılır.
  - `update` yalnız patch alanlarını ve `id` olmadan gönderir.
  - `remove` `deleteDoc` çağırır.
- [ ] **Step 2:** `npx vitest run tests/firestoreStore.test.js` çalıştır. Beklenen: FAIL.
- [ ] **Step 3:** `firestoreStore.js` dosyasını yaz. `undefined` alanlar `null` yapılır, çünkü Firestore `undefined` kabul etmez.
- [ ] **Step 4:** Testi çalıştır. Beklenen: PASS. Commit: `feat: Firestore veri katmanı`.

### Task 2: Giriş ekranı

**Files:**
- Create: `src/ui/giris.js`, `tests/giris.test.js`
- Modify: `index.html` (`#giris` ve `#bildirim` öğeleri), `src/style.css`

**Interfaces:**
- Produces:
  - `girisHataMetni(kod: string) -> string`
  - `girisKur(el, { girisYap(eposta, sifre) -> Promise }) -> { goster(), gizle() }`
  - `bildir(metin)`: `#bildirim` öğesinde 4 saniyelik bir bildirim gösterir.

- [ ] **Step 1:** Testleri yaz. `girisHataMetni` için beklenenler:
  - `'auth/invalid-credential'` → `'E-posta ya da şifre yanlış.'`
  - `'auth/network-request-failed'` → `'İnternet bağlantısı yok.'`
  - `'auth/too-many-requests'` → `'Çok fazla deneme. Biraz bekleyin.'`
  - Bilinmeyen kod → `'Giriş yapılamadı.'`

  `girisKur` için: `girisYap` reddedilince mesaj görünür ve düğme yeniden etkin olur.
- [ ] **Step 2:** Testi çalıştır. Beklenen: FAIL.
- [ ] **Step 3:** `giris.js` dosyasını yaz.
  - Giriş kartı tam ekran, koyu zemin üstünde buzlu cam, "Evimiz" başlıklı.
  - Alanlar: `type=email`, `autocomplete=username` ve `type=password`, `autocomplete=current-password`. Böylece iOS şifreyi kaydetmeyi önerir.
  - Bildirim için CSS eklenir.
- [ ] **Step 4:** Testi çalıştır. Beklenen: PASS. Commit: `feat: giriş ekranı`.

### Task 3: Firebase'i bağlama, çıkış, kurallar

**Files:**
- Create: `src/data/firebaseAyar.js`, `src/data/firebase.js`, `firestore.rules`, `tests/acilis.test.js`
- Modify: `src/main.js`, `index.html`, `src/style.css`, `BENİOKU.md`

**Interfaces:**
- `firebaseAyar.js`:
  - `export const firebaseConfig = null` (Kaan değerleri verince doldurulur).
  - `export const kullanicilar = {}` (UID → ad).
- `firebase.js`:
  - `firebaseHazirMi(ayar) -> boolean`
  - `firebaseBaslat() -> { auth, db }`
  - `oturumuIzle(auth, cb(kullanici|null))`
- `main.js`:
  - Firebase hazır değilse yerel store kullanılır (geliştirmede örnek verilerle).
  - Hazırsa oturum izlenir. Kullanıcı yoksa giriş ekranı gösterilir. Kullanıcı varsa Firestore store'u kurulur ve aboneliklere başlanır.
  - Çıkışta tüm abonelikler kapatılır, panel kapanır, eve dönülür ve giriş ekranı gösterilir.
- **Çıkış:** "Evimiz" başlığına dokununca küçük bir menü açılır. Menüde "Kaan olarak giriş yapıldı" bilgisi ve "Çıkış yap" düğmesi bulunur.

- [ ] **Step 1:** `tests/acilis.test.js` dosyasını yaz. Beklenenler:
  - `firebaseHazirMi(null)` → `false`
  - `firebaseHazirMi({ apiKey: 'x', projectId: 'y', appId: 'z' })` → `true`
- [ ] **Step 2:** Testi çalıştır. Beklenen: FAIL. Ardından `firebase.js`, `firebaseAyar.js` ve `main.js` bağlantısını yaz.
- [ ] **Step 3:** `firestore.rules` dosyasını yaz. Kural: `match /evler/{ev}/{bolum}/{kayit}` için `allow read, write: if request.auth != null && request.auth.uid in [<UID1>, <UID2>];`. Bunun dışındaki her şey reddedilir.
- [ ] **Step 4:** `npm test` ve `npm run build` çalıştır. Beklenen: PASS. Ayar boşken `npm run dev` ile açılan uygulama Aşama 1'deki gibi davranır.
- [ ] **Step 5:** Commit: `feat: Firebase bağlantısı, oturum ve çıkış`.

### Task 4: Bekleyen küçük düzeltmeler

**Files:** `src/ui/panel.js`, `vite.config.js`, `src/style.css`, `tests/panel.test.js`

- [ ] **Step 1:** Test yaz: Form açıkken yarım durumda aşağı kaydırmak `eveDon` çağırmaz.
- [ ] **Step 2:** Testi çalıştır. Beklenen: FAIL. Düzeltmeyi yap ve testi çalıştır. Beklenen: PASS.
- [ ] **Step 3:** Yazı tipi önbelleğine `cacheableResponse: { statuses: [0, 200] }` ekle. `#baslik`, `#geri` ve etiket sınırlarına `env(safe-area-inset-left/right)` boşluklarını ekle.
- [ ] **Step 4:** `npm test` ve `npm run build` çalıştır. Commit: `fix: form açıkken kaydırma, çevrimdışı yazı tipi, yan güvenli alan`.

### Task 5: Kaan'ın Firebase bilgileriyle bağlama ve yayın (Kaan ile)

- [ ] **Step 1:** Kaan'ın gönderdiği `firebaseConfig` değerlerini ve iki UID'yi `firebaseAyar.js` ve `firestore.rules` dosyalarına yaz.
- [ ] **Step 2:** Kaan, `firestore.rules` içeriğini Firebase konsolunda Firestore → Rules sekmesine yapıştırıp **Publish** der.
- [ ] **Step 3:** Kaan, Authentication → Settings → Authorized domains listesine `reelkaanmert-ops.github.io` adresini ekler.
- [ ] **Step 4:** Push yap. Beklenen: Actions yeşil yanar.
- [ ] **Step 5:** Kaan iki telefonda dener. Biri bir kayıt ekler, diğerinde birkaç saniye içinde görünür. Uçak modunda eklenen kayıt, internet gelince diğer telefona düşer.
