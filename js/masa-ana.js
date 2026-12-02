// Ders masası sayfası: önce hazır resim, 3D hazır olunca boş masa + canlı kitap. Kitabı açınca kitap
// masada açılır: açık kitabın hazır resmi (#acik) ve üstünde canlı yazı katmanı (#yazi-tuval, masa-acik.js).
import {kapla, ekranda} from './masa-kamera.js';
import {PAR_ZOOM} from './gecis-karesi.js';
import {cokgendeMi} from './masa-gecis.js';
import {DINLENME, hedefDurus, yaklas} from './masa-hareket.js';
import {acikGorunum, araGorunum, buyutKaydir, panelPayi, BUYUT} from './masa-gorunum.js';
import {ucBoyutVarMi} from './destek.js';
import {ortalamaFark} from './masa-fark.js';
import {ortak, yerDegisti, duzenDegisti} from './masa-ortak.js';
import {tekSayfaMi} from './durum.js';

const $ = id => document.getElementById(id);
const referans = $('referans'), arka = $('arka'), acikImg = $('acik'), yaziTuval = $('yazi-tuval');
let tuval = $('tuval');

let duzen = null, veri = null, acikVeri = null, masa = null;
let hazirCoz;
ortak.hazir = new Promise(c => { hazirCoz = c; }); // ilk kurulum bitince (true) veya vazgeçilince (false)
let ilkSonuc = false;
let sira = 0; // geç gelen eski yüklemeler yok sayılır
let durus = DINLENME, hedef = DINLENME, kare = null, onceki = null, sonYer = null;
const kitapAcik = () => document.body.classList.contains('acik');
// Ana sayfanın Kitaplık katmanında (?gomulu) çalışıyorsa üst pencereye haber verilir.
const gomulu = parent !== window && new URLSearchParams(location.search).has('gomulu');

// Açılış geçişi: t 0 = kapalı, 1 = açık. Okuyucu (ana.js) 'kitap' olayıyla yönlendirir.
const GECIS_MS = 950, CAPRAZ = 0.965; // açık resim ve yazı katmanı yalnız kitap yerine tam oturunca (son %3) çapraz belirir: önce çift yazı (hayalet) olmasın
const yumusat = p => { const x = Math.min(Math.max(p, 0), 1); return x * x * (3 - 2 * x); };
let t = 0, tHedef = 0;

// Fare ışığı ve kamera sürüklenmesi: imleç hareket edince ışık onu izler, bakış açısı (kırpma) birkaç piksel kayar.
// hx, hy: hedef (-1..1); x, y: yumuşatılmış şimdiki değer. "Hareketi azalt" açıksa ışık ve kamera kımıldamaz.
const par = {x: 0, y: 0, hx: 0, hy: 0, ix: 0.32, iy: 0.22, ihx: 0.32, ihy: 0.22};
const PAR_PX = 64;                      // en çok kayma (px); kapalıyken yakınlık PAR_ZOOM; açıkken ikisi de azalır
const masaIc = document.getElementById('masa-ic');
const gecis = {tx: 0, ty: 0, s: 1};     // iç kabın şimdiki dönüşümü (tıklama isabeti için)
let ayriliyor = false;                   // ana sayfaya dönülüyor: fare izlenmez, masa hızla dinlenme yerine döner
const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isikParilti = document.getElementById('isik-parilti');
const hafifMi = () => document.documentElement.classList.contains('hafif'); // yavaş cihaz: paralaks ve ışık kapalı
if (!azHareket) masaIc.style.transform = `scale(${PAR_ZOOM})`; // paralaks payı için baştan hafif yakın; ilk harekette sıçrama olmasın
function paralaksAdim(gecen) {
  if (azHareket || hafifMi()) return false;
  const e = yumusat(t), pay = PAR_PX * (1 - 0.7 * e), olcek = PAR_ZOOM - (PAR_ZOOM - 1.02) * e;
  const k = 1 - Math.exp(-Math.max(gecen, 0) / 240);
  par.x += (par.hx - par.x) * k; par.y += (par.hy - par.y) * k;
  par.ix += (par.ihx - par.ix) * k; par.iy += (par.ihy - par.iy) * k;
  const konum = `translate3d(${(par.ix * innerWidth).toFixed(1)}px,${(par.iy * innerHeight).toFixed(1)}px,0)`;
  if (isikParilti) isikParilti.style.transform = konum;
  // Bakış açısı: bütün masa katmanları birlikte kayar ve hafif büyür (yalnız dönüşüm: düzen/boyama yok).
  // Kayma, büyümenin sağladığı payı (kenarlarda boşluk görünmesin) aşmaz.
  const pay_x = Math.min(pay, innerWidth * (olcek - 1) * 0.46), pay_y = Math.min(pay * 0.7, innerHeight * (olcek - 1) * 0.46);
  gecis.tx = -par.x * pay_x; gecis.ty = -par.y * pay_y; gecis.s = olcek;
  masaIc.style.transform = `translate3d(${gecis.tx.toFixed(1)}px,${gecis.ty.toFixed(1)}px,0) scale(${olcek.toFixed(4)})`;
  return Math.abs(par.hx - par.x) > 1e-3 || Math.abs(par.hy - par.y) > 1e-3 || Math.abs(par.ihx - par.ix) > 1e-3 || Math.abs(par.ihy - par.iy) > 1e-3;
}

// Kapalıyken kitap odakta; açıkken iki sayfa (telefonda tek sayfa) ekranı %90 doldurur; arası yumuşak geçiş.
function gorunumHesapla() {
  const kapali = {odak: veri.odak, buyutme: 1};
  if (!acikVeri || t <= 0) return kapali;
  const tek = tekSayfaMi(innerWidth, innerHeight); // okuyucuyla (ana.js) aynı ölçüt: tek sayfada sağ yarı görünür
  const acik = acikGorunum(acikVeri, innerWidth, innerHeight, tek, {sol: panelPayi(innerWidth, tek), ...ustAltPay()});
  if (t >= 1 && ortak.buyut.acik) return buyutulmus(acik, tek);
  return araGorunum(kapali, acik, yumusat(t));
}

// "Büyüt": açık görünümün BUYUT katı; kullanıcının kaydırması kitabın kutusunda sınırlanır ve geri yazılır.
function buyutulmus(acik, tek) {
  const resim = veri.resim, taban = Math.max(innerWidth / resim.en, innerHeight / resim.boy);
  const g = {odak: acik.odak, buyutme: acik.buyutme * BUYUT}, olcek = taban * g.buyutme;
  const {x, y} = ortak.buyut.kayma;
  const s = buyutKaydir(g, x, y, tek ? acikVeri.sagYari : acikVeri.yayilma, olcek, [innerWidth / 2, innerHeight / 2]);
  ortak.buyut.kayma = {x: (g.odak[0] - s.odak[0]) * olcek, y: (g.odak[1] - s.odak[1]) * olcek};
  return s;
}

// Okuyucunun menüsü (üstte) ile araç çubuğu ve düğmeleri (altta) kitabın üstüne binmesin: ölçülür.
function ustAltPay() {
  const ust = document.querySelector('.ust')?.getBoundingClientRect().bottom ?? 0;
  const altlar = ['arac', 'ac'].map(id => $(id)).concat(document.querySelector('.alt')).filter(Boolean)
    .filter(e => e.offsetParent !== null).map(e => e.getBoundingClientRect().top);
  const alt = altlar.length ? innerHeight - Math.min(...altlar) : 0;
  return {ust: ust + 8, alt: alt + 8};
}

function uygula() {
  if (!masa) return;
  masa.durus(durus);
  masa.acilis(yumusat(t));
  masa.ciz();
}
function uyandir() {
  if (masa && kare === null) kare = requestAnimationFrame(dongu);
}

const duzenSec = () => (innerWidth / innerHeight < 1 ? 'dikey' : 'yatay');
// 3D desteği bir kez denenir; deneme bağlamı hemen bırakılır (tarayıcı açık bağlam sayısını sınırlar).
let ucSonucu = null;
function uc3b() {
  if (ucSonucu !== null) return ucSonucu;
  let deneme;
  ucSonucu = ucBoyutVarMi(() => (deneme = document.createElement('canvas')),
    matchMedia('(prefers-reduced-motion: reduce)').matches);
  deneme?.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
  return ucSonucu;
}
// Ölçüler henüz bilinmiyorken resim ekranı kendi kendine kaplar (masa.css .serbest).
function serbest(img) {
  img.removeAttribute('style');
  img.classList.add('serbest');
}

async function resimYukle(img, src) {
  img.src = src;
  await img.decode();
  return img;
}
async function jsonYukle(src) {
  const y = await fetch(src);
  if (!y.ok) throw new Error(`${src}: ${y.status}`);
  return y.json();
}

function yerlestir() {
  if (!veri) return;
  const g = gorunumHesapla();
  const yer = kapla(veri.resim, innerWidth, innerHeight, g.odak, g.buyutme);
  sonYer = ortak.yer = yer;
  ortak.en = innerWidth; ortak.boy = innerHeight;
  for (const img of [referans, arka, acikImg]) {
    img.classList.remove('serbest');
    Object.assign(img.style, {width: `${yer.tamEn}px`, height: `${yer.tamBoy}px`, left: `${-yer.x}px`, top: `${-yer.y}px`});
  }
  if (masa) { masa.yerlestir(yer, innerWidth, innerHeight); uygula(); }
  yerDegisti();
  karsilastirma?.yerlestir(yer);
}

// Hangi katman görünür: kapalıyken resim + canlı kitap; açıkken açık resim + yazı katmanı;
// geçişte kapak devrilir, son kısmında açık resim ve yazı katmanı çapraz belirir.
function katmanlar() {
  const uc = masa !== null && acikVeri !== null;
  const e = yumusat(t), a = yumusat((e - CAPRAZ) / (1 - CAPRAZ)), tamAcik = uc && t >= 1;
  acikImg.hidden = yaziTuval.hidden = !uc || t <= 0;
  arka.hidden = tuval.hidden = !uc || tamAcik;
  referans.hidden = uc;
  acikImg.style.opacity = String(a);
  tuval.style.opacity = String(1 - a);
  ortak.sahne?.perde(a);
}

ortak.yenile = () => { if (veri) yerlestir(); };
// Okuyucu, açılış/kapanıştan hemen önce hangi sayfaların yazısının kitapla birlikte durması gerektiğini bildirir.
let sayfaYazilari = null;
ortak.sayfaYazisi = (sag, sol) => { sayfaYazilari = [sag, sol]; masa?.sayfaYazisi(sag, sol); };

// Canlı sahneyi kaldırır; ekranda hazır resim kalır.
function yalnizResim() {
  if (kare !== null) cancelAnimationFrame(kare);
  kare = onceki = null;
  referans.hidden = !referans.getAttribute('src');
  referans.classList.remove('ustte');
  referans.style.clipPath = '';
  arka.hidden = true;
  tuval.hidden = true;
  acikImg.hidden = yaziTuval.hidden = true;
  if (masa) {
    tuval.dataset.birakildi = '1'; // bilerek bırakılıyor: kayıp olayı yok sayılsın
    masa.yokEt();
    masa = null;
  }
}

async function kur() {
  const benim = ++sira, yeni = duzenSec(), kok = `masa/${yeni}/`;
  duzen = yeni;
  durus = hedef = DINLENME;
  const resim = `${kok}referans.jpg`;
  // İlk açılışta hazır resim hiçbir şey beklemez, indikçe görünür.
  if (!referans.getAttribute('src')) {
    serbest(referans);
    referans.src = resim;
    referans.hidden = false;
  }
  try {
    const sahneSozu = jsonYukle(`${kok}sahne.json`);
    sahneSozu.catch(() => {}); // aşağıda beklenecek; erken hata "yakalanmadı" sayılmasın
    // Yeni düzenin resmi hazır olana dek eski sahne durur; sonra tümü birden değişir.
    await resimYukle(new Image(), resim);
    if (benim !== sira) return;
    veri = acikVeri = null;
    // Aynı resim zaten yerindeyse (ana sayfadan gelindi) çerçevesi bozulmaz; yoksa görüntü bir an sıçrar.
    if (referans.getAttribute('src') !== resim) { serbest(referans); referans.src = resim; }
    await referans.decode();
    if (benim !== sira) return;
    yalnizResim();
    const sahne = await sahneSozu;
    if (benim !== sira) return;
    veri = sahne;
    yerlestir();
    if (!uc3b()) return ilkSonucuBildir(false);

    const [kitap, doku, yaldiz, bos, acikSozu, acikResmi, {masaSahnesi}] = await Promise.all([
      jsonYukle(`${kok}kitap.json`),
      resimYukle(new Image(), `${kok}doku.jpg`),
      resimYukle(new Image(), `${kok}yaldiz.jpg`),
      resimYukle(new Image(), `${kok}arka.jpg`),
      jsonYukle(`${kok}acik.json`),
      resimYukle(new Image(), `${kok}acik.jpg`),
      import('./masa3d.js')
    ]);
    if (benim !== sira) return;
    // Bağlamı kaybolmuş bir tuval yeniden kullanılamaz; her kurulumda taze tuval.
    const taze = tuval.cloneNode();
    delete taze.dataset.birakildi;
    tuval.replaceWith(taze);
    tuval = taze;
    taze.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      if (taze !== tuval || taze.dataset.birakildi) return; // eski veya bilerek bırakılan bağlam
      sira++;
      yalnizResim();
      dispatchEvent(new Event('masa-kayip')); // okuyucu (ana.js) yazı görünümüne geçer; masasız açık kitap olmaz
    });
    masa = masaSahnesi(tuval, {sahne, kitap, doku, yaldiz, acik: acikSozu});
    if (sayfaYazilari) masa.sayfaYazisi(...sayfaYazilari);
    arka.src = bos.src;
    await arka.decode();
    if (benim !== sira) return;
    serbest(acikImg);
    acikImg.src = acikResmi.src;
    await acikImg.decode();
    if (benim !== sira) return;
    acikVeri = acikSozu;
    ortak.veri = sahne; ortak.acik = acikSozu; ortak.duzen = yeni;
    // Kitap açıkken (bağlantıyla gelindi veya ekran döndü) masa doğrudan açık durumda kurulur.
    t = tHedef = kitapAcik() ? 1 : 0;
    katmanlar();
    yerlestir();
    duzenDegisti();
    ilkSonucuBildir(true);
  } catch (hata) {
    console.warn('Canlı masa açılamadı:', hata);
    if (benim === sira) { yalnizResim(); ilkSonucuBildir(false); }
  }
}
// İlk kurulumun sonucu okuyucuya (ana.js) bir kez bildirilir; sonraki düzen değişimlerinde duzenDegisti() çalışır.
function ilkSonucuBildir(tamam) {
  if (ilkSonuc) return;
  ilkSonuc = true;
  hazirCoz(tamam);
  dispatchEvent(new Event('masa-hazir'));
  if (gomulu) parent.postMessage({vip: 'masa-hazir', tamam}, location.origin);
}

function dongu(zaman) {
  if (!masa) { kare = onceki = null; return; }
  const gecen = onceki === null ? 16 : Math.min(zaman - onceki, 50);
  onceki = zaman;
  const adim = yaklas(durus, hedef, ayriliyor ? gecen * 3 : gecen);
  const durusDegisti = Object.keys(DINLENME).some(k => Math.abs(adim.durus[k] - durus[k]) > 1e-5);
  durus = adim.durus;
  const dt = gecen / GECIS_MS;
  const eskiT = t;
  t = tHedef > t ? Math.min(tHedef, t + dt) : Math.max(tHedef, t - dt);
  const kayiyor = paralaksAdim(ayriliyor ? gecen * 3 : gecen);
  if (t !== eskiT) { katmanlar(); yerlestir(); }
  else if (durusDegisti) uygula();   // yalnız eğim/parlama değiştiyse canlı kitap yeniden çizilir (paralaks yalnız CSS dönüşümüdür)
  if (adim.bitti && t === tHedef && !kayiyor) { kare = onceki = null; karsilastirma?.olc(); }
  else kare = requestAnimationFrame(dongu);
}

// Okuyucu (ana.js) kitabı açtı/kapattı. aninda: bağlantıyla gelindi veya hareket yok, geçiş oynamaz.
addEventListener('kitap', ({detail: {acik, aninda}}) => {
  hedef = DINLENME;
  tHedef = acik ? 1 : 0;
  if (aninda || !masa || !acikVeri) t = tHedef;
  katmanlar();
  yerlestir();
  uyandir();
});

// ?karsilastir: solda hazır resim, sağda canlı kitap; köşede dinlenirkenki renk farkı.
function karsilastirmaKur() {
  const surgu = document.createElement('input');
  surgu.type = 'range'; surgu.min = 0; surgu.max = 100; surgu.value = 50; surgu.className = 'surgu';
  surgu.setAttribute('aria-label', 'Hazır resim ile canlı kitap arasındaki sınır');
  const cizgi = document.createElement('div');
  cizgi.className = 'sinir';
  const bilgi = document.createElement('output');
  bilgi.className = 'bilgi';
  bilgi.textContent = 'sol: hazır resim · sağ: canlı kitap';
  document.body.append(cizgi, surgu, bilgi);
  let yer = null;

  function kirp() {
    if (!yer) return;
    const x = (surgu.value / 100) * innerWidth;
    cizgi.style.left = `${x}px`;
    if (!masa) return;
    referans.hidden = false;
    referans.classList.add('ustte');
    referans.style.clipPath = `inset(0 ${Math.max(0, yer.tamEn - yer.x - x)}px 0 0)`;
  }
  // Yalnız kitabın kapladığı pikseller karşılaştırılır.
  function olc() {
    if (!masa || arka.hidden || durus.parlama !== 0 || kitapAcik() || !yer) return;
    const g = innerWidth, y = innerHeight;
    const t = document.createElement('canvas');
    t.width = g; t.height = y;
    const c = t.getContext('2d', {willReadFrequently: true});
    const al = () => c.getImageData(0, 0, g, y).data;
    masa.ciz();
    c.drawImage(tuval, 0, 0, g, y);
    const kitapAlani = al();
    c.drawImage(arka, -yer.x, -yer.y, yer.tamEn, yer.tamBoy);
    c.drawImage(tuval, 0, 0, g, y);
    const canli = al();
    c.drawImage(referans, -yer.x, -yer.y, yer.tamEn, yer.tamBoy);
    const hazir = al();
    let n = 0;
    for (let i = 0; i < kitapAlani.length; i += 4) {
      if (kitapAlani[i + 3] < 250) continue;
      for (let k = 0; k < 4; k++) { canli[n + k] = canli[i + k]; hazir[n + k] = hazir[i + k]; }
      n += 4;
    }
    const fark = ortalamaFark(canli.subarray(0, n), hazir.subarray(0, n));
    bilgi.textContent = `sol: hazır resim · sağ: canlı kitap · fark: ${fark.toFixed(1)} / 255`;
    bilgi.dataset.fark = fark.toFixed(2);
    bilgi.dataset.piksel = n / 4;
  }
  surgu.addEventListener('input', kirp);
  return {
    yerlestir(yeni) { yer = yeni; kirp(); olc(); },
    olc, kirp
  };
}
function yonel(isaretci) {
  hedef = hedefDurus(kitapAcik() ? null : isaretci);
  par.hx = isaretci?.x ?? 0; par.hy = isaretci?.y ?? 0;
  par.ihx = isaretci ? (isaretci.x + 1) / 2 : 0.32; par.ihy = isaretci ? (isaretci.y + 1) / 2 : 0.22;
  if (masa && kare === null) kare = requestAnimationFrame(dongu);
}

const hareket = e => {
  if (ayriliyor || e.target.closest?.('.surgu')) return; // sürgüyü çekerken kitap eğilmesin
  yonel({x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1});
};
const birak = () => yonel(null);
addEventListener('masa-ayril', () => { ayriliyor = true; birak(); });
addEventListener('pageshow', e => { if (e.persisted) ayriliyor = false; });
// Masadaki kitaba dokunmak "Kitabı aç" ile aynıdır (3D yoksa yazı görünümünü açar).
function kitapUstunde(e) {
  if (!veri || !sonYer || kitapAcik() || e.target.closest?.('button, a, input, dialog, .ust')) return false;
  const cx = innerWidth / 2, cy = innerHeight / 2; // iç kabın dönüşümü (kayma + büyüme) geri alınır
  const p = [cx + (e.clientX - cx - gecis.tx) / gecis.s, cy + (e.clientY - cy - gecis.ty) / gecis.s];
  return cokgendeMi(p, veri.koseler.map(k => ekranda(k.piksel, sonYer)));
}
let basma = null;
addEventListener('pointerdown', e => { basma = kitapUstunde(e) ? [e.clientX, e.clientY] : null; });
addEventListener('pointerup', e => {
  if (basma && kitapUstunde(e) && Math.hypot(e.clientX - basma[0], e.clientY - basma[1]) < 10) $('ac').click();
  basma = null;
});
addEventListener('pointermove', e => { document.body.style.cursor = kitapUstunde(e) ? 'pointer' : ''; });
addEventListener('pointermove', hareket);
addEventListener('pointerdown', hareket);
addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') birak(); });
addEventListener('pointercancel', birak);
addEventListener('blur', birak);
document.documentElement.addEventListener('pointerleave', birak);
// Önce eldeki sahne yeni pencereye oturtulur (yükleme sürerken de bozuk görünmesin), sonra gerekirse düzen değişir.
addEventListener('resize', () => { yerlestir(); if (duzenSec() !== duzen) kur(); });

const karsilastirma = new URLSearchParams(location.search).has('karsilastir') ? karsilastirmaKur() : null;

window.__masa = {
  hazir: () => masa !== null && !arka.hidden,
  durumAyarla(d) { durus = hedef = d; masa?.durus(d); masa?.ciz(); },
  // Denetim için: geçişi x (0..1) noktasında dondurur.
  gecisAyarla(x) { t = tHedef = x; katmanlar(); yerlestir(); },
  // Denetim için: imleç (-1..1) hedefini verip paralaksı tam oturtur, dönüşümü döndürür.
  paralaksDene(x, y) { yonel({x, y}); paralaksAdim(100000); return masaIc.style.transform; }
};

kur();

// Gömülü kullanımda: kitap kapalıyken Esc katmanı kapatır (açıkken önce kitabı kapatır; bu dinleyici ana.js'ten önce çalışır).
if (gomulu) addEventListener('keydown', e => { if (e.key === 'Escape' && !kitapAcik()) parent.postMessage({vip: 'kapat'}, location.origin); });
