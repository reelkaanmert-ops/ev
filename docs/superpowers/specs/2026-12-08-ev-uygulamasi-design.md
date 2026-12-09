# Ev Uygulaması — Tasarım Belgesi

*08.12.2026 · Kaan ve eşi için*

## 1. Ne ve neden

Kaan ve eşi evin günlük takibini tek bir yerde, ikisi birlikte yapmak istiyor. Takip edilecek beş alan var:

1. **Ecza dolabı:** Evdeki ilaçların stoğu.
2. **Yiyecek stoğu:** Mutfak, kiler ve buzdolabında neler olduğu.
3. **Faturalar:** Elektrik, su, doğalgaz, internet gibi ödemeler.
4. **Gelir-gider:** Evin para takibi.
5. **Alınacaklar / talep listesi:** Biri ekler, diğeri markette görür.

İkisi de iPhone kullanıyor. Uygulama telefonda açılacak ve internetten her yerden erişilebilecek. App Store'a yüklenen bir iPhone uygulaması yapmak için Mac, Xcode ve yıllık geliştirici ücreti gerekiyor. Bu yüzden uygulama **web uygulaması** olarak yapılıyor. Safari'de açılıp "Ana Ekrana Ekle" ile uygulama gibi kullanılacak ve GitHub üzerinden yayınlanacak.

Kaan tasarımda yeni ve farklı bir şey denemek istiyor. Hazır panel görünümleri, hologram cam, HUD, cyberpunk ve uzay çağı tarzları gösterildi ve **reddedildi**. İstenen şey, **3D bir ev maketi**: evin parçalarından oklarla bölüm isimleri çıkıyor, birine dokununca animasyonlu bir geçişle o bölüme gidiliyor. Bu yön bir deneme sürümüyle doğrulandı ve onaylandı (bkz. §6).

## 2. Hedefler, hedef olmayanlar, istenmeyenler

**Hedefler**
- İki kişi aynı verileri görür. Birinin yaptığı değişiklik diğerinin telefonunda kısa sürede görünür.
- Uygulama iPhone'da ana ekran ikonuyla açılır, tam ekran çalışır ve markette internet yokken de listeleri gösterir.
- Ana ekran 3D ev maketidir. Gezinme, evin içindeki yerler üzerinden yapılır.
- Verileri yalnız bu iki kişi görebilir.
- Hiçbir şeye ücret ödenmez: GitHub ve Firebase'in ücretsiz planları kullanılır.

**Hedef olmayanlar (şimdilik)**
- App Store ya da yerel iPhone uygulaması.
- Bankaya veya e-Devlet'e bağlanıp faturaları ve hareketleri otomatik çekmek.
- Barkod okutma, fiş fotoğrafından okuma.
- İkiden fazla kullanıcı ya da birden fazla ev.
- Android'e özel düzenleme. Web olduğu için çalışır, ama ayrıca test edilmez.

**İstenmeyenler (teknik olarak çalışsa bile başarısızlık sayılır)**
- Sıradan bir yönetim paneli görünümü. 3D ev, uygulamanın yüzüdür, süs olarak değil.
- Telefonda takılan, kasan ya da pili hızla tüketen bir 3D sahne.
- Linki bulan birinin verileri görebilmesi.
- Veri girişinin zahmetli olması. Bir ürün eklemek birkaç dokunuşu geçmemeli.

## 3. Kısıtlar

- **Platform:** iPhone Safari ve ana ekrana eklenmiş web uygulaması (PWA). Hedef iOS 16.4 ve üstü.
- **Yayın:** GitHub Pages. Ücretsiz planda kod deposu herkese açık olur. Bu yüzden koda hiçbir sır ya da kişisel veri girmez. Veriler yalnız Firebase'de durur. Firebase'in web yapılandırma bilgilerinin kodda bulunması normaldir, asıl koruma güvenlik kurallarıyla sağlanır.
- **Veri:** Firebase. Veriler Firestore'da tutulur, giriş Firebase Authentication ile yapılır. Çevrimdışı önbellek açık olur.
- **Erişim:** Firestore güvenlik kuralları yalnız iki belirli kullanıcıya okuma ve yazma izni verir. Uygulamada kayıt ol ekranı yoktur, iki hesap Firebase konsolundan elle açılır.
- **Dil:** Arayüz Türkçe. Para birimi ₺, tarih biçimi GG.AA.YYYY.
- **GitHub hesabı:** Kaan 09.12.2026'da açtı. Kullanıcı adı ilk kurulum adımında alınacak.
- **Sürekli geliştirme, birden çok bilgisayar:** Kaan uygulamayı hem iş bilgisayarından hem evdeki bilgisayardan değiştirmeye devam edecek. Bunun için şunlar gerekiyor:
  - Kodun asıl yeri GitHub deposudur. Her bilgisayarda depo indirilir (clone), değişiklik yapılır ve geri gönderilir (push).
  - Gönderilen değişiklik GitHub Actions ile otomatik yayınlanır, ayrıca bir adım gerekmez.
  - Projede iş bilgisayarına özel yol, araç ya da ayar olmaz. Gereken tek şey Git ve Node.js'tir.
  - Depoda Türkçe bir `BENİOKU.md` bulunur: yeni bilgisayarda kurulum, yerelde çalıştırma ve yayınlama adımları.
  - Yeni sürüm yayınlandığında telefonlardaki uygulama bir sonraki açılışta güncellenir. Ekranda "Yeni sürüm var, yenile" uyarısı çıkar.
  - Kod değişiklikleri Firebase'deki verilere dokunmaz.
  - Deneme klasörü (`.superpowers/`) depoya girmez.
- **Telefon:** Kaan iPhone 13 kullanıyor (A15 işlemci). 3D sahne bu telefonda akıcı çalışmalı. Yumuşak gölge ve kenar yumuşatma bu cihazda kullanılabilir. Eşinin telefonu bilinmiyor; Claude'un varsayımı daha eski olmadığı yönünde. Daha eskiyse gölgeleri kapatma ayarı kalmalı.

## 4. Değerlendirilen yaklaşımlar (veri nerede duracak)

| Yaklaşım | Artısı | Eksisi |
|---|---|---|
| **Firebase (seçildi)** | Anlık eşitleme, hazır giriş sistemi, iPhone'da çevrimdışı önbellek, ücretsiz planda uyku modu yok | Google'da bir proje açmak gerekiyor |
| Supabase | Tablolu veritabanı, raporlama için daha güçlü | Ücretsiz planda bir hafta kullanılmazsa uyku moduna geçiyor |
| Veriyi GitHub deposunda tutmak | Ek hesap gerekmez | Aynı anda kayıtta biri diğerini ezebilir, telefonda anahtar saklamak gerekir, kişisel veri depoda durur |

Kaan Firebase'i seçti. Gerekçe: ev uygulamasında en önemli şey ikisinin aynı listeyi gecikmesiz görmesi. Markette internet olmadan da açılması da önemli.

## 5. Bölümler ve evdeki yerleri

Bu eşleştirme Claude'un önerisidir. Kaan deneme sürümünde gördü, itiraz etmedi.

| Bölüm | Evdeki yeri (3D nesne) | Tutulan bilgi |
|---|---|---|
| 💊 Ecza dolabı | Banyodaki aynalı dolap | İlaç adı, miktar (kutu / tablet), son kullanma tarihi, not |
| 🥫 Yiyecek stoğu | Mutfaktaki buzdolabı ve kiler | Ürün, miktar ve birim, yer (buzdolabı / dondurucu / kiler), isteğe bağlı son kullanma tarihi |
| 🧾 Faturalar | Girişteki sayaç panosu | Tür, tutar, son ödeme tarihi, ödendi mi, her ay tekrar eder mi |
| 📈 Gelir-gider | Salondaki çalışma masası | Tarih, tutar, gelir mi gider mi, kategori, kim girdi, not |
| 🛒 Alınacaklar | Giriş kapısı | Madde, miktar, kim ekledi, alındı mı, nereden geldiği (elle ya da stoktan) |

Bölümler arası bağlar (Claude'un önerisi, Kaan itiraz etmedi):
- Stoktaki bir ürün ya da ilaç için "azaldı" denince tek dokunuşla Alınacaklar'a eklenir.
- Alınacaklar'da "alındı" işaretlenen ve stoktan gelmiş olan madde, stoğa geri eklenmeyi önerir.
- Son kullanma tarihi yaklaşan ilaçlar ve son ödeme günü yaklaşan faturalar ana ekranda uyarı rozeti olarak görünür. Bu rozet etiketteki sayıdır.

## 6. Görünüş ve etkileşim (deneme sürümüyle onaylandı)

Deneme sürümü: `.superpowers/brainstorm/1741-1796729589/content/ev-3d-deneme.html`. Atılacak bir denemedir, kodu doğrudan kullanılmaz ama görünüş ve davranış için başvuru kaynağıdır.

- **Ana ekran:** Çatısı açık, alçak poligonlu, köşeli bir ev maketi. Duvarlar kırık beyaz, zeminler ahşap ve karo tonlarında, maket lacivert bir kaidenin üstünde duruyor, köşelerde ağaçlar var. Arka plan alacakaranlık lacivertinden koyuya geçen bir gradyan.
- **Etiketler:** Nesnelerin üstünde nabız gibi atan amber noktalar var. Bu noktalardan kesik çizgilerle yarı saydam, buzlu "hap" etiketler çıkıyor. Etikette ikon, bölüm adı ve amber renkli bir sayı rozeti bulunuyor.
- **Açılış:** Kamera uzaktan süzülerek eve yaklaşıyor, etiketler sırayla beliriyor. Ev kendiliğinden yavaşça dönüyor. Sürükleyince dönüyor, iki parmakla yakınlaşıyor. Kaydırma kapalı.
- **Bölüme geçiş:** Etikete ya da nesnenin kendisine dokunulunca kamera yaklaşık 1,5 saniyede o nesneye süzülüyor. Etiketler kayboluyor ve alttan buzlu bir panel kayarak açılıyor. Panelde bölümün içeriği var. "← Eve dön" ile kamera geri çekiliyor.
- **Yazı tipi:** Bricolage Grotesque. Vurgu rengi amber (#ffbe78). Paneller koyu, buzlu ve yarı saydam.
- **Panelin büyümesi (Claude'un önerisi):** Deneme sürümünde panel üç satır gösteriyordu. Gerçek uygulamada panel yukarı kaydırılınca tam ekrana büyüyor ve listenin tamamı, arama ve "+ Ekle" düğmesi görünüyor. Aşağı kaydırılınca odaya, bir kez daha kaydırılınca eve dönülüyor.

## 7. Aşamalar

Kaan "verileri hemen girmeyeceğiz, sayfa yapısını kurman yeterli" dedi. Bu yüzden iş aşamalara bölündü. Aşamaların sınırları Claude'un önerisidir.

**Aşama 1 — İskelet (şimdi yapılacak)**
- Proje kurulumu, GitHub deposu, GitHub Pages'e otomatik yayın.
- PWA: ikon, tam ekran açılma, ana ekrana ekleme.
- 3D ev ana ekranı ve deneme sürümündeki etkileşimlerin tamamı, gerçek kod olarak.
- Beş bölümün sayfa yapısı: liste görünümü, boş durum ekranı, ekleme ve düzenleme formlarının görünüşü, filtreler.
- Veri katmanı arayüzü tanımlanır. Bu aşamada veriler yalnız tarayıcının kendi hafızasında tutulur, böylece formlar denenebilir. Aşama 2'de aynı arayüzün arkasına Firebase takılır.

**Aşama 2 — Ortak veri**
- Firebase projesi, iki kullanıcı hesabı, giriş ekranı, güvenlik kuralları.
- Firestore'a bağlanma, anlık eşitleme, çevrimdışı önbellek.

**Aşama 3 — Bağlar ve uyarılar**
- Stok → Alınacaklar bağları, ana ekran rozetleri, tekrarlayan faturalar, aylık gelir-gider özeti.
- İsteğe bağlı: telefon bildirimi. iOS'ta bu yalnız ana ekrana eklenmiş PWA'da ve iOS 16.4 ve üstünde çalışır.

## 8. Claude'un kararları (okuyucu kontrolünden sonra)

- **Etiketlerdeki sayı:** Deneme sürümündeki gibi her bölümün kendi göstergesi olur. Ecza dolabında uyarı sayısı, yiyecekte ürün sayısı, faturalarda en yakın son ödemeye kalan gün, gelir-giderde bu ayın neti, alınacaklarda açık madde sayısı gösterilir. Rozet yalnız uyarı varsa amber yanar, yoksa sönük kalır. Veriler zaten giriş yapılmış telefonda göründüğü için para tutarının ana ekranda görünmesi sorun sayılmadı.
- **Fatura ödendi → gider:** "Ödendi" işaretlenen fatura, Gelir-gider'e "Faturalar" kategorisinde otomatik bir gider kaydı açar. İki kayıt birbirine bağlıdır, ödeme geri alınınca gider kaydı da silinir ve böylece çift sayım olmaz. Her ay tekrar eden faturanın yeni ay kopyası tutarı boş olarak açılır, çünkü tutar her ay değişir. Yeni kopya son ödeme gününü korur.
- **Giriş yöntemi:** E-posta ve şifre, uzun süreli oturumla. Google ile giriş, iPhone'da ana ekrana eklenmiş web uygulamalarında güvenilir çalışmıyor.
- **Ücret:** Firebase'e kredi kartı tanımlanmayacak, ücretsiz Spark planında kalınacak. Aşama 3'te telefon bildirimi istenirse bildirimler Firebase sunucu fonksiyonlarıyla değil, zamanlanmış bir GitHub Actions işiyle gönderilecek. Anahtar GitHub'ın gizli değişkenlerinde saklanacak.
- **Depo adı:** `ev`. Adres `<kullanıcı>.github.io/ev` olur. Ana ekrana eklendikten sonra adres değişirse ikon bozulacağı için bu ad baştan sabit tutulur.
- **Test:** Claude masaüstü tarayıcısında telefon boyutunda test eder. Her aşama sonunda Kaan, yayındaki adresi kendi iPhone'unda açıp denemelidir.

## 9. Kurucuya bırakılanlar

- Derleme aracı, klasör yapısı, kütüphane sürümleri. 3D için Three.js kullanılır. Deneme sürümü bununla yapıldı ve iPhone Safari'de çalışır.
- 3D evin ayrıntıları: eşya biçimleri, oda ölçüleri, kamera açıları. Deneme sürümündeki hayali ev ölçü alınır. Kendi evlerine benzetmek ileride ayrıca konuşulacak.
- Telefonda akıcılık için gereken ayarlar: gölge kalitesi, piksel oranı, ekran görünmezken çizimi durdurma.
- Formların alan sırası ve doğrulama ayrıntıları, §5'teki bilgilerle sınırlı kalmak şartıyla.
