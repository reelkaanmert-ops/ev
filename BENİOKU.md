# Evimiz

Evin ecza dolabı, yiyecek stoğu, faturaları, gelir-gideri ve alınacaklar listesi için ortak bir uygulama.
iPhone'da Safari ile açılıp **Paylaş → Ana Ekrana Ekle** ile uygulama gibi kullanılır.

- Yayın adresi: https://reelkaanmert-ops.github.io/ev/
- Depo: https://github.com/reelkaanmert-ops/ev

## Yeni bir bilgisayarda çalışmaya başlamak

1. Şunları kur:
   - **Git**: https://git-scm.com
   - **Node.js 24**: https://nodejs.org
2. Projeyi indir ve gerekenleri kur:
   ```
   git clone https://github.com/reelkaanmert-ops/ev.git
   cd ev
   npm ci
   ```
3. Bilgisayarda çalıştır:
   ```
   npm run dev
   ```
   Açılan adresi (`http://localhost:5173/ev/`) tarayıcıda aç. Bu modda örnek veriler yüklenir.
4. Testleri çalıştır:
   ```
   npm test
   ```

## Değişikliği yayınlamak

```
git add -A
git commit -m "ne değişti"
git push
```

GitHub, gönderilen kodu test edip yaklaşık 1 dakikada yayınlar. Depodaki **Actions** sekmesinde yeşil tik görünür.
Telefonda uygulama bir sonraki açılışta **"Yeni sürüm var · Yenile"** uyarısı gösterir.

> Başka bir bilgisayarda çalışmaya başlamadan önce her zaman `git pull` yap. Böylece diğer bilgisayardaki son değişiklikler de gelir.

## Veriler nerede?

- Veriler Firebase'de (proje `evfire-ca51a`, Firestore) `evler/<ev kodu>/` altında tutulur. Kod değişiklikleri verilere dokunmaz.
- **Ev kodu** iki telefonu aynı eve bağlar. Telefonda ilk açılışta bir kez sorulur. Kod depoya yazılmaz; kaybedilmesin diye ikinizin Notlar'ında dursun. Bağlı bir telefonda sağ üstteki baş harf düğmesi → **Göster** ya da **Kopyala** ile koda ulaşılır. Sızarsa: aynı pencereden telefonu evden çıkar, yeni kodla yeniden bağlan (eski evdeki kayıtlar yeni koda taşınmaz).
- **Güvenlik kuralları** `firestore.rules` dosyasında. Değişirse içeriği Firebase konsolu → Firestore Database → Rules sekmesine yapıştırıp **Publish** de.
- `npm run dev` yerel depolama ve örnek verilerle çalışır, gerçek verilere dokunmaz. Gerçek Firebase'le denemek için `npm run dev:firebase` (dikkat: gerçek ortak veri).

## Klasörler

| Yer | İçinde ne var |
|---|---|
| `src/scene/` | 3D ev, etiketler ve kamera uçuşu |
| `src/modules/` | Beş bölümün alanları, liste satırları ve etiket özetleri |
| `src/ui/` | Alt panel, liste, form, güncelleme uyarısı |
| `src/data/` | Veri katmanı: yerel (`store.js`), Firebase (`firestoreStore.js`, `firebase.js`, `firebaseAyar.js`) ve örnek veriler |
| `src/lib/` | Para ve tarih biçimleri |
| `docs/superpowers/` | Tasarım belgesi ve planlar |

**Stok ↔ Alınacaklar bağı** `src/modules/stok.js` dosyasında: stok satırındaki 🛒 ürünü listeye yazar, alınan maddenin altındaki şerit stoğa geri ekler.

**Yeni bir alan eklemek** (örneğin ilaca "kimin için" bilgisi): İlgili bölümün `src/modules/<bölüm>.js` dosyasındaki `alanlar` listesine bir satır eklemen yeterli. Form ve liste kendiliğinden güncellenir.
