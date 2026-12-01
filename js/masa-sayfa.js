// Masa sayfasının ana sayfayla geçişi: giriş perdesi (masa hazır olunca kalkar) ve "Ana sayfa" dönüşü (perde kaplar, sonra gidilir).
const perde = document.getElementById('giris-perde'), geri = document.getElementById('ana-geri');
const hareketsiz = matchMedia('(prefers-reduced-motion: reduce)').matches;
const geldi = new URLSearchParams(location.search).has('gel'), basladi = performance.now();
let cikiyor = false, kalkti = false;

function perdeKaldir() {
  if (!geldi || kalkti) return;
  kalkti = true;
  const bekle = hareketsiz ? 0 : Math.max(0, 900 - (performance.now() - basladi)); // perde en az bir süre görünsün
  setTimeout(() => { perde.classList.add('kalk'); setTimeout(() => { perde.hidden = true; }, 1100); }, bekle);
}
if (!geldi) perde.hidden = true;
else {
  addEventListener('masa-hazir', perdeKaldir, {once: true});
  setTimeout(perdeKaldir, 15000); // masa hiç haber vermezse perde yine kalksın
}

// Çıkış: lacivert yüzey alttan süpürerek kaplar, sonra ana sayfadaki Kitaplık kartına gidilir.
function cik(e) {
  e?.preventDefault();
  if (cikiyor) return;
  cikiyor = true;
  perde.hidden = false;
  perde.classList.remove('kalk');
  perde.classList.add('asagida');
  void perde.offsetWidth;
  perde.classList.remove('asagida');
  setTimeout(() => { location.href = geri.getAttribute('href'); }, hareketsiz ? 0 : 1050);
}
geri.addEventListener('click', cik);
// Esc: kitap açıksa kitabı kapatmak ana.js'in işidir; kitap kapalıyken sayfadan çıkılır.
addEventListener('keydown', e => {
  if (e.key === 'Escape' && !document.body.classList.contains('acik') && !document.getElementById('yazi').open) cik();
}, true);   // yakalama aşaması: ana.js kitabı kapatmadan önce durum okunur (aynı basışta ikisi birden olmasın)
// Geri tuşuyla dönülürse (sayfa önbellekten gelir) perde sessizce kalkar.
addEventListener('pageshow', e => { if (e.persisted) { cikiyor = false; perde.hidden = true; } });
