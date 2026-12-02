// Masa sayfasının ana sayfayla geçişi (Daylight tarzı kare): giriş perdesi masa hazır olunca "Ana sayfa" düğmesinin karesine küçülür;
// düğmeye basınca aynı kare büyüyüp ekranı kaplar, sonra ana sayfadaki Kitaplık kartına gidilir.
const perde = document.getElementById('giris-perde'), geri = document.getElementById('ana-geri');
const hareketsiz = matchMedia('(prefers-reduced-motion: reduce)').matches;
const geldi = new URLSearchParams(location.search).has('gel'), basladi = performance.now();
let cikiyor = false, kalkti = false;

// Perdenin küçüleceği/büyüyeceği kare: "Ana sayfa" düğmesinin yeri.
function kareAyarla() {
  const r = geri.getBoundingClientRect();
  perde.style.setProperty('--p-u', `${r.top}px`);
  perde.style.setProperty('--p-s', `${innerWidth - r.right}px`);
  perde.style.setProperty('--p-a', `${innerHeight - r.bottom}px`);
  perde.style.setProperty('--p-l', `${r.left}px`);
  perde.style.setProperty('--p-r', `${r.height / 2}px`);
}

function perdeKaldir() {
  if (!geldi || kalkti) return;
  kalkti = true;
  const bekle = hareketsiz ? 0 : Math.max(0, 900 - (performance.now() - basladi)); // perde en az bir süre görünsün
  setTimeout(() => {
    kareAyarla();
    perde.classList.add('kalk');
    setTimeout(() => perde.classList.add('bitti'), 850);   // kare düğmeye oturunca solar, düğme görünür
    setTimeout(() => { perde.hidden = true; }, 1250);
  }, bekle);
}
if (!geldi) perde.hidden = true;
else {
  addEventListener('masa-hazir', perdeKaldir, {once: true});
  setTimeout(perdeKaldir, 15000); // masa hiç haber vermezse perde yine kalksın
}

// Çıkış: düğmenin karesi büyüyüp ekranı kaplar, sonra ana sayfadaki Kitaplık kartına gidilir (orada kare karta küçülür).
function cik(e) {
  e?.preventDefault();
  if (cikiyor) return;
  cikiyor = true;
  try { sessionStorage.setItem('vip-donus', '1'); } catch { /* bayrak yoksa ana sayfa üstten başlar */ }
  if (!hareketsiz) {
    kareAyarla();
    perde.hidden = false;
    perde.classList.add('sifirla', 'kalk');
    perde.classList.remove('bitti');
    void perde.offsetWidth;
    perde.classList.remove('sifirla', 'kalk');
  }
  setTimeout(() => { location.href = geri.getAttribute('href'); }, hareketsiz ? 0 : 1100);
}
geri.addEventListener('click', cik);
// Esc: kitap açıksa kitabı kapatmak ana.js'in işidir; kitap kapalıyken sayfadan çıkılır.
addEventListener('keydown', e => {
  if (e.key === 'Escape' && !document.body.classList.contains('acik') && !document.getElementById('yazi').open) cik();
}, true);   // yakalama aşaması: ana.js kitabı kapatmadan önce durum okunur (aynı basışta ikisi birden olmasın)
// Geri tuşuyla dönülürse (sayfa önbellekten gelir) perde sessizce kalkar.
addEventListener('pageshow', e => { if (e.persisted) { cikiyor = false; perde.hidden = true; } });
