// Ana sayfadaki Kitaplık bağlantıları: kart olduğu yerden büyüyüp ders masasının ilk karesine birebir oturur ve
// masa sayfası (masa.html) o anda açılır. Arada geçiş ekranı yoktur. Dönüşte (html.donus) masa küçülüp karta girer.
// Masa ayrı bir sayfadır (içine gömülü değil): bu sayfa ve masa aynı anda çalışıp birbirini yavaşlatmaz.
import {masaIlkKaresi, dolduranKare, donusum, kirpma, gecisBitince, PAR_ZOOM} from './gecis-karesi.js';

const kok = document.documentElement;
const kart = document.querySelector('.kitaplik-kart');
const gecis = document.getElementById('gecis'), resim = document.getElementById('gecis-resim');
const hareketsiz = matchMedia('(prefers-reduced-motion: reduce)').matches;
let acik = false, altYazi = null;

const duzenSec = () => (innerWidth / innerHeight < 1 ? 'dikey' : 'yatay'); // masa-ana.js ile aynı ölçüt
const sahneler = new Map();
function sahne(duzen) {
  if (!sahneler.has(duzen)) {
    const s = fetch(`masa/${duzen}/sahne.json`).then(y => { if (!y.ok) throw new Error(`${y.status}`); return y.json(); });
    s.catch(() => sahneler.delete(duzen));
    sahneler.set(duzen, s);
  }
  return sahneler.get(duzen);
}
if (!hareketsiz) sahne(duzenSec()).catch(() => {});

const kutuOku = r => ({left: r.left, top: r.top, width: r.width, height: r.height});
const yerles = (el, k) => Object.assign(el.style, {left: `${k.left}px`, top: `${k.top}px`, width: `${k.width}px`, height: `${k.height}px`});

// Karenin ana sayfadaki yeri: kart ekrandaysa kartın kendisi, değilse ekranın ortasında küçük bir kare.
function kartYeri(oran) {
  const r = kart.getBoundingClientRect();
  if (r.width > 0 && r.bottom > 80 && r.top < innerHeight - 80) {
    const ic = kart.querySelector('img').getBoundingClientRect(); // kaydırma kayması dahil
    return {kutu: kutuOku(r), resimKutusu: dolduranKare(ic, oran), gorunur: true};
  }
  const width = Math.min(innerWidth * 0.4, 420), height = width * 0.62;
  const kutu = {left: (innerWidth - width) / 2, top: (innerHeight - height) / 2, width, height};
  return {kutu, resimKutusu: dolduranKare(kutu, oran), gorunur: false};
}

// Kartın alt yazısı büyürken solar, küçülürken geri gelir.
function altYaziKoy(yer) {
  altYazi?.remove(); altYazi = null;
  const asil = kart.querySelector('.kitaplik-alt');
  if (!yer.gorunur || !asil) return;
  altYazi = document.createElement('span');
  altYazi.className = 'gecis-yazi';
  yerles(altYazi, yer.kutu);
  altYazi.append(asil.cloneNode(true));
  gecis.append(altYazi);
}

// Katmanın iki hâli. dolu: masa ekranı kaplar. kartta: yalnız kartın yeri görünür.
function dolu() {
  gecis.style.clipPath = 'inset(0px 0px 0px 0px round 0px)';
  resim.style.transform = 'translate(0px,0px) scale(1)';
  gecis.classList.add('dolu');
}
function kartta(yer, taban) {
  gecis.style.clipPath = kirpma(yer.kutu, gecis.clientWidth, gecis.clientHeight, 22);
  resim.style.transform = donusum(taban, yer.resimKutusu);
  gecis.classList.remove('dolu');
}
function aninda(is) {
  gecis.classList.add('aninda');
  is();
  void gecis.offsetWidth;                       // başlangıç hâli çizilsin, sonra hareket başlasın
  gecis.classList.remove('aninda');
}
function sifirla() {
  gecis.hidden = true;
  gecis.classList.remove('dolu');
  gecis.removeAttribute('style');
  altYazi?.remove(); altYazi = null;
}

async function git() {
  if (acik) return;
  acik = true;
  if (hareketsiz || !kart) { location.href = 'masa.html'; return; }
  const duzen = duzenSec();
  let s;
  try {
    s = await sahne(duzen);
    resim.src = `masa/${duzen}/referans.jpg`;
    await resim.decode();
  } catch { location.href = 'masa.html'; return; }
  document.body.classList.add('kitaplik-acik'); // kaydırma çubuğu kalkar; ölçüler bundan sonra alınır
  const en = innerWidth, boy = innerHeight;
  const {ekran} = masaIlkKaresi(s, en, boy);
  gecis.hidden = false;
  const bas = kartYeri(ekran.width / ekran.height);
  yerles(resim, ekran);
  altYaziKoy(bas);
  aninda(() => { kartta(bas, ekran); if (!bas.gorunur) gecis.style.opacity = '0'; });
  gecis.style.opacity = '1';
  gecisBitince(resim, () => {
    try { sessionStorage.setItem('vip-gelis', JSON.stringify({duzen, resim: s.resim, odak: s.odak, zoom: PAR_ZOOM})); } catch { /* masa kendi kurulumunu yapar */ }
    location.href = 'masa.html';
  });
  dolu();
}

// Masadan "Ana sayfa" ile dönüş: katman (index.html'deki betik) masayı ilk boyamada ekranda tutar; sayfa kartın
// yerine kaydıktan sonra masa küçülerek karta girer.
function donusOynat() {
  if (gecis.hidden || hareketsiz || !kart) { sifirla(); kok.classList.remove('donus'); return; }
  let basladi = false;
  const basla = () => {
    if (basladi) return;
    basladi = true;
    kart.style.transition = 'none';
    kart.classList.add('gorundu');              // kart süzülerek belirmez; küçülen kare hemen yerine oturur
    kok.classList.remove('donus');              // kaydırma çubuğu geri gelir; ölçüler bundan sonra alınır
    const taban = kutuOku({left: parseFloat(resim.style.left), top: parseFloat(resim.style.top), width: parseFloat(resim.style.width), height: parseFloat(resim.style.height)});
    const son = kartYeri(taban.width / taban.height);
    altYaziKoy(son);
    aninda(dolu);
    gecisBitince(resim, () => { sifirla(); kart.style.transition = ''; });
    kartta(son, taban);
    if (!son.gorunur) gecis.style.opacity = '0';
  };
  const hazirla = () => setTimeout(basla, 450);
  if (document.readyState === 'complete') hazirla(); else addEventListener('load', hazirla, {once: true});
  setTimeout(basla, 5000);                      // yükleme takılsa da sayfa açılsın
}
if (kok.classList.contains('donus')) donusOynat();

// Geri tuşuyla dönülürse (sayfa önbellekten gelir) her şey sessizce sıfırlanır.
addEventListener('pageshow', e => {
  if (!e.persisted) return;
  acik = false;
  sifirla();
  kok.classList.remove('donus');
  document.body.classList.remove('kitaplik-acik');
});

for (const a of document.querySelectorAll('[data-kitaplik]')) {
  a.addEventListener('click', e => { e.preventDefault(); git(); });
}

// Masa sayfasını önceden indir (görüntüler ve kodlar); tıklayınca hemen açılsın.
if (!navigator.connection?.saveData) {
  setTimeout(() => {
    const duzen = duzenSec();
    for (const yol of ['masa.html', 'masa.css', 'js/masa-ana.js', 'js/ana.js', 'js/masa-sayfa.js', 'js/masa3d.js', 'js/masa-acik.js',
      `masa/${duzen}/referans.jpg`, `masa/${duzen}/arka.jpg`, `masa/${duzen}/acik.jpg`, `masa/${duzen}/doku.jpg`,
      `masa/${duzen}/sahne.json`, `masa/${duzen}/acik.json`, `masa/${duzen}/kitap.json`]) {
      const l = document.createElement('link');
      l.rel = 'prefetch'; l.href = yol;
      document.head.append(l);
    }
  }, 3000);
}
