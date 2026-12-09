// 3D noktalardan çıkan kesik çizgiler ve buzlu "hap" etiketler.
import * as THREE from 'three';

const SVG = 'http://www.w3.org/2000/svg';

export function etiketKur({ kamera, noktalar, moduller, tiklaninca, kapsayici, svg }) {
  const tmp = new THREE.Vector3();
  // iPhone çentiği: üst güvenli boşluğu bir kez ölç, etiketler başlığın altına inmesin.
  let guvenliUst = 0, guvenliSol = 0, guvenliSag = 0;
  function guvenliOlc() {
    const prob = document.createElement('div');
    prob.style.cssText = 'position:fixed;top:0;height:0;padding-top:env(safe-area-inset-top,0px);padding-left:env(safe-area-inset-left,0px);padding-right:env(safe-area-inset-right,0px);width:0;visibility:hidden';
    document.body.appendChild(prob);
    guvenliUst = prob.offsetHeight;
    const cs = getComputedStyle(prob);
    guvenliSol = parseFloat(cs.paddingLeft) || 0;
    guvenliSag = parseFloat(cs.paddingRight) || 0;
    prob.remove();
  }
  guvenliOlc();
  addEventListener('resize', guvenliOlc);
  const kayitlar = moduller.map((m) => {
    const n = noktalar[m.nesne];
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'etiket';
    el.innerHTML = `<span class="ik">${m.ik}</span><b>${m.ad}</b><span class="rozet">—</span>`;
    el.addEventListener('click', () => tiklaninca(m.id));
    const nokta = document.createElement('div');
    nokta.className = 'nokta';
    const cizgi = document.createElementNS(SVG, 'line');
    cizgi.style.opacity = 0;
    svg.appendChild(cizgi);
    kapsayici.append(nokta, el);
    return { m, n, v: new THREE.Vector3(...n.p), el, nokta, cizgi, rozet: el.querySelector('.rozet') };
  });

  function guncelle() {
    const olcek = Math.max(0.6, Math.min(1, innerWidth / 900));
    const ust = 80 + guvenliUst;
    const kutular = kayitlar.map((k) => {
      tmp.copy(k.v).project(kamera);
      const x = ((tmp.x + 1) / 2) * innerWidth;
      const y = ((1 - tmp.y) / 2) * innerHeight;
      const w = k.el.offsetWidth, h = k.el.offsetHeight;
      const lx = Math.max(10 + guvenliSol, Math.min(innerWidth - w - 10 - guvenliSag, x + k.n.dx * olcek - w / 2));
      const ly = Math.max(ust, Math.min(innerHeight - h - 50, y + k.n.dy * olcek - h / 2));
      return { k, x, y, w, h, lx, ly };
    });
    // Çakışan etiketleri dikeyde ayır (yukarıdan aşağı, 6 px boşluk).
    kutular.sort((a, b) => a.ly - b.ly);
    for (let i = 1; i < kutular.length; i++) {
      const b = kutular[i];
      for (let j = 0; j < i; j++) {
        const a = kutular[j];
        const yatay = a.lx < b.lx + b.w && b.lx < a.lx + a.w;
        if (yatay && b.ly < a.ly + a.h + 6) b.ly = a.ly + a.h + 6;
      }
    }
    for (const { k, x, y, w, h, lx, ly } of kutular) {
      k.el.style.transform = `translate(${lx}px,${ly}px)`;
      k.nokta.style.transform = `translate(${x}px,${y}px)`;
      k.cizgi.setAttribute('x1', x); k.cizgi.setAttribute('y1', y);
      k.cizgi.setAttribute('x2', lx + w / 2); k.cizgi.setAttribute('y2', ly + h / 2);
    }
  }

  let bekleyenler = [];
  function goster(acik) {
    // Önceki sıralı belirmeyi iptal et: açılış sürerken odaya gidilirse geç kalan etiket belirmesin.
    bekleyenler.forEach(clearTimeout);
    bekleyenler = kayitlar.map((k, i) => setTimeout(() => {
      k.el.classList.toggle('gorunur', acik);
      k.nokta.classList.toggle('gorunur', acik);
      k.cizgi.style.opacity = acik ? 1 : 0;
    }, acik ? i * 130 : 0));
  }

  /** @param {Record<string, {metin:string, uyari:boolean}>} ozetler modül id → özet */
  function metinleriYenile(ozetler) {
    for (const k of kayitlar) {
      const o = ozetler[k.m.id];
      if (!o) continue;
      k.rozet.textContent = o.metin;
      k.rozet.classList.toggle('uyari', o.uyari);
    }
  }

  return { guncelle, goster, metinleriYenile };
}
