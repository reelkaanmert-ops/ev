// Tek bir çizim döngüsü: kaç kez başlatılırsa başlatılsın aynı anda yalnız bir kare bekler.
export function donguKur(kare, { raf = requestAnimationFrame, caf = cancelAnimationFrame } = {}) {
  let id = null;
  function adim(t) {
    id = raf(adim);
    kare(t);
  }
  return {
    baslat() { if (id === null) id = raf(adim); },
    durdur() { if (id !== null) { caf(id); id = null; } },
  };
}
