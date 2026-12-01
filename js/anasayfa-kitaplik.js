// Ana sayfadaki Kitaplık: tam ekran katman, içinde ders masası (masa.html?gomulu). Katman tıklanan yerden daire olarak açılır.
// Çerçeve sayfa yüklenince arka planda hazırlanır; masa hazır olunca ("masa-hazir" iletisi) perde kalkar.
const katman = document.getElementById('kitaplik'), geri = document.getElementById('kitaplik-geri');
let cerceve = null, acik = false;
const hareketsiz = matchMedia('(prefers-reduced-motion: reduce)').matches;

function cerceveKur() {
  if (cerceve) return;
  cerceve = document.createElement('iframe');
  cerceve.src = 'masa.html?gomulu';
  cerceve.title = 'Kitaplık: ders masası';
  katman.prepend(cerceve);
  setTimeout(() => katman.classList.add('hazir'), 15000); // masa hiç haber vermezse perde yine kalksın
}

function ac(x, y, aninda = false) {
  if (acik) return;
  acik = true;
  cerceveKur();
  katman.style.setProperty('--ox', `${x}px`);
  katman.style.setProperty('--oy', `${y}px`);
  if (aninda || hareketsiz) katman.style.transition = 'none';
  katman.removeAttribute('inert');
  katman.classList.add('acik');
  document.body.classList.add('kitaplik-acik');
  if (aninda || hareketsiz) requestAnimationFrame(() => { katman.style.transition = ''; });
  if (location.hash !== '#kitaplik') history.pushState({kitaplik: true}, '', '#kitaplik');
  geri.focus({preventScroll: true});
}

function kapatGorsel() {
  if (!acik) return;
  acik = false;
  katman.classList.remove('acik');
  katman.setAttribute('inert', '');
  document.body.classList.remove('kitaplik-acik');
}

// Kapat: bu sayfada açtıysak geri gideriz (adres ve düğme aynı yolu izler); bağlantıyla gelindiyse adresi düzeltiriz.
function kapat() {
  if (!acik) return;
  if (history.state?.kitaplik) history.back();
  else { kapatGorsel(); history.replaceState(null, '', location.pathname + location.search); }
}

for (const a of document.querySelectorAll('[data-kitaplik]')) {
  a.addEventListener('click', e => {
    e.preventDefault();
    const r = a.getBoundingClientRect();
    ac(r.left + r.width / 2, r.top + r.height / 2);
  });
}
geri.addEventListener('click', kapat);
addEventListener('keydown', e => { if (e.key === 'Escape' && acik) kapat(); });
addEventListener('popstate', () => { if (location.hash !== '#kitaplik') kapatGorsel(); else ac(innerWidth / 2, innerHeight / 2); });
addEventListener('message', e => {
  if (e.origin !== location.origin || e.source !== cerceve?.contentWindow) return;
  if (e.data?.vip === 'masa-hazir') katman.classList.add('hazir');
  else if (e.data?.vip === 'kapat') kapat();
});

// Bağlantıyla doğrudan Kitaplık'a gelindiyse açılış oynamadan açılır; değilse çerçeve sayfa durulunca hazırlanır.
if (location.hash === '#kitaplik') ac(innerWidth / 2, innerHeight / 2, true);
else if (!navigator.connection?.saveData) setTimeout(cerceveKur, 2500);
