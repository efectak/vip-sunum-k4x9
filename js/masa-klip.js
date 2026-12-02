// Sayfa çevirme klipleri ve duran sayfa kareleri: Blender'da yazılı sayfalar, gerçek ışık ve gölgeyle önceden çizilmiş.
// Çevirmede video oynar (kod çözme donanımdadır; zayıf cihazda bile akıcıdır). Sayfa dururken klibin kendi ilk karesi
// (durak-<görünüm>.jpg) gösterilir: yazının kalınlığı ve yeri dururken de çevirirken de aynıdır.
// Klip yoksa veya hazır değilse ana.js canlı 3D yaprağa döner. Dosyaların listesi ve yeri masa/<düzen>/donus/donus.json'dadır.
import {ortak} from './masa-ortak.js';

export function klipSistemi() {
  const kap = document.getElementById('masa-ic'), yaziTuval = document.getElementById('yazi-tuval');
  let manifest = null, duzen = null, etkin = null, gizleme = 0;
  const videolar = new Map();   // klip adı -> <video>
  const duraklar = new Map();   // görünüm -> <img>
  let acikDurak = null;         // gösterilen durağın görünümü

  const ogeler = () => [...duraklar.values(), ...videolar.values()];
  function yerlestir() {
    const yer = ortak.yer;
    if (!manifest || !yer) return;
    const [x0, y0, x1, y1] = manifest.bolge;   // tam kareye oranlar
    for (const o of ogeler()) {
      Object.assign(o.style, {
        left: `${x0 * yer.tamEn - yer.x}px`, top: `${y0 * yer.tamBoy - yer.y}px`,
        width: `${(x1 - x0) * yer.tamEn}px`, height: `${(y1 - y0) * yer.tamBoy}px`
      });
    }
  }
  ortak.abone.push(yerlestir);

  // Duraklar açık kitabın yazı katmanıyla birlikte belirip solar (açılış ve kapanış geçişi).
  const saydamlik = () => String(ortak.perde);
  ortak.perdeAbone.push(() => { if (acikDurak !== null) duraklar.get(acikDurak).style.opacity = saydamlik(); });

  async function yukle(yeniDuzen) {
    if (duzen === yeniDuzen) return;
    duzen = yeniDuzen;
    for (const o of ogeler()) o.remove();
    videolar.clear(); duraklar.clear(); manifest = null; etkin = null; acikDurak = null;
    let m = null;
    try {
      const y = await fetch(`masa/${yeniDuzen}/donus/donus.json`);
      if (y.ok) m = await y.json();
    } catch { /* klip yok: canlı 3D yaprak ve canlı yazı kullanılır */ }
    if (!m || duzen !== yeniDuzen) return;
    manifest = m;
    const bekle = (m.duraklar ?? []).map(async v => {
      const im = new Image();
      im.className = 'donus-durak';
      im.alt = '';
      im.setAttribute('aria-hidden', 'true');
      im.src = `masa/${yeniDuzen}/donus/durak-${v}.jpg`;
      try { await im.decode(); } catch { return; }   // inmeyen durakta canlı yazı kalır
      if (duzen !== yeniDuzen) return;
      kap.insertBefore(im, kap.querySelector('video.donus-klip') ?? yaziTuval);   // videoların altında
      duraklar.set(v, im);
    });
    // Bütün klipler baştan istenir: hızlı çevirmede klip hazır değil diye canlı yazıya düşülmesin.
    for (const a of m.klipler) { video(adi(a, 1)); video(adi(a, -1)); }
    await Promise.all(bekle);
    yerlestir();
  }

  function video(ad) {
    if (videolar.has(ad)) return videolar.get(ad);
    const v = document.createElement('video');
    v.className = 'donus-klip';
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.disablePictureInPicture = true;
    v.setAttribute('aria-hidden', 'true');
    v.src = `masa/${duzen}/donus/${ad}.mp4`;
    v.addEventListener('error', () => { v.dataset.bozuk = '1'; });
    kap.insertBefore(v, yaziTuval);
    videolar.set(ad, v);
    yerlestir();
    return v;
  }

  const adi = (a, yon) => (yon === 1 ? `${a}` : `${a}-ters`);
  const var_mi = a => manifest?.klipler?.includes(a);
  // Gizlenen video başa sarılır: bir dahaki oynatmada eski son karesi bir an görünmesin.
  const sakla = v => { v.style.opacity = '0'; v.pause(); if (v.currentTime) v.currentTime = 0; };

  return {
    yukle,
    durakHazir: gorunum => duraklar.has(gorunum),
    // gorunum null ise duraklar gizlenir (canlı yazı görünür).
    durak(gorunum) {
      if (acikDurak === gorunum) return;
      if (acikDurak !== null) duraklar.get(acikDurak).style.opacity = '0';
      acikDurak = gorunum;
      if (gorunum !== null) duraklar.get(gorunum).style.opacity = saydamlik();
    },
    // a: çevrilen yaprağın alt görünümü (min(şimdiki, hedef)); yon: 1 ileri, -1 geri.
    hazirMi(a, yon) {
      if (!var_mi(a)) return false;
      const v = video(adi(a, yon));
      return v.readyState >= 3 && !v.dataset.bozuk;
    },
    oynat(a, yon) {
      this.durdur(true);
      const v = video(adi(a, yon));
      clearTimeout(gizleme);
      for (const diger of videolar.values()) if (diger !== v) sakla(diger);
      if (v.currentTime) v.currentTime = 0;
      v.style.opacity = '1';
      etkin = v;
      const o = v.play();
      if (o?.catch) o.catch(() => { v.dataset.bozuk = '1'; });
    },
    suruyor: () => etkin !== null && !etkin.ended && !etkin.dataset.bozuk,
    // Klip bitti veya kesildi. Bittiğinde altta varılan sayfanın durağı çizilir, sonra video kalkar.
    durdur(hemen = false) {
      if (!etkin) return;
      const v = etkin;
      etkin = null;
      clearTimeout(gizleme);
      if (hemen) sakla(v);
      else gizleme = setTimeout(() => sakla(v), 120);
    }
  };
}
