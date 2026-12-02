// Ana sayfadaki Kitaplık bağlantıları (Daylight tarzı kare geçişi):
// Kitaplık kartı olduğu yerden büyüyüp ekranı doldurur, lacivert yüzey ve logo gelir, sonra masa sayfası (masa.html) açılır.
// Masadan dönüşte (html.donus) tersi oynar: lacivert yüzey solar, ekranı dolduran kare kartın yerine küçülür.
// Masa ayrı bir sayfadır (içine gömülü değil): bu sayfa ve masa aynı anda çalışıp birbirini yavaşlatmaz.
const katman = document.getElementById('kitaplik');
const kok = document.documentElement;
const kart = document.querySelector('.kitaplik-kart');
const hareketsiz = matchMedia('(prefers-reduced-motion: reduce)').matches;
let acik = false, klon = null;

// Karenin çıkış/varış yeri: kart ekrandaysa kartın kendisi, değilse ekranın ortasında küçük bir kare.
function kareYeri() {
  const r = kart?.getBoundingClientRect();
  if (r && r.width > 0 && r.bottom > 80 && r.top < innerHeight - 80) return {top: r.top, left: r.left, width: r.width, height: r.height, radius: 22};
  const w = Math.min(innerWidth * 0.4, 420), h = w * 0.62;
  return {top: (innerHeight - h) / 2, left: (innerWidth - w) / 2, width: w, height: h, radius: 22};
}
const tamYer = () => ({top: 0, left: 0, width: innerWidth, height: innerHeight, radius: 0});
function yerle(el, y) {
  Object.assign(el.style, {top: `${y.top}px`, left: `${y.left}px`, width: `${y.width}px`, height: `${y.height}px`, borderRadius: `${y.radius}px`});
}
function klonla(y) {
  if (!kart) return null;
  const k = kart.cloneNode(true);
  for (const a of ['href', 'data-kitaplik', 'aria-label', 'id']) k.removeAttribute(a);
  k.setAttribute('aria-hidden', 'true');
  k.classList.remove('gel', 'gorundu');
  k.classList.add('kitaplik-klon');
  const im = k.querySelector('img');
  if (im) { im.style.transform = ''; im.removeAttribute('loading'); }
  yerle(k, y);
  document.body.append(k);
  return k;
}
function klonuKaldir() { klon?.remove(); klon = null; }

function git() {
  if (acik) return;
  acik = true;
  katman.removeAttribute('inert');
  document.body.classList.add('kitaplik-acik');
  if (hareketsiz || !kart) { katman.classList.add('acik'); location.href = 'masa.html?gel'; return; }
  klon = klonla(kareYeri());
  void klon.offsetWidth;                      // başlangıç yeri çizilsin, sonra büyüsün
  klon.classList.add('buyuyor');
  yerle(klon, tamYer());
  setTimeout(() => katman.classList.add('acik'), 620);   // kare dolmaya yakınken lacivert yüzey ve logo gelir
  setTimeout(() => { location.href = 'masa.html?gel'; }, 1500);
}

// Masadan "Ana sayfa" ile dönüş: perde (html.donus) tam ekran durur; kart yerine oturunca kare küçülerek yerine girer.
function donusOynat() {
  if (hareketsiz || !kart) { kok.classList.remove('donus'); return; }
  klon = klonla(tamYer());
  klon.classList.add('buyuyor');
  let basladi = false;
  const basla = () => {
    if (basladi) return;
    basladi = true;
    const hedef = kareYeri();                 // sayfa kartın yerine kaydıktan sonra ölçülür
    kok.classList.remove('donus');            // lacivert yüzey solar
    yerle(klon, hedef);                       // kare kartın yerine küçülür
    setTimeout(() => klon?.classList.remove('buyuyor'), 800);
    setTimeout(klonuKaldir, 1250);
  };
  const hazirla = () => setTimeout(basla, 450);
  if (document.readyState === 'complete') hazirla(); else addEventListener('load', hazirla, {once: true});
  setTimeout(basla, 5000);                    // yükleme takılsa da perde açılsın
}
if (kok.classList.contains('donus')) donusOynat();

// Geri tuşuyla dönülürse (sayfa önbellekten gelir) her şey sessizce sıfırlanır.
addEventListener('pageshow', e => {
  if (!e.persisted) return;
  acik = false;
  klonuKaldir();
  kok.classList.remove('donus');
  katman.classList.remove('acik');
  katman.setAttribute('inert', '');
  document.body.classList.remove('kitaplik-acik');
});

for (const a of document.querySelectorAll('[data-kitaplik]')) {
  a.addEventListener('click', e => { e.preventDefault(); git(); });
}

// Masa sayfasını önceden indir (görüntüler ve kodlar); tıklayınca hızlı açılsın.
if (!navigator.connection?.saveData) {
  setTimeout(() => {
    const duzen = innerWidth / innerHeight < 1 ? 'dikey' : 'yatay';
    for (const yol of ['masa.html', 'js/masa-ana.js', 'js/ana.js', 'js/masa3d.js', 'js/masa-acik.js',
      `masa/${duzen}/referans.jpg`, `masa/${duzen}/arka.jpg`, `masa/${duzen}/acik.jpg`, `masa/${duzen}/doku.jpg`,
      `masa/${duzen}/sahne.json`, `masa/${duzen}/acik.json`, `masa/${duzen}/kitap.json`]) {
      const l = document.createElement('link');
      l.rel = 'prefetch'; l.href = yol;
      document.head.append(l);
    }
  }, 3000);
}
