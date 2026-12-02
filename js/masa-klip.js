// Sayfa çevirme klipleri ve duran sayfa: Blender'da yazılı sayfalar, gerçek ışık ve gölgeyle önceden çizilmiş.
// Çevirmede video oynar (kod çözme donanımdadır; zayıf cihazda bile akıcıdır). Sayfa dururken de bir videonun
// durmuş ilk karesi gösterilir: tarayıcı videoyu ve resmi farklı keskinlikte ölçekler; resimden videoya geçilse
// yazı bir anda keskinleşip yumuşardı. Video henüz inmediyse durak resmi (durak-<görünüm>.jpg) gösterilir.
// Klip yoksa veya hazır değilse ana.js canlı 3D yaprağa döner. Dosyaların listesi ve yeri masa/<düzen>/donus/donus.json'dadır.
import {ortak} from './masa-ortak.js';
import {durakKlibi} from './klip-secim.js';

// degisti: bir video inip duran sayfa için kullanılabilir olunca çağrılır.
export function klipSistemi(degisti = () => {}) {
  const kap = document.getElementById('masa-ic'), yaziTuval = document.getElementById('yazi-tuval');
  let manifest = null, duzen = null, etkin = null;
  let duran = null;             // duran sayfayı gösteren öğe (video veya resim)
  const videolar = new Map();   // klip adı -> <video>
  const duraklar = new Map();   // görünüm -> <img>
  const bekleyen = new Map();   // öğe -> gizleme zamanlayıcısı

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

  // Duran sayfa açık kitabın yazı katmanıyla birlikte belirip solar (açılış ve kapanış geçişi).
  const saydamlik = () => String(ortak.perde);
  ortak.perdeAbone.push(() => { if (duran) duran.style.opacity = saydamlik(); });

  const iptal = o => { clearTimeout(bekleyen.get(o)); bekleyen.delete(o); };
  // Öğe anında kalkar. Video, ekrandan kalktıktan SONRA başa sarılır: önce sarılırsa önceki sayfa bir an görünür.
  function sakla(o) {
    iptal(o);
    o.style.opacity = '0';
    o.style.zIndex = '';
    if (!o.pause) return;
    o.pause();
    if (o.currentTime) bekleyen.set(o, setTimeout(() => { bekleyen.delete(o); o.currentTime = 0; }, 250));
  }
  function sonraSakla(o, ms) { iptal(o); bekleyen.set(o, setTimeout(() => sakla(o), ms)); }
  // Gösterilmek veya oynatılmak üzere: bekleyen gizleme iptal, video baştan.
  function hazirla(o) {
    iptal(o);
    if (!o.pause) return;
    o.pause();
    if (o.currentTime) o.currentTime = 0;
  }

  async function yukle(yeniDuzen) {
    if (duzen === yeniDuzen) return;
    duzen = yeniDuzen;
    for (const o of ogeler()) { iptal(o); o.remove(); }
    videolar.clear(); duraklar.clear(); manifest = null; etkin = null; duran = null;
    let m = null;
    try {
      const y = await fetch(`masa/${yeniDuzen}/donus/donus.json`);
      if (y.ok) m = await y.json();
    } catch { /* klip yok: canlı 3D yaprak ve canlı yazı kullanılır */ }
    if (!m || duzen !== yeniDuzen) return;
    manifest = m;
    const resimler = (m.duraklar ?? []).map(async v => {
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
    await Promise.all(resimler);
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
    v.addEventListener('loadeddata', () => degisti());
    kap.insertBefore(v, yaziTuval);
    videolar.set(ad, v);
    yerlestir();
    return v;
  }

  const adi = (a, yon) => (yon === 1 ? `${a}` : `${a}-ters`);
  const var_mi = a => manifest?.klipler?.includes(a);
  function duranOge(gorunum) {
    const ad = durakKlibi(gorunum, manifest?.klipler ?? []);
    const v = ad === null ? null : videolar.get(ad);
    return v && v.readyState >= 2 && !v.dataset.bozuk ? v : duraklar.get(gorunum);
  }

  return {
    yukle,
    durakHazir: gorunum => !!duranOge(gorunum),
    // gorunum null ise duran sayfa gizlenir (canlı yazı görünür).
    durak(gorunum) {
      const yeni = gorunum === null ? null : duranOge(gorunum) ?? null;
      if (yeni === duran) return;
      const eski = duran;
      duran = yeni;
      if (yeni) { hazirla(yeni); yeni.style.zIndex = ''; yeni.style.opacity = saydamlik(); }
      if (eski) sakla(eski);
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
      hazirla(v);
      for (const diger of videolar.values()) if (diger !== v && diger !== duran) sakla(diger);
      v.style.zIndex = '1';   // oynayan klip duran sayfanın üstünde
      v.style.opacity = '1';
      etkin = v;
      const o = v.play();
      if (o?.catch) o.catch(() => { v.dataset.bozuk = '1'; });
      // İleri çevirmede duran sayfa zaten bu videodur. Başka bir öğeyse klip ilk karesini çizene kadar altta kalır.
      if (duran && duran !== v) sonraSakla(duran, 150);
      duran = null;
    },
    suruyor: () => etkin !== null && !etkin.ended && !etkin.dataset.bozuk,
    // Klip bitti veya kesildi. Bittiğinde altta varılan sayfanın duran karesi çizilir, sonra klip kalkar.
    durdur(hemen = false) {
      if (!etkin) return;
      const v = etkin;
      etkin = null;
      if (hemen) sakla(v);
      else sonraSakla(v, 120);
    }
  };
}
