// Ana sayfadaki Kitaplık: tam ekran katman, içinde ders masası (masa.html?gomulu).
// Geçiş (Daylight gibi): lacivert yüzey alttan süpürerek ekranı kaplar, logo belirir, masa hazır olunca yumuşakça gelir.
// Çerçeve sayfa yüklenince arka planda hazırlanır; masa hazır olunca ("masa-hazir" iletisi) perde kalkar.
const katman = document.getElementById('kitaplik'), geri = document.getElementById('kitaplik-geri');
let cerceve = null, acik = false, masaHazir = false, acilma = 0, ilkAcilis = true, perdeZamani = null;
const hareketsiz = matchMedia('(prefers-reduced-motion: reduce)').matches;

function cerceveKur() {
  if (cerceve) return;
  cerceve = document.createElement('iframe');
  cerceve.src = 'masa.html?gomulu';
  cerceve.title = 'Kitaplık: ders masası';
  katman.prepend(cerceve);
  setTimeout(() => { masaHazir = true; if (acik) perdeyiKaldir(); }, 15000); // masa hiç haber vermezse perde yine kalksın
}

// Perde en az bir süre görünür (geçiş bir an gibi geçmesin); masa hazırsa sonra yumuşakça kalkar.
function perdeyiKaldir() {
  if (!acik || perdeZamani !== null) return;
  const en_az = hareketsiz ? 0 : ilkAcilis ? 1800 : 1100;
  perdeZamani = setTimeout(() => { perdeZamani = null; if (acik) katman.classList.add('hazir'); ilkAcilis = false; }, Math.max(0, en_az - (performance.now() - acilma)));
}

function ac(aninda = false) {
  if (acik) return;
  acik = true;
  cerceveKur();
  acilma = performance.now();
  clearTimeout(katman.dataset.sifirla);
  katman.classList.remove('kapaniyor');
  if (aninda || hareketsiz) katman.classList.add('sifirla');
  katman.removeAttribute('inert');
  katman.classList.add('acik');
  document.body.classList.add('kitaplik-acik');
  if (aninda || hareketsiz) requestAnimationFrame(() => requestAnimationFrame(() => katman.classList.remove('sifirla')));
  if (masaHazir) perdeyiKaldir();
  if (location.hash !== '#kitaplik') history.pushState({kitaplik: true}, '', '#kitaplik');
  geri.focus({preventScroll: true});
}

function kapatGorsel() {
  if (!acik) return;
  acik = false;
  clearTimeout(perdeZamani); perdeZamani = null;
  katman.classList.remove('hazir', 'acik');
  katman.classList.add('kapaniyor');            // masa solar, yüzey yukarı süpürülerek çekilir
  katman.setAttribute('inert', '');
  document.body.classList.remove('kitaplik-acik');
  // Süpürme bitince katman, bir sonraki açılış için başlangıç konumuna (altta) sessizce döner.
  katman.dataset.sifirla = setTimeout(() => {
    katman.classList.add('sifirla'); katman.classList.remove('kapaniyor');
    void katman.offsetWidth;
    katman.classList.remove('sifirla');
  }, hareketsiz ? 0 : 1150);
}

// Kapat: bu sayfada açtıysak geri gideriz (adres ve düğme aynı yolu izler); bağlantıyla gelindiyse adresi düzeltiriz.
function kapat() {
  if (!acik) return;
  if (history.state?.kitaplik) history.back();
  else { kapatGorsel(); history.replaceState(null, '', location.pathname + location.search); }
}

for (const a of document.querySelectorAll('[data-kitaplik]')) {
  a.addEventListener('click', e => { e.preventDefault(); ac(); });
}
geri.addEventListener('click', kapat);
addEventListener('keydown', e => { if (e.key === 'Escape' && acik) kapat(); });
addEventListener('popstate', () => { if (location.hash !== '#kitaplik') kapatGorsel(); else ac(); });
addEventListener('message', e => {
  if (e.origin !== location.origin || e.source !== cerceve?.contentWindow) return;
  if (e.data?.vip === 'masa-hazir') { masaHazir = true; perdeyiKaldir(); }
  else if (e.data?.vip === 'kapat') kapat();
});

// Bağlantıyla doğrudan Kitaplık'a gelindiyse geçiş oynamadan açılır; değilse çerçeve sayfa durulunca hazırlanır.
if (location.hash === '#kitaplik') ac(true);
else if (!navigator.connection?.saveData) setTimeout(cerceveKur, 2500);
