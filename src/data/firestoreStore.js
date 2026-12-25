// Aşama 2 veri katmanı: Firestore. Arayüzü createStore ile aynı (subscribe/add/update/remove).
// Yazmalar yerel önbelleğe hemen uygulanır; sunucu onayı beklenmez (çevrimdışında form takılmasın).
// Sunucu sonradan reddederse (izin vb.) hataBildir ile kullanıcıya söylenir.
const HATA = { 'permission-denied': 'izin yok.', 'not-found': 'kayıt silinmiş.' };

function temizle(veri) {
  const sonuc = {};
  for (const [k, v] of Object.entries(veri)) {
    if (k === 'id') continue;
    sonuc[k] = v === undefined ? null : v;
  }
  return sonuc;
}

/** Kayıtlar evler/<ev kodu>/<bölüm>/<kayıtId> altında durur. */
export function createFirestoreStore({ db, ev, ad, hataBildir, fs }) {
  if (!ev) throw new Error('Ev kodu gerekli.');
  const kolon = (col) => fs.collection(db, 'evler', ev, col);
  // Yeni kimlik için doc() tek argümanla çağrılmalı; açık undefined hata verir.
  const belge = (col, id) => (id === undefined ? fs.doc(kolon(col)) : fs.doc(kolon(col), id));

  function izle(is) {
    const bildir = (err) => {
      console.error(err);
      hataBildir('Kaydedilemedi: ' + (HATA[err?.code] ?? 'bağlantı sorunu.'));
    };
    try {
      Promise.resolve(is()).catch(bildir); // çağrı hemen yapılır, sonucu beklenmez
    } catch (err) {
      bildir(err);
    }
  }

  const yeniKayit = (data) => ({ ...temizle(data), olusturma: new Date().toISOString(), ekleyen: ad });

  return {
    subscribe(col, cb, hataCb) {
      return fs.onSnapshot(
        kolon(col),
        (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
        (err) => {
          console.error(err);
          if (hataCb) hataCb(err);
          else hataBildir(err?.code === 'permission-denied' ? 'Veriler okunamadı: izin yok.' : 'Veriler okunamadı.');
        },
      );
    },
    add(col, data) {
      const ref = belge(col);
      const kayit = yeniKayit(data);
      izle(() => fs.setDoc(ref, kayit));
      return { id: ref.id, ...kayit };
    },
    update(col, id, patch) {
      izle(() => fs.updateDoc(belge(col, id), temizle(patch)));
    },
    remove(col, id) {
      izle(() => fs.deleteDoc(belge(col, id)));
    },
    yeniKimlik: (col) => belge(col).id,
    /** Birden çok yazma, hepsi ya da hiçbiri: { tur: 'ekle'|'guncelle'|'sil', col, id, veri }. */
    toplu(islemler) {
      izle(() => {
        const paket = fs.writeBatch(db);
        for (const { tur, col, id, veri } of islemler) {
          if (tur === 'ekle') paket.set(belge(col, id), yeniKayit(veri));
          else if (tur === 'guncelle') paket.update(belge(col, id), temizle(veri));
          else paket.delete(belge(col, id));
        }
        return paket.commit();
      });
    },
  };
}
