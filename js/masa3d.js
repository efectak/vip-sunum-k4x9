// Masa resminin üstünde yalnız kitabı çizer. Kitabın ışığı dokuya Blender'da pişirilmiştir:
// dinlenirken canlı ışık hesabı yoktur, doku olduğu gibi görünür. Hareket edince yalnız yaldız parlar.
import * as THREE from '../lib/three.module.min.js';
import {acilisPozu, menteseKapali} from './masa-gecis.js';

export function masaSahnesi(tuval, {sahne, kitap, doku, yaldiz}) {
  const cizer = new THREE.WebGLRenderer({canvas: tuval, antialias: true, alpha: true});
  cizer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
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

  const yuzMalzemesi = tut(new THREE.MeshBasicMaterial({map: renk}));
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
  const sayfaUstu = new THREE.Mesh(onGeo, tut(new THREE.MeshBasicMaterial({color: 0xe6dcc4})));
  sayfaUstu.position.y = -0.0030; // sayfa bloğunun (kapağın 3,8 mm altı) hemen üstü; blok üstünün pişmiş dokusu karanlık
  sayfaUstu.visible = false;
  kitapGrubu.add(sayfaUstu);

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
      sayfaUstu.visible = false;
      parlama.visible = d.parlama > 0;
      parlamaMalzemesi.uniforms.guc.value = d.parlama * 0.85;
      parlamaMalzemesi.uniforms.isik.value.set(ayna.x + d.egimY * 4, ayna.y, ayna.z + d.egimX * 4);
    },
    // Açılış e (0 kapalı, 1 açık): durus()tan sonra çağrılır; kitap kayar, kapak devrilir, parlama kapanır.
    acilis(e) {
      if (e <= 0) return;
      const p = acilisPozu(e, sahne);
      kitapGrubu.position.x += p.kayma[0]; kitapGrubu.position.y += p.kayma[1]; kitapGrubu.position.z += p.kayma[2];
      kitapGrubu.rotation.set(0, p.yaw, 0);
      kapakGrubu.quaternion.setFromAxisAngle(menteseEksen, p.kapakAci);
      kapakGrubu.position.set(menteseNokta.x, menteseNokta.y - p.dusme, menteseNokta.z);
      parlama.visible = false;
      sayfaUstu.visible = true;
    },
    ciz: () => cizer.render(dunya, kamera),
    yokEt() {
      atilacak.forEach(x => x.dispose());
      cizer.dispose();
      cizer.forceContextLoss(); // bağlam çöp toplayıcıyı beklemeden bırakılsın
    }
  };
}
