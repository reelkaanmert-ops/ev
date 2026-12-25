// Arayüz tek bir store görür; oturum açılıp kapandıkça arkadaki asıl store değişir.
// Bağlı store değişince bütün aboneler yenisine taşınır. Store yokken aboneler boş liste alır.
export function degisebilirStore() {
  let ic = null;
  const aboneler = new Set(); // { col, cb, birak }

  function bagliAbone(a) {
    a.birak = ic ? ic.subscribe(a.col, a.cb) : null;
    if (!ic) a.cb([]);
  }

  function gerekli() {
    if (!ic) throw new Error('Oturum açık değil.');
    return ic;
  }

  return {
    bagla(yeni) {
      for (const a of aboneler) a.birak?.();
      ic = yeni;
      for (const a of aboneler) bagliAbone(a);
    },
    subscribe(col, cb) {
      const a = { col, cb, birak: null };
      aboneler.add(a);
      bagliAbone(a);
      return () => {
        a.birak?.();
        aboneler.delete(a);
      };
    },
    add: (col, data) => gerekli().add(col, data),
    update: (col, id, patch) => gerekli().update(col, id, patch),
    remove: (col, id) => gerekli().remove(col, id),
    yeniKimlik: (col) => gerekli().yeniKimlik(col),
    toplu: (islemler) => gerekli().toplu(islemler),
  };
}
