// Ana sayfadaki Kitaplık bağlantıları: lacivert yüzey alttan süpürerek ekranı kaplar, logo belirir, sonra masa sayfası (masa.html) açılır.
// Masa ayrı bir sayfadır (içine gömülü değil): bu sayfa ve masa aynı anda çalışıp birbirini yavaşlatmaz.
const katman = document.getElementById('kitaplik');
let acik = false;
const hareketsiz = matchMedia('(prefers-reduced-motion: reduce)').matches;

function git() {
  if (acik) return;
  acik = true;
  katman.removeAttribute('inert');
  katman.classList.add('acik');
  document.body.classList.add('kitaplik-acik');
  setTimeout(() => { location.href = 'masa.html?gel'; }, hareketsiz ? 0 : 1250);
}

// Masadan geri dönüldüğünde (tarayıcı geri tuşu, sayfa önbellekten gelir) perde sessizce kalkar.
function sifirla() {
  acik = false;
  katman.classList.add('sifirla');
  katman.classList.remove('acik', 'hazir');
  katman.setAttribute('inert', '');
  document.body.classList.remove('kitaplik-acik');
  void katman.offsetWidth;
  katman.classList.remove('sifirla');
}
addEventListener('pageshow', e => { if (e.persisted && acik) sifirla(); });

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
