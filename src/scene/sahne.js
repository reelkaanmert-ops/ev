// Renderer, ışıklar, kamera kontrolü ve uçuşlar.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { donguKur } from './dongu.js';

const GENEL = { konum: new THREE.Vector3(15, 13.5, 17.5), hedef: new THREE.Vector3(0, 0.4, 0) };
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function oranCarpani() {
  const oran = innerWidth / innerHeight;
  return oran < 1 ? Math.min(2.1, 0.92 / oran) : 1;
}

// Dar (dikey telefon) ekranda evin tamamı sığsın diye kamerayı geri çek.
function genelKonum() {
  return GENEL.konum.clone().multiplyScalar(oranCarpani());
}

export function sahneKur(kapsayici) {
  const dusuk = localStorage.getItem('ev.kalite') === 'dusuk';
  const renderer = new THREE.WebGLRenderer({ antialias: !dusuk, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = !dusuk;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  kapsayici.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.1, 200);
  kamera.position.set(34, 34, 40);

  const kontrol = new OrbitControls(kamera, renderer.domElement);
  Object.assign(kontrol, { enableDamping: true, enablePan: false, minDistance: 9, maxDistance: 62, maxPolarAngle: 1.22, autoRotateSpeed: 0.35, enabled: false });

  scene.add(new THREE.HemisphereLight(0xdde6ff, 0x3b2f2a, 1.15));
  const gunes = new THREE.DirectionalLight(0xfff0d8, 2.4);
  gunes.position.set(9, 18, 10);
  gunes.castShadow = !dusuk;
  gunes.shadow.mapSize.set(2048, 2048);
  Object.assign(gunes.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13 });
  gunes.shadow.bias = -0.0006;
  scene.add(gunes);
  const sicak = new THREE.PointLight(0xffb070, 6, 9, 1.6);
  sicak.position.set(-0.6, 2.2, 1.9); // salonun üstü
  scene.add(sicak);

  let ucusDurumu = null;
  let genelde = false;
  let donusZamani = null;
  const kareler = new Set();

  function ucus(konum, hedef, sureMs = 1500) {
    if (ucusDurumu) return Promise.resolve(false);
    kontrol.enabled = false;
    kontrol.autoRotate = false;
    genelde = false;
    kontrol.minDistance = 0; // yoksa kontrol, odaya yaklaşan kamerayı geri iter
    return new Promise((coz) => {
      ucusDurumu = { p0: kamera.position.clone(), t0: kontrol.target.clone(), p1: konum.clone(), t1: hedef.clone(), bas: performance.now(), sure: sureMs, coz };
    });
  }

  async function genel(sureMs = 1500) {
    const tamam = await ucus(genelKonum(), GENEL.hedef, sureMs);
    if (tamam) {
      genelde = true;
      kontrol.minDistance = 9;
      kontrol.enabled = true;
      kontrol.autoRotate = true;
    }
    return tamam;
  }

  // Kullanıcı dokununca otomatik dönüş dursun, 2,5 sn sonra devam etsin.
  renderer.domElement.addEventListener('pointerdown', () => { kontrol.autoRotate = false; donusZamani = null; });
  renderer.domElement.addEventListener('pointerup', () => { if (genelde) donusZamani = performance.now() + 2500; });

  function nesneTiklaninca(meshler, cb) {
    const isin = new THREE.Raycaster();
    const imlec = new THREE.Vector2();
    let basla = null;
    renderer.domElement.addEventListener('pointerdown', (e) => { basla = [e.clientX, e.clientY]; });
    renderer.domElement.addEventListener('pointerup', (e) => {
      if (!basla || Math.hypot(e.clientX - basla[0], e.clientY - basla[1]) > 6) return;
      imlec.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      isin.setFromCamera(imlec, kamera);
      const vurus = isin.intersectObjects(meshler)[0];
      if (vurus) cb(vurus.object);
    });
  }

  function kare(simdi) {
    if (ucusDurumu) {
      const k = Math.min(1, (simdi - ucusDurumu.bas) / ucusDurumu.sure);
      const e = ease(k);
      kamera.position.lerpVectors(ucusDurumu.p0, ucusDurumu.p1, e);
      kontrol.target.lerpVectors(ucusDurumu.t0, ucusDurumu.t1, e);
      if (k >= 1) { const coz = ucusDurumu.coz; ucusDurumu = null; coz(true); }
    }
    if (donusZamani && simdi > donusZamani && genelde) { kontrol.autoRotate = true; donusZamani = null; }
    kontrol.update();
    kareler.forEach((cb) => cb(simdi));
    renderer.render(scene, kamera);
  }
  // Tek döngü: arka plandan dönünce ikinci döngü açılmasın (Safari bekleyen kareyi düşürmez).
  const dongu = donguKur(kare);
  document.addEventListener('visibilitychange', () => (document.hidden ? dongu.durdur() : dongu.baslat()));
  dongu.baslat();

  function boyutla() {
    kamera.aspect = innerWidth / innerHeight;
    kamera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  }
  addEventListener('resize', boyutla);
  addEventListener('orientationchange', () => setTimeout(boyutla, 200));

  return {
    scene, kamera, kontrol, ucus, genel,
    mesgulMu: () => !!ucusDurumu,
    nesneTiklaninca,
    herKare: (cb) => kareler.add(cb),
  };
}
