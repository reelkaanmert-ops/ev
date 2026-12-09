// Veri katmanı. Aşama 1: localStorage. Aşama 2'de aynı arayüzün arkasına Firebase takılacak.
const ONEK = 'ev.v1.';

function yeniId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function createStore(backend = globalThis.localStorage) {
  const dinleyiciler = new Map(); // col → Set<cb>

  function oku(col) {
    try {
      const ham = backend.getItem(ONEK + col);
      const veri = ham ? JSON.parse(ham) : [];
      return Array.isArray(veri) ? veri.filter((x) => x && typeof x === 'object' && !Array.isArray(x)) : [];
    } catch {
      return [];
    }
  }

  function yaz(col, items) {
    backend.setItem(ONEK + col, JSON.stringify(items));
    duyur(col);
  }

  function duyur(col) {
    const items = oku(col);
    dinleyiciler.get(col)?.forEach((cb) => cb(items));
  }

  if (typeof window !== 'undefined' && backend === globalThis.localStorage) {
    window.addEventListener('storage', (e) => {
      if (e.key?.startsWith(ONEK)) duyur(e.key.slice(ONEK.length));
    });
  }

  return {
    list: (col) => oku(col),
    add(col, data) {
      const item = { ...data, id: yeniId(), olusturma: new Date().toISOString(), ekleyen: 'ben' };
      yaz(col, [...oku(col), item]);
      return item;
    },
    update(col, id, patch) {
      let guncel = null;
      const items = oku(col).map((it) => (it.id === id ? (guncel = { ...it, ...patch, id }) : it));
      if (guncel) yaz(col, items);
      return guncel;
    },
    remove(col, id) {
      yaz(col, oku(col).filter((it) => it.id !== id));
    },
    subscribe(col, cb) {
      if (!dinleyiciler.has(col)) dinleyiciler.set(col, new Set());
      dinleyiciler.get(col).add(cb);
      cb(oku(col));
      return () => dinleyiciler.get(col).delete(cb);
    },
  };
}
