// 3D kitap. three.js yalnız bu dosyada kullanılır.
// Ölçü: bir sayfa 1 × 1,414. Sırt x = 0'da; açık sayfalar kameraya (+z) bakar.
// ciz() çağrılmadıkça çizim yapılmaz; yalnız açılma ve kapanma kendi döngüsünü çalıştırır.
import * as THREE from '../lib/three.module.min.js';
import {yaprakEgrisi, solGorunurluk} from './egri.js';

const BOY = 1.414, DILIM = 40, ACILMA_MS = 900, GORUS = 18, BUYUTME = 1.8;
const ACIK_PAY = 1.15; // kıvrılan yaprak kameraya yaklaşınca büyür; üstte ve altta ona yer kalır
const KAGIT = '#fffdf8';
const arasi = (a, b, s) => a + (b - a) * s;
const yumusat = p => (p < 0.5 ? 4 * p * p * p : 1 - ((-2 * p + 2) ** 3) / 2);
const sinirla = (v, u) => Math.min(Math.max(v, -u), u);

// duz: kapalı kitap eğik değil karşıdan durur (masa sayfasında masadan gelen kitapla örtüşsün).
export function kitapSahnesi(tuval, {kapak, sayfalar, renk, duz = false}) {
  const cizer = new THREE.WebGLRenderer({canvas: tuval, antialias: true, alpha: true});
  cizer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const sahne = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(GORUS, 1, 0.1, 100);
  sahne.add(new THREE.AmbientLight(0xffffff, 2.2));
  const isik = new THREE.DirectionalLight(0xffffff, 1.2);
  isik.position.set(-1.5, 1.2, 3);
  sahne.add(isik);

  const atilacak = [];
  const tut = x => (atilacak.push(x), x);

  const dokular = [];
  const kaydet = d => (dokular.push(tut(d)), d);
  function doku(resim) {
    const d = new THREE.CanvasTexture(resim);
    d.colorSpace = THREE.SRGBColorSpace;
    d.anisotropy = cizer.capabilities.getMaxAnisotropy();
    return kaydet(d);
  }
  // Yaprağın arka yüzü için aynalı kopya. Resmi asılla paylaşır; ekran kartına bir kez yüklenir.
  function aynasi(asil) {
    const d = asil.clone();
    d.repeat.x = -1; d.offset.x = 1;
    return kaydet(d);
  }
  function duzTuval(boya) {
    const t = document.createElement('canvas');
    t.width = t.height = 4;
    const c = t.getContext('2d');
    c.fillStyle = boya; c.fillRect(0, 0, 4, 4);
    return t;
  }
  const bosDoku = doku(duzTuval(KAGIT));
  const onDokular = sayfalar.map(s => doku(s));
  const arkaDokular = onDokular.map(aynasi);
  const onDoku = i => (i === null || i === undefined ? bosDoku : onDokular[i]);
  const arkaDoku = i => (i === null || i === undefined ? bosDoku : arkaDokular[i]);

  const mat = (ayar, Tur = THREE.MeshLambertMaterial) => tut(new Tur(ayar));
  const kutu = (g, y, d, m) => new THREE.Mesh(tut(new THREE.BoxGeometry(g, y, d)), m);

  const kitap = new THREE.Group();
  sahne.add(kitap);

  // Yumuşak gölge
  const golgeTuvali = document.createElement('canvas');
  golgeTuvali.width = golgeTuvali.height = 128;
  const gc = golgeTuvali.getContext('2d');
  const gecis = gc.createRadialGradient(64, 64, 20, 64, 64, 64);
  gecis.addColorStop(0, 'rgba(10,28,69,.34)'); gecis.addColorStop(1, 'rgba(10,28,69,0)');
  gc.fillStyle = gecis; gc.fillRect(0, 0, 128, 128);
  const golge = new THREE.Mesh(tut(new THREE.PlaneGeometry(1, 1)),
    mat({map: doku(golgeTuvali), transparent: true, depthWrite: false}, THREE.MeshBasicMaterial));
  golge.position.z = -0.16;
  kitap.add(golge);

  const kapakRengi = mat({color: renk});
  const kagitKenari = mat({color: '#e9e4d6'});

  const arkaKapak = kutu(1.04, BOY + 0.056, 0.025, kapakRengi);
  arkaKapak.position.set(0.52, 0, -0.07);
  const deste = kutu(1, BOY, 0.06, kagitKenari);
  deste.position.set(0.5, 0, -0.028);
  const sirt = kutu(0.03, BOY + 0.056, 1, kapakRengi);
  const sagSayfa = new THREE.Mesh(tut(new THREE.PlaneGeometry(1, BOY)), mat({map: bosDoku}, THREE.MeshBasicMaterial));
  sagSayfa.position.set(0.5, 0, 0.004);
  kitap.add(arkaKapak, deste, sirt, sagSayfa);

  // Ön kapak sırtta menteşelidir; sol sayfa kapağın iç yüzünde taşınır.
  const mentese = new THREE.Group();
  const kapakYuzu = mat({map: doku(kapak), transparent: true});
  // İç yüzü sol sayfa örter; kenarda kalan şerit sağdaki arka kapakla aynı renktedir.
  // Rengi ayrı tutulur: tek sayfa görünümünde yalnız ön kapak solar.
  const onKapakRengi = mat({color: renk, transparent: true});
  const onKapak = kutu(1.04, BOY + 0.056, 0.025,
    [onKapakRengi, onKapakRengi, onKapakRengi, onKapakRengi, kapakYuzu, onKapakRengi]);
  onKapak.position.set(0.52, 0, 0.02);
  const solSayfa = new THREE.Mesh(tut(new THREE.PlaneGeometry(1, BOY)), mat({map: bosDoku, transparent: true}, THREE.MeshBasicMaterial));
  solSayfa.position.set(0.5, 0, 0.0064);
  solSayfa.rotation.y = Math.PI;
  mentese.add(onKapak, solSayfa);
  kitap.add(mentese);

  // Sırt gölgesi: iki beyaz sayfanın birleştiği yer belli olsun.
  const ciltTuvali = document.createElement('canvas');
  ciltTuvali.width = 128; ciltTuvali.height = 4;
  const cc = ciltTuvali.getContext('2d');
  const cilt = cc.createLinearGradient(0, 0, 128, 0);
  cilt.addColorStop(0, 'rgba(10,28,69,0)'); cilt.addColorStop(0.5, 'rgba(10,28,69,.22)'); cilt.addColorStop(1, 'rgba(10,28,69,0)');
  cc.fillStyle = cilt; cc.fillRect(0, 0, 128, 4);
  const sirtGolgesi = new THREE.Mesh(tut(new THREE.PlaneGeometry(0.14, BOY)),
    mat({map: doku(ciltTuvali), transparent: true, depthWrite: false}, THREE.MeshBasicMaterial));
  sirtGolgesi.position.z = 0.006;
  kitap.add(sirtGolgesi);

  // Çevrilen yaprak: aynı geometriyi paylaşan ön ve arka yüz.
  const yaprakGeo = tut(new THREE.PlaneGeometry(1, BOY, DILIM, 1));
  yaprakGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(yaprakGeo.attributes.position.count * 3).fill(1), 3));
  const onYuz = mat({map: bosDoku, vertexColors: true, transparent: true, side: THREE.FrontSide}, THREE.MeshBasicMaterial);
  const arkaYuz = mat({map: bosDoku, vertexColors: true, transparent: true, side: THREE.BackSide}, THREE.MeshBasicMaterial);
  const yaprakGrubu = new THREE.Group();
  for (const m of [onYuz, arkaYuz]) {
    const ag = new THREE.Mesh(yaprakGeo, m);
    ag.frustumCulled = false; // köşeler her karede yer değiştirir
    yaprakGrubu.add(ag);
  }
  yaprakGrubu.visible = false;
  kitap.add(yaprakGrubu);

  function yaprakBic(t) {
    const egri = yaprakEgrisi(t, 1, DILIM);
    const yer = yaprakGeo.attributes.position, boya = yaprakGeo.attributes.color;
    for (let iy = 0; iy < 2; iy++) {
      for (let ix = 0; ix <= DILIM; ix++) {
        const k = iy * (DILIM + 1) + ix, p = egri[ix];
        yer.setXYZ(k, p.x, iy === 0 ? BOY / 2 : -BOY / 2, 0.008 + p.z);
        // Düz yatan kâğıt tam parlak; dikleşen kısım hafif koyulaşır.
        const a = egri[Math.max(ix - 1, 0)], b = egri[Math.min(ix + 1, DILIM)];
        const yatiklik = Math.abs(b.x - a.x) / Math.hypot(b.x - a.x, b.z - a.z);
        const ton = 0.68 + 0.32 * yatiklik;
        boya.setXYZ(k, ton, ton, ton);
      }
    }
    yer.needsUpdate = true; boya.needsUpdate = true;
  }

  let en = 1, boy = 1, tek = false, acik = 0; // acik: 0 kapalı, 1 açık
  let buyuk = false, kayma = {x: 0, y: 0};

  const uzaklik = (g, y) => {
    const yari = Math.tan(THREE.MathUtils.degToRad(GORUS / 2));
    return Math.max(y / 2 / yari, g / 2 / (yari * (en / boy)));
  };

  function yerlestir() {
    const s = acik;
    kitap.rotation.set(arasi(duz ? 0 : -0.16, 0, s), arasi(duz ? 0 : 0.42, 0, s), 0);
    kitap.position.x = arasi(-0.52, tek ? -0.5 : 0, s);
    mentese.rotation.y = -Math.PI * s;
    mentese.position.z = arasi(0, 0.0104, s);
    sirt.scale.z = arasi(0.115, 0.05, s);
    sirt.scale.y = arasi(1, 0.995, s); // açıkken kapaktan öndedir; köşede çentik gibi taşmasın
    sirt.position.set(-0.012, 0, arasi(-0.025, -0.058, s));
    golge.scale.set(arasi(1.7, tek ? 1.5 : 2.9, s), 2.1, 1);
    golge.position.x = arasi(0.55, tek ? 0.5 : 0, s);
    sirtGolgesi.visible = s === 1;
    // Tek sayfada kitap bütün görünür: arka kapak iki yanda eşit pay bırakır (−0.04 … 1.04),
    // sola dönen ön kapak solup gizlenir, sırt gölgesi kapağın dışına taşmaz.
    arkaKapak.scale.x = arasi(1, tek ? 1.08 / 1.04 : 1, s);
    arkaKapak.position.x = arasi(0.52, tek ? 0.5 : 0.52, s);
    sirtGolgesi.scale.x = tek ? 0.08 / 0.14 : 1;
    const gorunurluk = tek ? solGorunurluk(s) : 1;
    onKapakRengi.opacity = kapakYuzu.opacity = solSayfa.material.opacity = gorunurluk;
    mentese.visible = gorunurluk > 0;

    const acikEn = tek ? 1.16 : 2.16, acikBoy = BOY * ACIK_PAY;
    let d = arasi(uzaklik(1.45, BOY * 1.22), uzaklik(acikEn, acikBoy), s);
    let x = 0, y = 0;
    if (buyuk && s === 1) {
      d /= BUYUTME;
      const yariBoy = d * Math.tan(THREE.MathUtils.degToRad(GORUS / 2)), yariEn = yariBoy * (en / boy);
      const birim = 2 * yariBoy / boy; // bir ekran pikselinin sahnedeki karşılığı
      x = sinirla(-kayma.x * birim, Math.max(0, acikEn / 2 - yariEn));
      y = sinirla(kayma.y * birim, Math.max(0, acikBoy / 2 - yariBoy));
      kayma = {x: -x / birim, y: y / birim};
    }
    kamera.position.set(x, y, d);
  }

  const ciz = () => cizer.render(sahne, kamera);
  // Bütün dokular baştan yüklenir; yoksa yeni sayfanın ilk çevrilişi takılır.
  // Kopyaların hepsi yukarıda yapıldı: clone() resmi "değişti" işaretler, yükleme ondan sonra olmalı.
  dokular.forEach(d => cizer.initTexture(d));

  let hareket = null; // süren açılma/kapanma
  function hareketiDurdur() {
    if (!hareket) return;
    cancelAnimationFrame(hareket.kare);
    hareket.bitti();
    hareket = null;
  }
  function git(hedef) {
    hareketiDurdur();
    yaprakGrubu.visible = false;
    const ilk = acik, sure = ACILMA_MS * Math.abs(hedef - ilk);
    if (!sure) { yerlestir(); ciz(); return Promise.resolve(); }
    return new Promise(bitti => {
      let basla = null;
      const adim = zaman => {
        basla ??= zaman;
        const p = Math.min(1, (zaman - basla) / sure);
        acik = arasi(ilk, hedef, yumusat(p));
        if (p === 1) acik = hedef;
        yerlestir(); ciz();
        if (p < 1) hareket.kare = requestAnimationFrame(adim);
        else { hareket = null; bitti(); }
      };
      hareket = {bitti, kare: requestAnimationFrame(adim)};
    });
  }

  return {
    boyutla(g, y, tekSayfa) {
      en = Math.max(1, g); boy = Math.max(1, y); tek = tekSayfa;
      cizer.setSize(en, boy, false);
      kamera.aspect = en / boy; kamera.updateProjectionMatrix();
      yerlestir();
    },
    kapali() { hareketiDurdur(); acik = 0; buyuk = false; yaprakGrubu.visible = false; yerlestir(); },
    // Karşıdan duran (duz) kapalı kitabın kapağının tuvaldeki yeri: ortası ve yüksekliği (CSS pikseli).
    kapaliKapak() {
      const d = uzaklik(1.45, BOY * 1.22) - 0.0325; // kapağın ön yüzüne olan derinlik
      const olcek = boy / (2 * d * Math.tan(THREE.MathUtils.degToRad(GORUS / 2)));
      return {x: en / 2, y: boy / 2, boy: (BOY + 0.056) * olcek};
    },
    ac: () => git(1),
    kapat() { buyuk = false; return git(0); },
    goster({sol, sag}) {
      yaprakGrubu.visible = false;
      solSayfa.material.map = onDoku(sol);
      sagSayfa.material.map = onDoku(sag);
    },
    yaprak(yuzler, t) {
      solSayfa.material.map = onDoku(yuzler.altSol);
      sagSayfa.material.map = onDoku(yuzler.altSag);
      onYuz.map = onDoku(yuzler.onYuz);
      arkaYuz.map = arkaDoku(yuzler.arkaYuz);
      yaprakBic(t);
      const gorunurluk = tek ? solGorunurluk(t) : 1;
      onYuz.opacity = arkaYuz.opacity = gorunurluk;
      yaprakGrubu.visible = gorunurluk > 0;
    },
    // kayX, kayY: ekran pikseli. Sınırlanmış kaydırma geri verilir.
    buyut(acikMi, kayX = 0, kayY = 0) {
      buyuk = acikMi;
      kayma = acikMi ? {x: kayX, y: kayY} : {x: 0, y: 0};
      yerlestir();
      return {...kayma};
    },
    ciz,
    yokEt() {
      hareketiDurdur();
      atilacak.forEach(x => x.dispose());
      cizer.dispose();
    }
  };
}
