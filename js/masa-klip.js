// Sayfa çevirme klipleri: Blender'da yazılı sayfalar, gerçek ışık ve gölgeyle önceden çizilmiş kısa videolar.
// Çevirme sırasında ekran kartına canlı 3D çizdirmek yerine video oynatılır (video kod çözme donanımdadır; zayıf cihazda bile akıcıdır).
// Klip yoksa veya hazır değilse ana.js canlı 3D yaprağa döner. Kliplerin yeri ve sayısı masa/<düzen>/donus/donus.json'dadır.
import {ortak} from './masa-ortak.js';

export function klipSistemi() {
  const kap = document.getElementById('masa-ic'), yaziTuval = document.getElementById('yazi-tuval');
  let manifest = null, duzen = null, etkin = null, gizleme = 0;
  const videolar = new Map();   // klip adı -> <video>

  function yerlestir() {
    const yer = ortak.yer, resim = ortak.veri?.resim;
    if (!manifest || !yer || !resim) return;
    const [x0, y0, x1, y1] = manifest.bolge;   // tam kareye oranlar
    for (const v of videolar.values()) {
      Object.assign(v.style, {
        left: `${x0 * yer.tamEn - yer.x}px`, top: `${y0 * yer.tamBoy - yer.y}px`,
        width: `${(x1 - x0) * yer.tamEn}px`, height: `${(y1 - y0) * yer.tamBoy}px`
      });
    }
  }
  ortak.abone.push(yerlestir);

  async function yukle(yeniDuzen) {
    if (duzen === yeniDuzen) return;
    duzen = yeniDuzen;
    for (const v of videolar.values()) v.remove();
    videolar.clear(); manifest = null; etkin = null;
    try {
      const y = await fetch(`masa/${yeniDuzen}/donus/donus.json`);
      if (y.ok) manifest = await y.json();
    } catch { /* klip yok: canlı 3D yaprak kullanılır */ }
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

  return {
    yukle,
    // Görünüm değişince komşu kliplerin (ileri ve geri) önceden yüklenmesi: ilk çevirmede bekleme olmasın.
    hazirla(gorunum, toplam) {
      if (!manifest) return;
      if (gorunum < toplam - 1 && var_mi(gorunum)) video(adi(gorunum, 1));
      if (gorunum > 0 && var_mi(gorunum - 1)) video(adi(gorunum - 1, -1));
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
      v.currentTime = 0;
      v.style.opacity = '1';
      yaziTuval.style.visibility = 'hidden';   // klipte yazılar zaten var; canlı yazı katmanı gizlenir
      etkin = v;
      const o = v.play();
      if (o?.catch) o.catch(() => { v.dataset.bozuk = '1'; });
    },
    suruyor: () => etkin !== null && !etkin.ended && !etkin.dataset.bozuk,
    // Klip bitti veya kesildi: canlı yazı katmanı geri gelir, video yumuşakça solar.
    durdur(hemen = false) {
      if (!etkin) return;
      const v = etkin;
      etkin = null;
      clearTimeout(gizleme);
      yaziTuval.style.visibility = '';
      if (hemen) { v.style.opacity = '0'; v.pause(); }
      else gizleme = setTimeout(() => { v.style.opacity = '0'; v.pause(); }, 90);
    }
  };
}
