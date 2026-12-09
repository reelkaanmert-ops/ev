# Ev Uygulaması · Aşama 1 (İskelet) Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bir iPhone'da ana ekrana eklenebilen web uygulaması yapmak. Ana ekran 3D bir ev maketi olacak. Beş bölümün sayfaları, listeleri ve formları çalışacak, veriler şimdilik tarayıcının yerel hafızasında tutulacak. Uygulama GitHub Pages'te `/ev/` altında yayınlanacak.

**Architecture:** Vite ile derlenen, framework kullanmayan ES modülleri. Proje dört katmandan oluşuyor:
- **3D katmanı** (`src/scene/`): Sahne, ev, etiketler ve kamera uçuşu.
- **Arayüz katmanı** (`src/ui/`): Alt panel, liste ve form.
- **Bölüm tanımları** (`src/modules/`): Her bölüm bir veri tanımı olarak yazılır, ortak liste ve form bileşenleri bunlardan çizilir.
- **Veri katmanı** (`src/data/store.js`): Tek bir arayüz. Bu aşamada arkasında `localStorage` var, Aşama 2'de aynı arayüzün arkasına Firebase takılacak.

**Tech Stack:** Node 24, Vite 6, Three.js 0.170, vite-plugin-pwa, Vitest + jsdom, GitHub Actions (Pages).

**Spec:** `docs/superpowers/specs/2026-12-08-ev-uygulamasi-design.md`

## Global Constraints

- Arayüz dili Türkçe. Para birimi ₺ ve tr-TR biçimi (`1.250,50 ₺`). Tarih biçimi GG.AA.YYYY.
- Vite `base` değeri `/ev/` (depo adı `ev`, adres `<kullanıcı>.github.io/ev`). Bu değer sonradan değişmez.
- Projede bu bilgisayara özel yol, araç ya da ayar bulunmaz. Yalnız Git ve Node gerekir.
- Koda sır ya da kişisel veri girmez. Örnek veriler yalnız `npm run dev` sırasında yüklenir, yayına çıkmaz.
- `.superpowers/` klasörü depoya girmez.
- Hedef cihaz iPhone 13 Safari ve ana ekrana eklenmiş PWA. Bu cihazda gölge ve kenar yumuşatma açık olur. Gölgeler `localStorage['ev.kalite']='dusuk'` ayarıyla kapatılabilir.
- Görünüş, `.superpowers/brainstorm/1741-1796729589/content/ev-3d-deneme.html` deneme sürümüyle aynıdır:
  - Yazı tipi Bricolage Grotesque, vurgu rengi `#ffbe78`.
  - Arka plan alacakaranlık lacivert gradyanı.
  - Low-poly maket ev, buzlu "hap" etiketler, uçuş süresi yaklaşık 1,5 sn.
- Bölüm ve 3D nesne eşleşmesi:
  - ecza → banyodaki aynalı dolap
  - yiyecek → buzdolabı
  - fatura → girişteki sayaç panosu
  - gelir → çalışma masası
  - alis → giriş kapısı
- Etiket göstergeleri:
  - ecza: uyarı sayısı
  - yiyecek: ürün sayısı
  - fatura: en yakın ödenmemiş faturaya kalan gün
  - gelir: bu ayın neti
  - alis: açık madde sayısı
  - Rozet yalnız uyarı varsa amber yanar.

## Review Focus

1. **Hiç veri yokken:** Etiketlerde `NaN`, `undefined` ya da `Infinity` görünmez, `—` görünür. Liste "Henüz kayıt yok" der. (Görev 3'te test edilir.)
2. **Türkçe sayı girişi:** "1.250,50" yazınca 1250.5 kaydedilir. "abc" yazılırsa form kaydetmez ve alanı işaretler. (Görev 2'de test edilir.)
3. **Tarihi geçmiş kayıtlar:** Son kullanma tarihi geçmiş ilaç da uyarı sayılır. Son ödeme günü geçmiş ödenmemiş fatura "gecikti" diye gösterilir, eksi gün olarak değil. (Görev 3'te test edilir.)
4. **Bozuk yerel hafıza:** `localStorage` içinde bozuk JSON varsa uygulama çökmez, o koleksiyonu boş liste olarak açar. (Görev 2'de test edilir.)
5. **Arka arkaya dokunma:** Uçuş sürerken ikinci bir etikete ya da "Eve dön"e dokunmak yok sayılır. Kamera yarım kalmaz. (Görev 4'te elle doğrulanır.)

---

### Görev 1: Proje iskeleti, yayın hattı, BENİOKU

**Files:**
- Create: `package.json`, `vite.config.js`, `index.html`, `src/main.js`, `src/style.css`, `.gitignore`, `BENİOKU.md`, `.github/workflows/deploy.yml`, `tests/smoke.test.js`

**Interfaces:**
- Produces:
  - npm betikleri: `dev`, `build`, `preview`, `test` (`vitest run`).
  - `index.html` içinde şu öğeler bulunur: `#sahne`, `#etiketler`, `#cizgiler` (svg), `#panel`, `#geri`, `#guncelleme`.

- [ ] **Step 1:** `C:\Users\kaan.sahin\Desktop\Claude\EvUygulamasi` içinde `git init -b main` çalıştır. `.gitignore` dosyasına `node_modules/`, `dist/` ve `.superpowers/` yaz.
- [ ] **Step 2:** `npm init -y` çalıştır. Ardından `npm i three@0.170` ve `npm i -D vite@6 vitest jsdom vite-plugin-pwa` kur. `"type": "module"` ayarını ve dört betiği ekle.
- [ ] **Step 3:** `vite.config.js` dosyasında `base: '/ev/'` ve `test: { environment: 'jsdom' }` ayarlarını yap.
- [ ] **Step 4:** Smoke testini yaz: `tests/smoke.test.js` dosyası `index.html` dosyasını okur ve altı kimliğin hepsinin içinde bulunduğunu doğrular.
- [ ] **Step 5:** `npm test` çalıştır. Beklenen: FAIL, çünkü `index.html` henüz yok.
- [ ] **Step 6:** `index.html` dosyasını yaz:
  - `lang="tr"`
  - `viewport-fit=cover` (iPhone çentiği için)
  - Bricolage Grotesque bağlantısı
  - Altı öğe
  - `src/main.js` modülü

  `style.css` dosyasında deneme sürümündeki renk değişkenleri ve `env(safe-area-inset-*)` boşlukları bulunur. `main.js` şimdilik boş bir başlangıç fonksiyonudur.
- [ ] **Step 7:** `npm test` ve `npm run build` çalıştır. Beklenen: PASS, `dist/index.html` oluşur ve içindeki varlık yolları `/ev/` ile başlar.
- [ ] **Step 8:** `.github/workflows/deploy.yml` dosyasını yaz. Akış şöyle:
  - `main` dalına gönderimde çalışır.
  - Sırasıyla `actions/checkout`, `actions/setup-node` (node 24), `npm ci`, `npm test` ve `npm run build` adımları.
  - Sonra `actions/upload-pages-artifact` (`dist`) ve `actions/deploy-pages` gelir.
  - İzinler: `pages: write`, `id-token: write`.
- [ ] **Step 9:** `BENİOKU.md` dosyasını Türkçe yaz. İçindekiler:
  - Gerekenler: Git ve Node 24.
  - Yeni bilgisayarda: `git clone`, `npm ci`, `npm run dev`.
  - Değişiklik yayınlama: `git add`, `git commit`, `git push`. Yayın yaklaşık 1 dakika sürer.
  - Telefonda güncelleme: "Yeni sürüm var" uyarısı.
  - Veriler kodda değil, Aşama 2'den sonra Firebase'de.
- [ ] **Step 10:** Commit: `chore: proje iskeleti ve GitHub Pages yayını`.

### Görev 2: Yardımcılar ve yerel veri katmanı

**Files:**
- Create: `src/lib/bicim.js`, `src/data/store.js`, `tests/bicim.test.js`, `tests/store.test.js`

**Interfaces:**
- Produces (`src/lib/bicim.js`):
  - `paraYaz(n: number) -> string`: `1250.5` için `"1.250,50 ₺"` döner.
  - `paraOku(s: string) -> number|null`: `"1.250,50"` için `1250.5`, `"abc"` için `null` döner.
  - `tarihYaz(iso: string) -> string`: `"2027-01-05"` için `"05.01.2027"` döner.
  - `gunFarki(iso: string, bugun?: Date) -> number`: Bugünden o güne kalan tam gün sayısı. Geçmiş tarih için eksi döner.
- Produces (`src/data/store.js`):
  - `createStore(backend = localStorage) -> Store`
  - `Store.list(col: string) -> Item[]`
  - `Store.add(col, data) -> Item`: Döndürdüğü kayıtta `id` (`crypto.randomUUID`), `olusturma` (ISO tarih) ve `ekleyen` (şimdilik `'ben'`) alanları bulunur.
  - `Store.update(col, id, patch) -> Item`
  - `Store.remove(col, id) -> void`
  - `Store.subscribe(col, cb: (items) => void) -> unsubscribe`
  - Anahtar biçimi: `ev.v1.<col>`.

- [ ] **Step 1:** `tests/bicim.test.js` dosyasını yaz. Test girdileri ve beklenen sonuçlar:
  - `paraYaz(1250.5)` → `'1.250,50 ₺'`
  - `paraYaz(-18000)` → `'−18.000,00 ₺'` (eksi işareti U+2212)
  - `paraOku('1.250,50')` → `1250.5`
  - `paraOku('62000')` → `62000`
  - `paraOku('abc')` → `null`
  - `tarihYaz('2027-01-05')` → `'05.01.2027'`
  - `gunFarki('2026-12-11', new Date('2026-12-08'))` → `3`
  - `gunFarki('2026-12-01', new Date('2026-12-08'))` → `-7`
- [ ] **Step 2:** `tests/store.test.js` dosyasını yaz. Testler sahte bir backend (bellekte tutulan bir Map) ile çalışır:
  - `add` ile eklenen kayıt `list` sonucunda görünür ve `id` alanı vardır.
  - `update` yalnız verilen alanları değiştirir.
  - `remove` kaydı listeden çıkarır.
  - `subscribe` geri çağrısı her değişiklikte güncel listeyle tetiklenir.
  - Backend'de `ev.v1.ecza` anahtarının değeri `'{bozuk'` ise `list('ecza')` boş liste `[]` döner ve hata fırlatmaz.
- [ ] **Step 3:** `npm test` çalıştır. Beklenen: FAIL, çünkü modüller henüz yok.
- [ ] **Step 4:** `bicim.js` ve `store.js` dosyalarını yaz. Biçimlendirmede `Intl.NumberFormat('tr-TR')` kullan. `subscribe` başka sekmelerden gelen değişiklikleri de `storage` olayıyla dinler.
- [ ] **Step 5:** `npm test` çalıştır. Beklenen: PASS.
- [ ] **Step 6:** Commit: `feat: biçim yardımcıları ve yerel veri katmanı`.

### Görev 3: Beş bölümün tanımları ve özetleri

**Files:**
- Create: `src/modules/ecza.js`, `yiyecek.js`, `fatura.js`, `gelir.js`, `alis.js`, `src/modules/index.js`, `src/data/ornek.js`, `tests/moduller.test.js`

**Interfaces:**
- Consumes: Görev 2'deki `paraYaz`, `gunFarki` ve `tarihYaz`.
- Produces: Her bölüm dosyası şu biçimde bir nesneyi varsayılan dışa aktarım olarak verir:
  ```js
  {
    id, ad, ik, nesne, yer,
    alanlar: [{ ad, etiket, tur: 'metin'|'sayi'|'para'|'tarih'|'secim'|'onay', zorunlu?, secenekler? }],
    satir(item) -> { baslik, deger, uyari: boolean },
    ozet(items, bugun?) -> { metin: string, uyari: boolean }
  }
  ```
  - `nesne` alanının değeri `'eczaDolabi'|'buzdolabi'|'sayac'|'masa'|'kapi'` olur.
  - `src/modules/index.js` dosyası `moduller` dizisini dışa aktarır. Dizinin sırası: ecza, yiyecek, fatura, gelir, alis.
  - `src/data/ornek.js` dosyası `ornekYukle(store)` fonksiyonunu verir. Bu fonksiyon yalnız `import.meta.env.DEV` açıkken çağrılır ve deneme sürümündeki örnek satırları yükler.

**Alanlar (spec §5):**

| Bölüm | Alanlar |
|---|---|
| ecza | `ad`, `miktar` (sayi), `birim` (secim: kutu/tablet/şişe/adet), `skt` (tarih), `not` |
| yiyecek | `ad`, `miktar`, `birim` (secim: adet/kg/g/lt/paket), `yer` (secim: buzdolabı/dondurucu/kiler), `skt` (tarih, isteğe bağlı) |
| fatura | `tur` (secim: elektrik/su/doğalgaz/internet/telefon/aidat/diğer), `tutar` (para, isteğe bağlı), `sonOdeme` (tarih), `odendi` (onay), `tekrar` (onay) |
| gelir | `tarih`, `tutar` (para), `yon` (secim: gelir/gider), `kategori` (secim: maaş/kira/market/fatura/sağlık/ulaşım/diğer), `not` |
| alis | `ad`, `miktar` (metin, isteğe bağlı), `alindi` (onay), `kaynak` (gizli alan: `elle`/`stok`) |

- [ ] **Step 1:** `tests/moduller.test.js` dosyasını yaz. Testlerde `bugun = new Date('2026-12-08')` kullanılır.
  - ecza:
    - Biri `skt: '2026-12-01'` (geçmiş), biri `'2026-12-30'` (30 gün içinde), biri `'2028-01-01'` olan üç ilaç → `ozet` sonucu `{ metin: '2 uyarı', uyari: true }`.
    - Boş liste → `{ metin: '—', uyari: false }`.
  - yiyecek: 34 kayıt → `ozet` sonucunun `metin` alanı `'34'`.
  - fatura:
    - Ödenmemiş bir fatura `sonOdeme: '2026-12-11'` → `metin: '3 gün'`, `uyari: true`.
    - Ödenmemiş bir fatura `'2026-12-05'` → `metin: 'gecikti'`, `uyari: true`.
    - Hepsi ödenmiş → `metin: '—'`.
  - gelir: Aralık ayında `+62000`, `-18000` ve `-9450`, Kasım ayında `-5000` olan kayıtlar → `metin: '+34.550 ₺'`. Kuruşsuz ve işaretli yazılır, Kasım kaydı sayılmaz.
  - alis: 7 açık ve 2 alınmış madde → `metin: '7'`, `uyari: false`.
  - Her bölüm için ortak test: Boş listeyle çağrılan `ozet` sonucunun metninde `NaN`, `undefined` ya da `Infinity` geçmez.
- [ ] **Step 2:** `npm test` çalıştır. Beklenen: FAIL.
- [ ] **Step 3:** Beş bölüm dosyasını, `index.js` ve `ornek.js` dosyalarını yaz.
  - Ecza ve yiyecek için uyarı eşiği 30 gün.
  - Fatura için uyarı eşiği 7 gün.
- [ ] **Step 4:** `npm test` çalıştır. Beklenen: PASS.
- [ ] **Step 5:** Commit: `feat: beş bölümün tanımları ve özetleri`.

### Görev 4: 3D ev sahnesi, etiketler ve kamera uçuşu

Deneme sürümünü modüllere ayırıp gerçek koda taşı. Ev geometrisi, renkler, nesne konumları ve kamera noktaları deneme dosyasından aynen alınır.

**Files:**
- Create: `src/scene/sahne.js`, `src/scene/ev.js`, `src/scene/etiketler.js`
- Modify: `src/main.js`

**Interfaces:**
- Consumes: Görev 3'teki `moduller` (her bölümün `nesne`, `ad`, `ik` ve `ozet` alanları).
- Produces:
  - `evKur(scene) -> { nesneler: Record<nesneAdi, Mesh>, noktalar: Record<nesneAdi, { p:[x,y,z], kamera:[x,y,z], hedef:[x,y,z], dx, dy }> }`. Nesne adları Görev 3'teki `nesne` değerleriyle aynıdır.
  - `sahneKur(kapsayici) -> { scene, kamera, kontrol, ucus(konum, hedef, sureMs) -> Promise<void>, genel() -> Promise<void>, mesgulMu() -> boolean, nesneTiklaninca(cb) }`
  - `etiketKur({ kamera, noktalar, moduller, tiklaninca(modulId) }) -> { guncelle(), goster(bool), metinleriYenile(ozetler) }`

- [ ] **Step 1:** `ev.js` dosyasını yaz. Deneme dosyasındaki `box` ve `M` yardımcıları, ev parçaları ve noktalar (`spots`) buraya taşınır. Odak hedefinin `y` değeri deneme sürümündeki gibi 1,1 düşürülür, böylece nesne açılan panelin üstünde kalır.
- [ ] **Step 2:** `sahne.js` dosyasını yaz:
  - Renderer, ışıklar, OrbitControls (`enablePan=false`, `maxPolarAngle=1.22`).
  - Açılış uçuşu ve `easeInOutCubic`.
  - `ucus` çalışırken `mesgulMu()` true döner ve yeni uçuş istekleri yok sayılır (Review Focus 5).
  - `document.hidden` iken çizim döngüsü durur.
  - Piksel oranı en çok 2. `ev.kalite==='dusuk'` iken gölgeler kapalı.
  - Yeniden boyutlanma ve telefon yön değişimi desteklenir.
- [ ] **Step 3:** `etiketler.js` dosyasını yaz. Nokta, kesik çizgi ve hap etiketler olur, etiketler ekran kenarına sıkıştırılır. Uyarısı olmayan bölümün rozeti sönük renkte çizilir.
- [ ] **Step 4:** `main.js` dosyasını yaz:
  - `createStore()` çağrılır, her bölümün `subscribe` olayında `metinleriYenile` çalışır.
  - Etikete ya da nesneye dokununca uçuş yapılır, sonra `paneliAc(modul)` çağrılır. Bu fonksiyon Görev 5'te yazılacak, şimdilik `console.log` yeter.
  - "Eve dön" düğmesi `genel()` fonksiyonunu çağırır.
- [ ] **Step 5:** Elle doğrulama:
  - `npm run dev` çalıştır ve tarayıcıyı 390×844 telefon boyutuna getir.
  - Beklenen 1: Ev görünür, beş etiket sırayla belirir, örnek verilerle "2 uyarı", "34", "3 gün" gibi metinler okunur.
  - Beklenen 2: Bir etikete dokununca uçuş başlar. Uçuş sırasında ikinci dokunuş hiçbir şey yapmaz.
  - Beklenen 3: Konsolda hata yok.
- [ ] **Step 6:** `npm test` (önceki testler hâlâ PASS) ve `npm run build` çalıştır.
- [ ] **Step 7:** Commit: `feat: 3D ev ana ekranı ve kamera uçuşu`.

### Görev 5: Alt panel, liste ve form

**Files:**
- Create: `src/ui/panel.js`, `src/ui/liste.js`, `src/ui/form.js`, `tests/form.test.js`
- Modify: `src/main.js`

**Interfaces:**
- Consumes: Görev 3'teki bölüm tanımları (`alanlar`, `satir`), Görev 2'deki `Store` ve `paraOku`, Görev 4'teki `genel()`.
- Produces:
  - `formCiz(modul, kayit?) -> HTMLFormElement`
  - `formOku(modul, formEl) -> { veri: object, hatalar: Record<alanAdi, string> }`
  - `listeCiz(modul, items, { duzenle(item), sil(item), alindiDegistir?(item) }) -> HTMLElement`
  - `panelKur(el) -> { ac(modul), kapat(), durum: 'kapali'|'yarim'|'tam' }`

- [ ] **Step 1:** `tests/form.test.js` dosyasını yaz. Testler jsdom'da çalışır.
  - Ecza formu `ad` alanı boş gönderilince `hatalar.ad` dolu olur.
  - Gelir formunda `tutar` alanına `'1.250,50'` yazılınca `veri.tutar === 1250.5` olur.
  - `tutar` alanına `'abc'` yazılınca `hatalar.tutar` dolu olur.
  - `tarih` türündeki alan ISO biçiminde (`'2027-01-05'`) okunur.
  - Var olan bir kayıtla çizilen form o kaydın değerleriyle dolu gelir.
- [ ] **Step 2:** `npm test` çalıştır. Beklenen: FAIL.
- [ ] **Step 3:** `form.js` ve `liste.js` dosyalarını yaz.
  - Tarih alanı `<input type="date">` olur, iPhone'da kendi seçicisi açılsın diye.
  - Para alanı `inputmode="decimal"` olur.
  - Boş liste "Henüz kayıt yok" yazar ve altında "+ Ekle" düğmesi bulunur.
  - Alınacaklar listesinde satıra dokununca `alindi` değişir.
- [ ] **Step 4:** `panel.js` dosyasını yaz. Panelin üç durumu var:
  - **Yarım:** Uçuştan sonra açılır, ilk 3 satırı gösterir.
  - **Tam:** Yukarı kaydırınca açılır. Arama kutusu, tüm liste ve "+ Ekle" görünür.
  - **Kapalı:** Aşağı kaydırınca panel bir kademe iner. Yarım durumdayken aşağı kaydırmak `genel()` çağırır.
  - Form panelin içinde açılır, kaydedince listeye döner.
- [ ] **Step 5:** `npm test` çalıştır. Beklenen: PASS.
- [ ] **Step 6:** Elle doğrulama (390×844):
  - Faturalar'a git, "+ Ekle" ile "Su, 11.12.2026" kaydı ekle.
  - Beklenen 1: Kayıt listede görünür. "Eve dön" deyince etiketteki gün sayısı güncellenir.
  - Sayfayı yenile. Beklenen 2: Kayıt hâlâ durur.
- [ ] **Step 7:** Commit: `feat: alt panel, liste ve formlar`.

### Görev 6: PWA (ana ekrana ekleme ve güncelleme uyarısı)

**Files:**
- Create: `public/ikon-192.png`, `public/ikon-512.png`, `public/apple-touch-icon.png` (180×180), `src/ui/guncelleme.js`
- Modify: `vite.config.js`, `index.html`, `src/main.js`

**Interfaces:**
- Produces: `guncellemeKur(el)`. Bu fonksiyon `virtual:pwa-register` içindeki `registerSW({ onNeedRefresh })` ile "Yeni sürüm var · Yenile" çubuğunu gösterir.

- [ ] **Step 1:** İkonları üret. İkon, lacivert zemin üstünde amber renkli, köşeli bir ev silüetidir. Bir betikle SVG çizilip PNG'ye çevrilir. Betik `scripts/` altında kalır.
- [ ] **Step 2:** `vite.config.js` içinde `VitePWA` ayarlarını yap:
  - `registerType: 'prompt'`
  - Manifest: `name: 'Evimiz'`, `short_name: 'Evimiz'`, `lang: 'tr'`, `display: 'standalone'`, `start_url: '/ev/'`, `scope: '/ev/'`, `theme_color: '#141c33'`, `background_color: '#0a0f1c'`
  - Workbox önbelleğine yazı tipi istekleri eklenir (`fonts.googleapis.com` ve `fonts.gstatic.com` için `CacheFirst`).
- [ ] **Step 3:** `index.html` içine şu etiketleri ekle: `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style=black-translucent`, `apple-touch-icon`.
- [ ] **Step 4:** `npm run build && npm run preview` çalıştır. Beklenen:
  - `dist/manifest.webmanifest` ve `dist/sw.js` oluşmuş.
  - Tarayıcı araçlarında service worker kayıtlı.
  - Ağ kapatılıp sayfa yenilenince uygulama yine açılıyor.
- [ ] **Step 5:** Commit: `feat: PWA ve güncelleme uyarısı`.

### Görev 7: GitHub'a gönderme ve yayın (Kaan ile birlikte)

Bu görevde Claude kendi başına hesap ya da depo açmaz. Giriş ve şifre adımlarını Kaan yapar.

- [ ] **Step 1:** Kaan'dan GitHub kullanıcı adını al.
- [ ] **Step 2:** Kaan github.com'da `ev` adında bir depo açar. Depo herkese açık (Public) olur ve içine README eklenmez.
- [ ] **Step 3:** `git remote add origin https://github.com/<kullanıcı>/ev.git` ve `git push -u origin main` çalıştır. İlk gönderimde Git Credential Manager tarayıcıda bir giriş penceresi açar, girişi Kaan yapar.
- [ ] **Step 4:** Kaan deposunda Settings → Pages → Source → "GitHub Actions" seçeneğini seçer.
- [ ] **Step 5:** Actions sekmesinde yayın işi yeşil yanar. Beklenen: `https://<kullanıcı>.github.io/ev/` açılır ve 3D ev görünür.
- [ ] **Step 6:** Kaan adresi iPhone 13'te Safari ile açar ve Paylaş → "Ana Ekrana Ekle" yapar. Beklenen:
  - Uygulama "Evimiz" ikonuyla tam ekran açılıyor.
  - Ev akıcı dönüyor.
  - Bir bölüme girip çıkılabiliyor.
- [ ] **Step 7:** `BENİOKU.md` dosyasına gerçek depo ve yayın adresini yaz. Commit ve push yap, ardından telefonda "Yeni sürüm var" uyarısının çıktığını doğrula.
