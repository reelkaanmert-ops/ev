import { test, expect, vi, describe, beforeEach } from 'vitest';
import { listedekiMadde, maddeYap, stokOnerisi, stokIslemi } from '../src/modules/stok.js';
import { createStore } from '../src/data/store.js';
import { panelKur } from '../src/ui/panel.js';
import { modulBul } from '../src/modules/index.js';

const bugun = new Date('2026-12-08T12:00:00');
const sut = { id: 's1', ad: 'Süt', miktar: 1, birim: 'lt', yer: 'buzdolabı' };
const alinan = { ...maddeYap('yiyecek', sut), id: 'a1', alindi: true };

describe('bağ hesapları', () => {
  test('listede: bağlı ya da aynı adlı açık madde; alınmış madde sayılmaz', () => {
    expect(listedekiMadde('yiyecek', sut, [{ id: 'x', ad: ' SÜT ', alindi: false }]).id).toBe('x');
    expect(listedekiMadde('yiyecek', sut, [alinan])).toBeNull();
  });

  test('öneri yalnız alınmış ve stokta karşılığı olan maddeye çıkar', () => {
    expect(stokOnerisi({ ...alinan, alindi: false }, { yiyecek: [sut] }, bugun)).toBeNull();
    expect(stokOnerisi({ id: 'e', ad: 'Ekmek', alindi: true }, { yiyecek: [sut] }, bugun)).toBeNull();
    expect(stokOnerisi(alinan, { yiyecek: [sut] }, bugun)).toEqual({ birim: 'lt', adim: 0.5, miktar: 1, bitti: false });
  });

  test('miktar metni birim tutuyorsa öneriye geçer', () => {
    const oneri = (miktar) => stokOnerisi({ ...alinan, miktar }, { yiyecek: [sut] }, bugun).miktar;
    expect([oneri('2 lt'), oneri('1,5'), oneri('3 paket'), oneri('biraz')]).toEqual([2, 1.5, 1, 1]);
  });

  test('stok miktarı artar, tarih yerinde kalır', () => {
    expect(stokIslemi(alinan, { yiyecek: [{ ...sut, skt: '2026-12-20' }] }, 2, bugun))
      .toEqual({ bolum: 'yiyecek', id: 's1', veri: { miktar: 3 } });
  });

  test('biten ürünün eski tarihi silinir', () => {
    expect(stokIslemi(alinan, { yiyecek: [{ ...sut, miktar: 0, skt: '2026-12-01' }] }, 2, bugun).veri).toEqual({ miktar: 2, skt: null });
  });

  test('tarihi geçmiş ürün evdeyse yenisi ayrı kayıt olur', () => {
    expect(stokIslemi(alinan, { yiyecek: [{ ...sut, skt: '2026-12-01' }] }, 2, bugun))
      .toEqual({ bolum: 'yiyecek', id: null, veri: { ad: 'Süt', miktar: 2, birim: 'lt', yer: 'buzdolabı' } });
  });

  test('stoktan silinmiş ürün yeniden açılır', () => {
    expect(stokIslemi(alinan, { yiyecek: [] }, 1, bugun)).toEqual({ bolum: 'yiyecek', id: null, veri: { ad: 'Süt', miktar: 1, birim: 'lt' } });
  });
});

describe('panelde akış', () => {
  let store, panel, el;
  const git = (id) => { panel.kapat(); panel.ac(modulBul(id)); };
  const $ = (s) => el.querySelector(s);
  const bekle = () => new Promise((r) => setTimeout(r, 0));
  beforeEach(() => {
    const m = new Map();
    store = createStore({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) });
    document.body.innerHTML = '<section id="panel"></section>';
    el = document.getElementById('panel');
    panel = panelKur(el, { store, eveDon() {} });
  });

  test('🛒 listeye ekler, ikinci dokunuş geri alır; form açılmaz', async () => {
    store.add('yiyecek', { ad: 'Süt', miktar: 1, birim: 'lt' });
    git('yiyecek');
    $('.sepet').click(); await bekle();
    expect(store.list('alis')).toMatchObject([{ ad: 'Süt', kaynak: 'stok', alindi: false }]);
    expect($('.sepet').getAttribute('aria-pressed')).toBe('true');
    expect($('form')).toBeNull();
    $('.sepet').click(); await bekle();
    expect(store.list('alis')).toEqual([]);
  });

  test('elle yazılmış madde 🛒 ile çoğalmaz ve silinmez', async () => {
    store.add('yiyecek', { ad: 'Süt' });
    store.add('alis', { ad: 'süt', alindi: false, kaynak: 'elle' });
    git('yiyecek');
    $('.sepet').click(); await bekle();
    expect(store.list('alis')).toHaveLength(1);
  });

  test('alınca seçilen miktar stoğa bir kez eklenir', async () => {
    const urun = store.add('ecza', { ad: 'Parol', miktar: 1, birim: 'kutu' });
    store.add('alis', maddeYap('ecza', urun));
    git('alis');
    expect($('.stok-serit')).toBeNull();
    $('.satir').click(); await bekle();
    el.querySelectorAll('.adim')[1].click();
    $('.stok-serit .dugme').click(); await bekle();
    expect(store.list('ecza')[0].miktar).toBe(3);
    expect($('.stok-serit').textContent).toBe('✓ Stoğa eklendi');
    expect($('.stok-serit .dugme')).toBeNull();
  });

  test('temizle yalnız alınanları siler, onay ister, ekleyen görünür', async () => {
    store.add('alis', { ad: 'Süt', alindi: false });
    store.add('alis', { ad: 'Ekmek', alindi: true });
    store.add('alis', { ad: 'Un', alindi: true });
    git('alis');
    expect($('.satir small').textContent).toBe('ben ekledi');
    expect($('.temizle').textContent).toBe('Alınanları temizle (2)');
    window.confirm = vi.fn(() => false);
    $('.temizle').click(); await bekle();
    expect(store.list('alis')).toHaveLength(3);
    window.confirm = vi.fn(() => true);
    $('.temizle').click(); await bekle();
    expect(store.list('alis').map((x) => x.ad)).toEqual(['Süt']);
    expect($('.temizle').hidden).toBe(true);
  });
});
