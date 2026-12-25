import { test, expect, vi, beforeEach } from 'vitest';
import * as webpush from 'web-push';
import { hatirlatma } from '../src/lib/hatirlatma.js';
import { anahtarUret, bildirimDurumu } from '../src/data/bildirim.js';
import { bildirimSatiriKur } from '../src/ui/bildirimSatiri.js';
import { faturaKaydet } from '../src/modules/faturaAkisi.js';
import { calistir } from '../scripts/bildirim-gonder.mjs';

const BUGUN = new Date(2026, 11, 25, 9, 17);
const f = (tur, sonOdeme, ek = {}) => ({ tur, sonOdeme, odendi: false, ...ek });

test('3 gün, 1 gün kala ve son gün haber verilir; diğer günler ve ödenenler sessiz', () => {
  expect(hatirlatma([f('su', '2026-12-28')], BUGUN)).toEqual({ baslik: 'Su faturası', metin: 'Son ödeme 3 gün sonra' });
  expect(hatirlatma([f('su', '2026-12-26', { tutar: 412.3 })], BUGUN).metin).toBe('Son ödeme yarın · 412,30 ₺');
  expect(hatirlatma([f('su', '2026-12-25')], BUGUN).metin).toBe('Son ödeme bugün');
  for (const gun of ['2026-12-24', '2026-12-27', '2026-12-29']) expect(hatirlatma([f('su', gun)], BUGUN)).toBeNull();
  expect(hatirlatma([f('su', '2026-12-25', { odendi: true }), { tur: 'aidat', sonOdeme: null }], BUGUN)).toBeNull();
});

test('birden çok fatura tek bildirimde, en yakın önce', () => {
  const h = hatirlatma([f('su', '2026-12-28'), f('elektrik', '2026-12-25')], BUGUN);
  expect(h.baslik).toBe('2 faturanın son ödemesi yaklaştı');
  expect(h.metin).toBe('Elektrik: bugün\nSu: 3 gün sonra');
});

test('ödenen faturanın kendiliğinden açılan gelecek ayı için de haber verilir', () => {
  const kasim = { id: 'x', tur: 'internet', tutar: 300, sonOdeme: '2026-11-28', odendi: false, tekrar: true };
  const { islemler } = faturaKaydet({ id: 'x', onceki: kasim, degisen: { odendi: true }, faturalar: [kasim], gelirler: [] });
  const acilan = islemler.find((i) => i.tur === 'ekle' && i.col === 'fatura');
  const liste = [{ ...kasim, odendi: true }, { ...acilan.veri, id: acilan.id }];
  expect(hatirlatma(liste, BUGUN)).toEqual({ baslik: 'İnternet faturası', metin: 'Son ödeme 3 gün sonra' });
});

function sahteVeri({ bildirim, fatura = [f('su', '2026-12-26')] }) {
  return { oku: vi.fn(async (c) => ({ bildirim, fatura })[c]), guncelle: vi.fn(), sil: vi.fn(), yaz: vi.fn() };
}
const ANAHTAR = { id: 'anahtar', acik: 'A', ozel: 'O' };
const tel = (id, ek) => ({ id, endpoint: `https://push/${id}`, keys: {}, ad: id, ...ek });

test('her telefona bir kez gönderilir, aynı gün ikinci çalışma atlar', async () => {
  const veri = sahteVeri({ bildirim: [ANAHTAR, { id: 'durum' }, tel('a'), tel('b', { sonGonderim: '2026-12-25' })] });
  const gonder = vi.fn(async () => {});
  expect(await calistir({ veri, gonder, simdi: BUGUN })).toEqual({ gonderilen: 1, atlanan: 1, silinen: 0, hatali: [] });
  expect(gonder.mock.calls[0][0].endpoint).toBe('https://push/a');
  expect(JSON.parse(gonder.mock.calls[0][1])).toMatchObject({ web_push: 8030, notification: { title: 'Su faturası', navigate: expect.stringContaining('https://') } });
  expect(veri.guncelle).toHaveBeenCalledWith('a', { sonGonderim: '2026-12-25' });
});

test('bırakılmış telefon silinir; geçici hata diğer telefonu engellemez', async () => {
  const veri = sahteVeri({ bildirim: [ANAHTAR, tel('a'), tel('b'), tel('c')] });
  const kod = { a: 410, b: 500 };
  const gonder = async ({ endpoint }) => {
    const k = kod[endpoint.slice(-1)];
    if (k) throw Object.assign(new Error(), { statusCode: k });
  };
  expect(await calistir({ veri, gonder, simdi: BUGUN })).toEqual({ gonderilen: 1, atlanan: 0, silinen: 1, hatali: ['500'] });
  expect(veri.sil.mock.calls).toEqual([['a']]);
  expect(veri.guncelle).toHaveBeenCalledTimes(1);
});

test('deneme, fatura olmasa da gider ve günlük hakkı harcamaz', async () => {
  const veri = sahteVeri({ bildirim: [ANAHTAR, tel('a', { sonGonderim: '2026-12-25' })], fatura: [] });
  const gonder = vi.fn(async () => {});
  expect((await calistir({ veri, gonder, simdi: BUGUN, deneme: true })).gonderilen).toBe(1);
  expect(veri.guncelle).not.toHaveBeenCalled();
});

test('telefonda üretilen anahtarla gönderme isteği hazırlanabilir', async () => {
  const ev = await anahtarUret();
  const alici = await anahtarUret(); // p256dh aynı eğride bir açık anahtar
  const istek = webpush.generateRequestDetails(
    { endpoint: 'https://web.push.apple.com/x', keys: { p256dh: alici.acik, auth: 'AAAAAAAAAAAAAAAAAAAAAA' } }, 'x',
    { vapidDetails: { subject: 'https://ornek.com', publicKey: ev.acik, privateKey: ev.ozel } },
  );
  expect(istek.headers.Authorization).toMatch(/^vapid t=/);
});

function pencere({ izin = 'default', kayit = null, destek = true, standalone = false, ua = 'iPhone' } = {}) {
  const w = { navigator: { userAgent: ua, standalone }, localStorage: { getItem: () => kayit } };
  if (destek) { w.Notification = { permission: izin }; w.PushManager = {}; w.navigator.serviceWorker = {}; }
  return w;
}

test('telefonun bildirim durumu', () => {
  expect(bildirimDurumu(pencere({ destek: false }))).toBe('ana-ekran');
  expect(bildirimDurumu(pencere({ destek: false, standalone: true }))).toBe('yok');
  expect(bildirimDurumu(pencere({ izin: 'denied', kayit: 'x' }))).toBe('engelli');
  expect(bildirimDurumu(pencere())).toBe('kapali');
  expect(bildirimDurumu(pencere({ izin: 'granted' }))).toBe('kapali');
  expect(bildirimDurumu(pencere({ izin: 'granted', kayit: 'x' }))).toBe('acik');
});

beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}));

test('satır: eve bağlanmadan görünmez, Aç açar, hata söylenir', async () => {
  let d = 'kapali';
  const s = bildirimSatiriKur({ durum: () => d });
  const dugme = s.el.querySelector('button');
  expect(s.el.hidden).toBe(true);
  const servis = { ac: vi.fn(async () => { d = 'acik'; }), kapat: vi.fn(async () => { throw Object.assign(new Error(), { code: 'permission-denied' }); }) };
  s.bagla(servis);
  expect(s.el.hidden).toBe(false);
  dugme.click();
  await vi.waitFor(() => expect(dugme.textContent).toBe('Kapat'));
  dugme.click();
  await vi.waitFor(() => expect(s.el.textContent).toContain('Firebase kuralı'));
  s.bagla(null);
  expect(s.el.hidden).toBe(true);
});
