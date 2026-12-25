// Fatura kaydedilince yanında olması gerekenler: ödenince gider kaydı ve gelecek ayın faturası.
// Kimlikler faturadan türetilir; iki telefon aynı faturayı işlese de çift kayıt oluşmaz.

export const ADLAR = {
  elektrik: 'Elektrik', su: 'Su', doğalgaz: 'Doğalgaz', internet: 'İnternet',
  telefon: 'Telefon', aidat: 'Aidat', diğer: 'Diğer',
};

export const faturaAdi = (tur) => ADLAR[tur] ?? tur;

const iki = (n) => String(n).padStart(2, '0');
const isoGun = (d) => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
const giderKimligi = (id) => `fatura-${id}`;

const ayinSonu = (yil, ay) => new Date(yil, ay, 0).getDate(); // ay: 1..12

/** Ayın 31'indeki fatura şubatta 28'e iner; asilGun sonraki ayda 31'e dönmesini sağlar. */
function asilGunBul(iso, asilGun) {
  const [y, a, g] = iso.split('-').map(Number);
  return asilGun > g && g === ayinSonu(y, a) ? asilGun : g;
}

/** ISO tarihin gelecek ayki karşılığı. */
export function birAySonra(iso, asilGun) {
  const [y, a] = iso.split('-').map(Number);
  const [yy, aa] = a === 12 ? [y + 1, 1] : [y, a + 1];
  return `${yy}-${iki(aa)}-${iki(Math.min(asilGunBul(iso, asilGun), ayinSonu(yy, aa)))}`;
}

function sonrakiFatura(f) {
  const sonOdeme = birAySonra(f.sonOdeme, f.asilGun);
  const kok = f.kok ?? f.id;
  return {
    id: `${kok}-${sonOdeme.slice(0, 7)}`,
    veri: { tur: f.tur, tutar: null, sonOdeme, odendi: false, tekrar: true, kok, asilGun: asilGunBul(f.sonOdeme, f.asilGun) },
  };
}

/** Gelecek ayınki zaten var mı? Elle girilmiş aynı tür fatura da sayılır ("diğer" hariç: farklı şeyler olabilir). */
function zatenVar(yeni, faturalar) {
  const ay = yeni.veri.sonOdeme.slice(0, 7);
  return faturalar.some((f) => f.id === yeni.id
    || (!f.kok && f.tur === yeni.veri.tur && f.tur !== 'diğer' && (f.sonOdeme ?? '').startsWith(ay)));
}

/**
 * @param {{ id: string, onceki: object|null, degisen: object, faturalar: object[], gelirler: object[], bugun?: Date }} g
 * @returns {{ islemler: object[], mesaj: string }}
 */
export function faturaKaydet({ id, onceki, degisen, faturalar, gelirler, bugun = new Date() }) {
  const yeni = { ...onceki, ...degisen, id };
  const veri = { ...degisen };
  const yanlar = [];
  const mesajlar = [];
  const giderId = giderKimligi(id);
  const giderVar = gelirler.some((g) => g.id === giderId);
  const odendi = !!yeni.odendi && !onceki?.odendi;
  const geriAlindi = !yeni.odendi && !!onceki?.odendi;

  if (odendi) veri.odemeTarihi = yeni.odemeTarihi = isoGun(bugun);
  if (geriAlindi) veri.odemeTarihi = yeni.odemeTarihi = null;

  // Gider. odemeTarihi olmayan ödenmiş faturalar bu özellikten eskidir: gideri elle girilmiş olabilir, dokunma.
  if (yeni.odendi && yeni.odemeTarihi && (odendi || 'tutar' in degisen || 'tur' in degisen)) {
    const not = `${faturaAdi(yeni.tur)} faturası`;
    if (!yeni.tutar) {
      if (giderVar) yanlar.push({ tur: 'sil', col: 'gelir', id: giderId });
      mesajlar.push('Tutar yazılmadığı için gidere eklenmedi.');
    } else if (giderVar) {
      yanlar.push({ tur: 'guncelle', col: 'gelir', id: giderId, veri: { tutar: yeni.tutar, not } });
    } else {
      yanlar.push({
        tur: 'ekle', col: 'gelir', id: giderId,
        veri: { tarih: yeni.odemeTarihi, tutar: yeni.tutar, yon: 'gider', kategori: 'fatura', not, faturaId: id },
      });
      mesajlar.push('Gidere eklendi.');
    }
  }
  if (geriAlindi && giderVar) yanlar.push({ tur: 'sil', col: 'gelir', id: giderId });

  // Gelecek ay
  const tekrarBasladi = yeni.odendi && yeni.tekrar && !(onceki?.odendi && onceki?.tekrar);
  if (tekrarBasladi && yeni.sonOdeme) {
    const sonraki = sonrakiFatura(yeni);
    if (!zatenVar(sonraki, faturalar)) {
      yanlar.push({ tur: 'ekle', col: 'fatura', ...sonraki });
      mesajlar.push('Gelecek ayınki açıldı.');
    }
  }
  if (geriAlindi && onceki.tekrar && onceki.sonOdeme) {
    const beklenen = sonrakiFatura(onceki);
    const f = faturalar.find((x) => x.id === beklenen.id);
    if (f && !f.odendi && !f.tutar && f.sonOdeme === beklenen.veri.sonOdeme) yanlar.push({ tur: 'sil', col: 'fatura', id: f.id });
  }

  const asil = onceki ? { tur: 'guncelle', col: 'fatura', id, veri } : { tur: 'ekle', col: 'fatura', id, veri };
  return { islemler: [asil, ...yanlar], mesaj: mesajlar.join(' ') };
}
