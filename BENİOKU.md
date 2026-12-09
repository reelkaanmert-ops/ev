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

- **Şu an (Aşama 1):** Veriler her cihazın kendi tarayıcısında saklanıyor. Telefonlar arasında paylaşılmıyor.
- **Aşama 2'den sonra:** Veriler Firebase'de tutulacak. Kod değişiklikleri verilere dokunmaz.

## Klasörler

| Yer | İçinde ne var |
|---|---|
| `src/scene/` | 3D ev, etiketler ve kamera uçuşu |
| `src/modules/` | Beş bölümün alanları, liste satırları ve etiket özetleri |
| `src/ui/` | Alt panel, liste, form, güncelleme uyarısı |
| `src/data/` | Verilerin saklandığı yer (`store.js`) ve örnek veriler |
| `src/lib/` | Para ve tarih biçimleri |
| `docs/superpowers/` | Tasarım belgesi ve planlar |

**Yeni bir alan eklemek** (örneğin ilaca "kimin için" bilgisi): İlgili bölümün `src/modules/<bölüm>.js` dosyasındaki `alanlar` listesine bir satır eklemen yeterli. Form ve liste kendiliğinden güncellenir.
