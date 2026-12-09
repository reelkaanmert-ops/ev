// Firebase bağlantısı. SDK yalnız ayar doluysa yüklenir (geliştirmede yerel store yeter).

/** Web yapılandırmasında zorunlu alanlar dolu mu? */
export function firebaseHazirMi(ayar) {
  return Boolean(ayar?.apiKey && ayar?.projectId && ayar?.appId);
}

/**
 * @returns {Promise<{ auth, db, fs, girisYap(eposta, sifre), cikisYap(), oturumuIzle(cb) }>}
 */
export async function firebaseBaslat(ayar) {
  const [{ initializeApp }, authMod, fs] = await Promise.all([
    import('firebase/app'),
    import('firebase/auth'),
    import('firebase/firestore'),
  ]);
  const app = initializeApp(ayar);
  const auth = authMod.initializeAuth(app, {
    // iOS ana ekran uygulamasında oturum kalıcı olsun.
    persistence: [authMod.indexedDBLocalPersistence, authMod.browserLocalPersistence],
  });
  let db;
  try {
    db = fs.initializeFirestore(app, {
      localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }),
    });
  } catch (err) {
    console.warn('Kalıcı önbellek açılamadı, bellek önbelleği kullanılıyor.', err);
    db = fs.initializeFirestore(app, {});
  }
  return {
    auth,
    db,
    fs,
    girisYap: (eposta, sifre) => authMod.signInWithEmailAndPassword(auth, eposta, sifre),
    cikisYap: () => authMod.signOut(auth),
    oturumuIzle: (cb) => authMod.onAuthStateChanged(auth, cb),
  };
}
