// Masada açık kitap. Kitabın gövdesi (kapak, sayfa kenarı, ayraç, ışık, gölge) hazır resimdir (#acik);
// bu sahne yalnız sayfa yazısını (şeffaf mürekkep) resmin sayfa yüzeylerine oturtur ve çevrilen yaprağı çizer.
// Arayüz kitap3d.js'deki kitapSahnesi ile aynıdır (ana.js ikisini de aynı şekilde kullanır).
// Kamera masa resmiyle aynıdır (sahne.kamera); görünüm (kırpma, büyütme) masa-ana.js'ten yerlestir() ile gelir.
import * as THREE from '../lib/three.module.min.js';
import {yaprakEgrisi, yaprakNoktalari, solGorunurluk} from './egri.js';
import {ortak} from './masa-ortak.js';

const DILIM = 40, KAGIT_RENGI = 0xe1d4c3; // açık kitap resmindeki sayfa ortasının ortalama rengi (225,212,195)

// acik.izgara: (u+1)(v+1) köşe; sütun = dokunun soldan sağa okunuşu, satır = alttan üste.
function sayfaAgi(konum, {u, v}) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(konum, 3));
  const uv = [], idx = [];
  for (let j = 0; j <= v; j++) for (let k = 0; k <= u; k++) uv.push(k / u, j / v);
  for (let j = 0; j < v; j++) {
    for (let k = 0; k < u; k++) {
      const a = j * (u + 1) + k, b = a + 1, c = a + u + 1, d = c + 1;
      idx.push(a, b, d, a, d, c);
    }
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

export function acikSahnesi(tuval, {sahne: sahne0, acik: acik0, murekkep}) {
  let sahne = sahne0, acik = acik0;
  // Kenar yumuşatma (MSAA) kapalı: yazı dokudan gelir, yalnız yaprak kenarı etkilenir; zayıf ekran kartında büyük tasarruf.
  const cizer = new THREE.WebGLRenderer({canvas: tuval, antialias: false, alpha: true});
  let kalite = 1, sonYer = null;
  const oran = (en, boy) => Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(4.2e6 / (en * boy))) * kalite;
  cizer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  cizer.setClearColor(0x000000, 0);
  const dunya = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(1, 1, 0.2, 10);
  function kameraKur() {
    const k = sahne.kamera;
    kamera.fov = k.dikeyAci;
    kamera.aspect = sahne.resim.en / sahne.resim.boy;
    kamera.position.set(...k.konum);
    kamera.lookAt(...k.hedef);
    kamera.updateProjectionMatrix();
  }
  kameraKur();

  const atilacak = [];
  const tut = x => (atilacak.push(x), x);
  const enFazlaAniso = cizer.capabilities.getMaxAnisotropy();
  const dokular = murekkep.map(tuvalResmi => {
    const d = tut(new THREE.CanvasTexture(tuvalResmi));
    d.colorSpace = THREE.SRGBColorSpace;
    d.anisotropy = Math.min(enFazlaAniso, 4);
    return d;
  });
  const dokuDe = i => dokular[i] ?? null; // null/undefined/aralık dışı: o sayfa boş (düz beyaz düzlem çizilmez)

  const sayfa = konum => {
    const m = new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide});
    const ag = new THREE.Mesh(sayfaAgi(konum, acik.izgara), m);
    ag.frustumCulled = false;
    dunya.add(ag);
    return ag;
  };
  const sayfaAtilir = ag => { dunya.remove(ag); ag.geometry.dispose(); ag.material.dispose(); };
  let sol = sayfa(acik.sol.konum), sag = sayfa(acik.sag.konum);
  sol.visible = sag.visible = false;

  // Çevrilen yaprak: kâğıt (düz renk) ve üstünde mürekkep, ön ve arka yüz. Sırt çerçevesi acik.yaprak'tan gelir.
  const aynali = dokular.map(d => { const a = d.clone(); a.repeat.x = -1; a.offset.x = 1; return a; });
  aynali.forEach(a => atilacak.push(a));
  dokular.forEach(d => cizer.initTexture(d));
  aynali.forEach(a => cizer.initTexture(a));
  const yaprakGeo = tut(new THREE.PlaneGeometry(1, 1, DILIM, 1));
  yaprakGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(yaprakGeo.attributes.position.count * 3).fill(1), 3));
  const yaprakMat = (yan, ayar = {}) => tut(new THREE.MeshBasicMaterial({vertexColors: true, side: yan, ...ayar}));
  const kagitOn = yaprakMat(THREE.FrontSide, {color: KAGIT_RENGI, transparent: true});
  const kagitArka = yaprakMat(THREE.BackSide, {color: KAGIT_RENGI, transparent: true});
  const murekkepOn = yaprakMat(THREE.FrontSide, {transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2});
  const murekkepArka = yaprakMat(THREE.BackSide, {transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2});
  const yaprakGrubu = new THREE.Group();
  for (const m of [kagitOn, kagitArka, murekkepOn, murekkepArka]) {
    const ag = new THREE.Mesh(yaprakGeo, m);
    ag.frustumCulled = false; // köşeler her karede yer değiştirir
    yaprakGrubu.add(ag);
  }
  yaprakGrubu.visible = false;
  dunya.add(yaprakGrubu);

  let cerceve = null;
  function cerceveKur() {
    const y = acik.yaprak, sirt = new THREE.Vector3(...y.sirt);
    const disa = new THREE.Vector3(...y.disa).normalize(), yukari = new THREE.Vector3(...y.yukari).normalize();
    const boyYonu = new THREE.Vector3().crossVectors(yukari, disa).normalize(); // sayfanın üstüne doğru
    const {u, v} = acik.izgara, orta = Math.floor(v / 2);
    const profil = konum => {
      const d = [], h = [];
      for (let k = 0; k <= u; k++) {
        const i = (orta * (u + 1) + k) * 3;
        const p = new THREE.Vector3(konum[i], konum[i + 1], konum[i + 2]).sub(sirt);
        d.push(p.dot(disa)); h.push(p.dot(yukari));
      }
      return {d, h};
    };
    cerceve = {sirt, disa, yukari, boyYonu, genislik: y.genislik, boy: y.boy, sag: profil(acik.sag.konum), sol: profil(acik.sol.konum)};
  }
  cerceveKur();

  const gecici = new THREE.Vector3();
  function yaprakBic(t) {
    const {sirt, disa, yukari, boyYonu, genislik, boy, sag: sagP, sol: solP} = cerceve;
    const egri = yaprakEgrisi(t, genislik, DILIM), nokta = yaprakNoktalari(egri, t, sagP, solP);
    const yer = yaprakGeo.attributes.position, boya = yaprakGeo.attributes.color;
    for (let iy = 0; iy < 2; iy++) {
      for (let ix = 0; ix <= DILIM; ix++) {
        const k = iy * (DILIM + 1) + ix, p = nokta[ix];
        gecici.copy(sirt).addScaledVector(disa, p.x).addScaledVector(yukari, p.z + 0.0004).addScaledVector(boyYonu, iy === 0 ? boy / 2 : -boy / 2);
        yer.setXYZ(k, gecici.x, gecici.y, gecici.z);
        // Düz yatan kâğıt tam parlak; dikleşen kısım hafif koyulaşır.
        const a = egri[Math.max(ix - 1, 0)], b = egri[Math.min(ix + 1, DILIM)];
        const yatiklik = Math.abs(b.x - a.x) / Math.hypot(b.x - a.x, b.z - a.z);
        const ton = 0.62 + 0.38 * yatiklik;
        boya.setXYZ(k, ton, ton, ton);
      }
    }
    yer.needsUpdate = true; boya.needsUpdate = true;
  }

  // Doku değişimi her karede çalışır (sayfa çevirme); gölgelendirici yalnızca doku var/yok değişince yeniden derlenir.
  const mapAyarla = (m, d) => { if ((m.map === null || m.map === undefined) !== (d === null)) m.needsUpdate = true; m.map = d; };
  let tek = false, gorunur = false, yazi = {sol: null, sag: null};
  let resimden = false;   // true: yazı klip karesinden görünüyor, canlı mürekkep çizilmez (tuval dokunmaları yine alır)
  function guncelle() {
    for (const [ag, i] of [[sol, yazi.sol], [sag, yazi.sag]]) {
      const d = dokuDe(i);
      mapAyarla(ag.material, d);
      ag.visible = gorunur && !resimden && d !== null;
    }
    if (tek) sol.visible = false; // telefonda tek sayfa: sol sayfa ekran dışında kalır
  }

  const ciz = () => cizer.render(dunya, kamera);

  // İlk sayfa çevirmede gölgelendirici derlemesi ve doku yükleme takılma yapmasın: yaprak bir kez görünmez bir kareye çizilir.
  function isit() {
    if (!dokular.length) return;
    for (const m of [kagitOn, kagitArka]) m.needsUpdate = true;
    mapAyarla(murekkepOn, dokular[0]); mapAyarla(murekkepArka, aynali[0]);
    for (const ag of [sol, sag]) mapAyarla(ag.material, dokular[0]);
    yaprakBic(0.4);
    yaprakGrubu.visible = sol.visible = sag.visible = true;
    ciz();
    yaprakGrubu.visible = false;
    guncelle();
  }
  isit();
  return {
    // Masa görünümü değişti (pencere, yaklaşma): kamera aynı kırpmayı kullanır.
    yerlestir(yer, en, boy) {
      sonYer = [yer, en, boy];
      cizer.setPixelRatio(oran(en, boy)); // çok büyük ekranda ve yavaş cihazda piksel sayısı sınırlı
      cizer.setSize(en, boy, false);
      kamera.setViewOffset(yer.tamEn, yer.tamBoy, yer.x, yer.y, en, boy);
      kamera.updateProjectionMatrix();
    },
    // Düzen (yatay/dikey) değişti: kamera ve sayfa yüzeyleri yenilenir.
    duzenDegis({sahne: s, acik: a}) {
      sahne = s; acik = a;
      kameraKur();
      sayfaAtilir(sol); sayfaAtilir(sag);
      sol = sayfa(acik.sol.konum); sag = sayfa(acik.sag.konum);
      cerceveKur();
      isit();
      guncelle(); ciz();
    },
    // Yavaş cihaz: çizim çözünürlüğü oranla küçülür (yazı biraz yumuşar, akıcılık artar).
    kalite(k) { kalite = k; if (sonYer) this.yerlestir(...sonYer); },
    boyutla(g, y, tekSayfa) { tek = tekSayfa; guncelle(); },
    // Geçişte masa-ana.js: 0 yazı katmanı görünmez, 1 tam görünür.
    perde(a) { tuval.style.opacity = String(a); ortak.perde = a; for (const f of ortak.perdeAbone) f(); },
    resimden(v) { if (v === resimden) return; resimden = v; if (v) yaprakGrubu.visible = false; guncelle(); ciz(); },
    kapali() { gorunur = false; guncelle(); ciz(); },
    kapaliKapak() { return null; }, // kitap masada yer değiştirmez; konumu masa-ana.js bilir
    ac() { gorunur = true; guncelle(); ciz(); return Promise.resolve(); },
    kapat() { return Promise.resolve(); }, // yazı katmanı masa-ana.js'te kapanışla birlikte solar
    goster({sol: s, sag: g}) { yaprakGrubu.visible = false; yazi = {sol: s, sag: g}; guncelle(); },
    // Çevrilen yaprak: altta kalan iki sayfa canlı mürekkep olarak durur, yaprak sırt çevresinde kıvrılır.
    yaprak(yuzler, t) {
      yazi = {sol: yuzler.altSol, sag: yuzler.altSag};
      guncelle();
      mapAyarla(murekkepOn, dokuDe(yuzler.onYuz));
      mapAyarla(murekkepArka, aynali[yuzler.arkaYuz] ?? null);
      yaprakBic(t);
      const gorunurluk = tek ? solGorunurluk(t) : 1;
      kagitOn.opacity = kagitArka.opacity = murekkepOn.opacity = murekkepArka.opacity = gorunurluk;
      yaprakGrubu.visible = gorunur && gorunurluk > 0;
    },
    // Büyüt: görünümü masa-ana.js hesaplar (kırpma sınırı orada); sınırlanmış kayma geri verilir.
    buyut(acikMi, kx = 0, ky = 0) {
      ortak.buyut.acik = acikMi;
      ortak.buyut.kayma = acikMi ? {x: kx, y: ky} : {x: 0, y: 0};
      ortak.yenile?.();
      return {...ortak.buyut.kayma};
    },
    ciz,
    yokEt() {
      atilacak.forEach(x => x.dispose());
      sayfaAtilir(sol); sayfaAtilir(sag);
      cizer.dispose();
      cizer.forceContextLoss();
    }
  };
}
