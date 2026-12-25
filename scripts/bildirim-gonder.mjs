// Yaklaşan faturalar için evdeki telefonlara bildirim gönderir.
// GitHub Actions çalıştırır (.github/workflows/bildirim.yml); ev kodu EV_KODU gizli değişkeninden gelir.
// DİKKAT: Depo herkese açık, günlükler de öyle. Ev kodu, fatura bilgisi, kişi adı ve hata ayrıntısı YAZDIRILMAZ.
import { pathToFileURL } from 'node:url';
import { hatirlatma } from '../src/lib/hatirlatma.js';
import { kodCoz } from '../src/lib/evKodu.js';

const ADRES = 'https://reelkaanmert-ops.github.io/ev/';
const OZEL = ['anahtar', 'durum']; // telefon olmayan belgeler

export function bugunIso(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** iOS 18.4+ bu biçimi servis çalışanı olmadan da gösterebilir (Declarative Web Push). */
export function yuk({ baslik, metin }) {
  return JSON.stringify({ web_push: 8030, notification: { title: baslik, body: metin, lang: 'tr', navigate: ADRES } });
}

/**
 * @param {{ oku(col), guncelle(id, veri), sil(id), yaz(id, veri) }} veri
 * @param {(abonelik, metin, anahtar) => Promise<unknown>} gonder
 * @returns {Promise<{ gonderilen: number, atlanan: number, silinen: number, hatali: string[] }>}
 */
export async function calistir({ veri, gonder, simdi = new Date(), deneme = false }) {
  const sonuc = { gonderilen: 0, atlanan: 0, silinen: 0, hatali: [] };
  const kayitlar = await veri.oku('bildirim');
  const anahtar = kayitlar.find((k) => k.id === 'anahtar');
  const telefonlar = kayitlar.filter((k) => !OZEL.includes(k.id) && k.endpoint);
  const mesaj = deneme
    ? { baslik: 'Evimiz', metin: 'Deneme bildirimi. Buraya geldiyse her şey çalışıyor.' }
    : hatirlatma(await veri.oku('fatura'), simdi);
  const bugun = bugunIso(simdi);

  if (mesaj && anahtar) {
    for (const t of telefonlar) {
      // İş günde iki kez çalışır (biri düşerse diğeri yetişsin); aynı gün ikinci kez gönderme.
      if (!deneme && t.sonGonderim === bugun) { sonuc.atlanan++; continue; }
      try {
        await gonder({ endpoint: t.endpoint, keys: t.keys }, yuk(mesaj), anahtar);
      } catch (err) {
        if (err?.statusCode === 404 || err?.statusCode === 410) { // telefon aboneliği bırakmış
          await veri.sil(t.id);
          sonuc.silinen++;
        } else sonuc.hatali.push(String(err?.statusCode ?? 'bağlantı'));
        continue;
      }
      sonuc.gonderilen++;
      if (!deneme) await veri.guncelle(t.id, { sonGonderim: bugun });
    }
  }
  await veri.yaz('durum', { sonCalisma: simdi.toISOString() });
  return sonuc;
}

async function ana() {
  if (!process.env.EV_KODU) {
    console.log('::notice::EV_KODU gizli değişkeni henüz eklenmemiş; bildirim gönderilmedi.');
    return;
  }
  const ev = kodCoz(process.env.EV_KODU);
  if (!ev) throw Object.assign(new Error(), { code: 'EV_KODU hatalı yazılmış' });
  console.log(`::add-mask::${ev}`); // tireli yazıldıysa tiresiz hali de gizlensin

  const [{ initializeApp, deleteApp }, auth, fs, webpush, { firebaseConfig }] = await Promise.all([
    import('firebase/app'), import('firebase/auth'), import('firebase/firestore/lite'),
    import('web-push'), import('../src/data/firebaseAyar.js'),
  ]);
  fs.setLogLevel('silent'); // SDK hata günlüğü belge adresini, yani ev kodunu yazar
  const app = initializeApp(firebaseConfig);
  const { user } = await auth.signInAnonymously(auth.getAuth(app));
  try {
    const db = fs.getFirestore(app);
    const belge = (id) => fs.doc(db, 'evler', ev, 'bildirim', id);
    const sonuc = await calistir({
      deneme: process.env.DENEME === 'true',
      veri: {
        oku: async (col) => (await fs.getDocs(fs.collection(db, 'evler', ev, col))).docs.map((d) => ({ ...d.data(), id: d.id })),
        guncelle: (id, v) => fs.updateDoc(belge(id), v),
        sil: (id) => fs.deleteDoc(belge(id)),
        yaz: (id, v) => fs.setDoc(belge(id), v),
      },
      gonder: (abonelik, metin, anahtar) => webpush.sendNotification(abonelik, metin, {
        TTL: 12 * 60 * 60,
        urgency: 'high',
        timeout: 20000,
        vapidDetails: { subject: ADRES, publicKey: anahtar.acik, privateKey: anahtar.ozel },
      }),
    });
    console.log(`Gönderilen: ${sonuc.gonderilen}, bugün zaten gitmiş: ${sonuc.atlanan}, kaldırılan telefon: ${sonuc.silinen}`);
    if (sonuc.hatali.length) throw Object.assign(new Error(), { code: `gönderilemedi (${sonuc.hatali.join(', ')})` });
  } finally {
    await auth.deleteUser(user).catch(() => {}); // her çalışmada yeni anonim hesap birikmesin
    await deleteApp(app);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  ana().catch((err) => {
    console.log(`::error::Bildirim işi başarısız: ${err?.code ?? err?.name ?? 'bilinmeyen hata'}`);
    process.exitCode = 1;
  });
}
