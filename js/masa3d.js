// Masa resminin üstünde yalnız kitabı çizer. Kitabın ışığı dokuya Blender'da pişirilmiştir:
// dinlenirken canlı ışık hesabı yoktur, doku olduğu gibi görünür. Hareket edince yalnız yaldız parlar.
import * as THREE from '../lib/three.module.min.js';
import {acilisPozu, menteseKapali, acikTenKapaliya} from './masa-gecis.js';

export function masaSahnesi(tuval, {sahne, kitap, doku, yaldiz, acik}) {
  const cizer = new THREE.WebGLRenderer({canvas: tuval, antialias: true, alpha: true});
  cizer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  cizer.localClippingEnabled = true;
  const dunya = new THREE.Scene();
  const k = sahne.kamera;
  const kamera = new THREE.PerspectiveCamera(k.dikeyAci, sahne.resim.en / sahne.resim.boy, 0.2, 10);
  kamera.position.set(...k.konum);
  kamera.lookAt(...k.hedef);

  const atilacak = [];
  const tut = x => (atilacak.push(x), x);
  function dokuYap(resim, renkli) {
    const d = tut(new THREE.Texture(resim));
    if (renkli) d.colorSpace = THREE.SRGBColorSpace;
    d.anisotropy = cizer.capabilities.getMaxAnisotropy();
    d.needsUpdate = true;
    return d;
  }
  const renk = dokuYap(doku, true), maske = dokuYap(yaldiz, false);

  const merkez = new THREE.Vector3(...sahne.merkez);
  function geometri(ag) {
    const g = tut(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(ag.konum, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(ag.normal, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(ag.uv, 2));
    g.translate(-merkez.x, -merkez.y, -merkez.z); // kitap kendi ortası etrafında eğilsin
    return g;
  }
  const kitapGrubu = new THREE.Group();
  kitapGrubu.position.copy(merkez);
  dunya.add(kitapGrubu);

  // Açılırken blok masaya doğru alçalır (açık kitabın yarısı kapalı kitaptan inceydi); masanın altına inen kısım kırpılır.
  const masaDuzlemi = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.0004);
  const yuzMalzemesi = tut(new THREE.MeshBasicMaterial({map: renk, clippingPlanes: [masaDuzlemi]}));
  const onGeo = geometri(kitap.on);
  kitapGrubu.add(new THREE.Mesh(geometri(kitap.govde), yuzMalzemesi));

  // Ön kapak, kitabın sırt ekseninde devrilir (açılış). Kapalıyken menteşe etrafında kimliktir.
  const mentese = menteseKapali(sahne);
  const menteseNokta = new THREE.Vector3(...mentese.nokta), menteseEksen = new THREE.Vector3(...mentese.eksen).normalize();
  const kapakGrubu = new THREE.Group();
  kapakGrubu.position.copy(menteseNokta);
  const kapakAgi = new THREE.Mesh(onGeo, yuzMalzemesi), kapakIci = new THREE.Mesh(onGeo, tut(new THREE.MeshBasicMaterial({color: 0x142a63, side: THREE.BackSide})));
  for (const m of [kapakAgi, kapakIci]) { m.position.copy(menteseNokta).negate(); kapakGrubu.add(m); }
  kitapGrubu.add(kapakGrubu);
  // Kapak kalkınca sayfa bloğunun üstü görünür: kapakla aynı ayak izinde, krem kâğıt (yalnız açılış sırasında).
  const sayfaUstu = new THREE.Mesh(onGeo, tut(new THREE.MeshBasicMaterial({color: 0xe6dcc4, clippingPlanes: [masaDuzlemi]})));
  sayfaUstu.position.y = -0.0030; // sayfa bloğunun (kapağın 3,8 mm altı) hemen üstü; blok üstünün pişmiş dokusu karanlık
  sayfaUstu.visible = false;
  kitapGrubu.add(sayfaUstu);

  // Sayfa yazısı açılış ve kapanışta kitapla birlikte durur (hayalet geçiş olmasın): sağ sayfanın yazısı bloğun üstünde,
  // sol sayfanın yazısı kapağın iç yüzünde. Ayak izi, açık duruştaki sağ sayfanın kapalı kitaba çevrilmiş köşeleridir.
  const KAGIT_RENGI = '#e6dcc4', BLOK_Y = 0.0397 - merkez.y;
  const izg = acik.izgara;
  // Sayfa yüzeyinin yazı bölgesindeki ortalama yüksekliği (masadan, metre): yazı açılışın sonunda tam bu yüksekliğe oturur.
  const yazıYuksekligi = konum => {
    let t = 0, n = 0;
    for (let j = Math.round(izg.v * 0.2); j <= Math.round(izg.v * 0.8); j++) {
      for (let i = Math.round(izg.u * 0.2); i <= Math.round(izg.u * 0.8); i++) { t += konum[(j * (izg.u + 1) + i) * 3 + 1]; n++; }
    }
    return t / n;
  };
  const sagYuk = yazıYuksekligi(acik.sag.konum), solYuk = yazıYuksekligi(acik.sol.konum);
  // Kapak iç yüzü sayfası: kapak masaya inince sol sayfa yüzeyi (solYuk) yüksekliğinde dursun (kapakla gelen sayfa kalınlığı).
  const KAPAK_ALT_Y = menteseNokta.y - (solYuk - sahne.acilis.sirt[1]);
  const koseNoktasi = (j, i) => {
    const o = (j * (izg.u + 1) + i) * 3, s = acik.sag.konum;
    return acikTenKapaliya(sahne, [s[o], s[o + 1], s[o + 2]]);
  };
  const [sa, sb, ta, tb] = [koseNoktasi(0, 0), koseNoktasi(0, izg.u), koseNoktasi(izg.v, 0), koseNoktasi(izg.v, izg.u)]; // alt-sırt, alt-dış, üst-sırt, üst-dış
  function yazıDüzlemi(y, uvler, ofset) {
    const g = tut(new THREE.BufferGeometry());
    const p = [sa, sb, tb, ta].flatMap(([x, , z]) => [x + ofset[0], y + ofset[1], z + ofset[2]]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvler, 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const m = tut(new THREE.MeshBasicMaterial({side: THREE.DoubleSide, transparent: true, depthWrite: false, clippingPlanes: [masaDuzlemi]}));
    const ag = new THREE.Mesh(g, m);
    ag.visible = false; ag.frustumCulled = false;
    return ag;
  }
  // Sağ sayfa: u sırttan dışa, v alttan üste. Kapak iç yüzü (sol sayfa): dış kenar u = 0, sırt u = 1.
  const ustYazi = yazıDüzlemi(BLOK_Y, [0, 0, 1, 0, 1, 1, 0, 1], [0, 0, 0]);
  const kapakYazi = yazıDüzlemi(KAPAK_ALT_Y, [1, 0, 0, 0, 0, 1, 1, 1], [-menteseNokta.x, -menteseNokta.y, -menteseNokta.z]);
  kapakYazi.position.set(0, 0, 0);
  kitapGrubu.add(ustYazi);
  kapakGrubu.add(kapakYazi);
  const yaziDokulari = [];
  function kagitliDoku(mürekkep) {
    const t = document.createElement('canvas');
    t.width = 768; t.height = 1086;
    const c = t.getContext('2d');
    c.fillStyle = KAGIT_RENGI; c.fillRect(0, 0, t.width, t.height);
    c.drawImage(mürekkep, 0, 0, t.width, t.height);
    const d = tut(new THREE.CanvasTexture(t));
    d.colorSpace = THREE.SRGBColorSpace;
    d.anisotropy = cizer.capabilities.getMaxAnisotropy();
    yaziDokulari.push(d);
    return d;
  }
  const BLOK_INIS = 0.0397 - sagYuk; // blok üstü açılışın sonunda sağ sayfa yüzeyinin yüksekliğine iner

  // Yaldız parlaması: hayali bir ışığın yaldızdan kameraya yansıması, resmin üstüne eklenir.
  const parlamaMalzemesi = tut(new THREE.ShaderMaterial({
    uniforms: {maske: {value: maske}, guc: {value: 0}, isik: {value: new THREE.Vector3()}},
    vertexShader: `
      varying vec2 vUv; varying vec3 vYuzey; varying vec3 vYon;
      void main() {
        vUv = uv;
        vec4 d = modelMatrix * vec4(position, 1.0);
        vYuzey = d.xyz;
        vYon = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * d;
      }`,
    fragmentShader: `
      uniform sampler2D maske; uniform float guc; uniform vec3 isik;
      varying vec2 vUv; varying vec3 vYuzey; varying vec3 vYon;
      void main() {
        vec3 goz = normalize(cameraPosition - vYuzey);
        vec3 gelen = normalize(isik - vYuzey);
        float p = pow(max(dot(reflect(-gelen, normalize(vYon)), goz), 0.0), 90.0);
        gl_FragColor = vec4(vec3(1.0, 0.84, 0.5) * p * texture2D(maske, vUv).r * guc, 1.0);
      }`,
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2
  }));
  const parlama = new THREE.Mesh(onGeo, parlamaMalzemesi);
  parlama.visible = false;
  kitapGrubu.add(parlama);

  // Işığın "ayna" yeri: yatay kapakta kameraya tam yansıyan nokta (kameranın dikeye göre karşılığı).
  const ayna = new THREE.Vector3(2 * merkez.x - kamera.position.x, kamera.position.y, 2 * merkez.z - kamera.position.z);

  return {
    yerlestir(yer, en, boy) {
      cizer.setSize(en, boy, false);
      kamera.setViewOffset(yer.tamEn, yer.tamBoy, yer.x, yer.y, en, boy);
      kamera.updateProjectionMatrix();
    },
    durus(d) {
      kitapGrubu.position.set(merkez.x, merkez.y + d.kaldir, merkez.z);
      kitapGrubu.rotation.set(d.egimX, 0, -d.egimY);
      kapakGrubu.quaternion.identity();
      kapakGrubu.position.copy(menteseNokta);
      sayfaUstu.visible = ustYazi.visible = kapakYazi.visible = false;
      parlama.visible = d.parlama > 0;
      parlamaMalzemesi.uniforms.guc.value = d.parlama * 0.85;
      parlamaMalzemesi.uniforms.isik.value.set(ayna.x + d.egimY * 4, ayna.y, ayna.z + d.egimX * 4);
    },
    // Açılış e (0 kapalı, 1 açık): durus()tan sonra çağrılır; kitap kayar, kapak devrilir, parlama kapanır.
    acilis(e) {
      if (e <= 0) return;
      const p = acilisPozu(e, sahne), ine = BLOK_INIS * e;
      kitapGrubu.position.x += p.kayma[0]; kitapGrubu.position.y += p.kayma[1] - ine; kitapGrubu.position.z += p.kayma[2];
      kitapGrubu.rotation.set(0, p.yaw, 0);
      kapakGrubu.quaternion.setFromAxisAngle(menteseEksen, p.kapakAci);
      kapakGrubu.position.set(menteseNokta.x, menteseNokta.y - p.dusme + ine, menteseNokta.z); // blok inerken kapak masa hizasında kalır
      parlama.visible = false;
      sayfaUstu.visible = true;
      ustYazi.visible = ustYazi.material.map !== null;
      kapakYazi.visible = kapakYazi.material.map !== null;
    },
    // Açılış/kapanışta kitapla birlikte duracak sayfa yazıları (şeffaf mürekkep tuvalleri, yoksa null): sağ sayfa ve sol sayfa.
    sayfaYazisi(sag, sol) {
      for (const [ag, mürekkep] of [[ustYazi, sag], [kapakYazi, sol]]) {
        const eski = ag.material.map;
        ag.material.map = mürekkep ? kagitliDoku(mürekkep) : null;
        ag.material.needsUpdate = true;
        if (eski) { eski.dispose(); yaziDokulari.splice(yaziDokulari.indexOf(eski), 1); }
      }
    },
    ciz: () => cizer.render(dunya, kamera),
    yokEt() {
      atilacak.forEach(x => x.dispose());
      cizer.dispose();
      cizer.forceContextLoss(); // bağlam çöp toplayıcıyı beklemeden bırakılsın
    }
  };
}
