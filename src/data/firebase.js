// Firebase bağlantısı. SDK yalnız kullanılacaksa yüklenir.
// Giriş anonimdir: cihaz kendi kendine bağlanır, eve erişimi ev kodu sağlar.

/** Web yapılandırmasında zorunlu alanlar dolu mu? */
export function firebaseHazirMi(ayar) {
  return Boolean(ayar?.apiKey && ayar?.projectId && ayar?.appId);
}

/**
 * Geliştirmede (npm run dev) denemeler gerçek ortak veriye karışmasın: yerel depolama kullanılır.
 * Gerçek Firebase'i geliştirmede denemek için: npm run dev:firebase
 */
export function firebaseKullanilsinMi(ayar, { dev, zorla } = {}) {
  return firebaseHazirMi(ayar) && (!dev || zorla === '1');
}

/** @returns {Promise<{ db, fs, anonimBaglan(): Promise<unknown> }>} */
export async function firebaseBaslat(ayar) {
  const [{ initializeApp }, authMod, fs] = await Promise.all([
    import('firebase/app'),
    import('firebase/auth'),
    import('firebase/firestore'),
  ]);
  const app = initializeApp(ayar);
  const auth = authMod.initializeAuth(app, {
    // iOS ana ekran uygulamasında oturum kalıcı olsun (çevrimdışı açılışta da).
    persistence: [authMod.indexedDBLocalPersistence, authMod.browserLocalPersistence],
  });
  // IndexedDB yoksa SDK kendisi bellek önbelleğine düşer.
  const db = fs.initializeFirestore(app, {
    localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }),
    ignoreUndefinedProperties: true,
  });
  return {
    db,
    fs,
    /** Kayıtlı oturum varsa onu kullanır (internetsiz de), yoksa anonim oturum açar. */
    async anonimBaglan() {
      await auth.authStateReady();
      if (!auth.currentUser) await authMod.signInAnonymously(auth);
      return auth.currentUser;
    },
  };
}
