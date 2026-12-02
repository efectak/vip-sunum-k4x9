// Masa sayfasından ana sayfaya dönüş. Arada geçiş ekranı yoktur: kitap açıksa önce kapanır, masa resminin ekrandaki
// yeri ana sayfaya bırakılır ve orada aynı kare küçülerek Kitaplık kartına girer.
const geri = document.getElementById('ana-geri');
const hareketsiz = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KAPANIS = 1100; // kitabın kapanma geçişi (masa-ana.js GECIS_MS) ve bir pay
const DINLENME_MS = 420; // kitabın eğimi, parlaması ve kamera kayması dinlenme yerine döner
let cikiyor = false;

function birak() {
  // Ölçü bırakılamazsa bayrak yine konur: ana sayfa Kitaplık kartına iner, yalnız küçülme oynamaz.
  let kayit = '1';
  const resim = ['arka', 'referans'].map(id => document.getElementById(id)).find(i => i && !i.hidden);
  const r = resim?.getBoundingClientRect(); // iç kabın kayması ve yakınlığı dahil
  if (!hareketsiz && r?.width) {
    kayit = JSON.stringify({duzen: resim.src.includes('/dikey/') ? 'dikey' : 'yatay', en: innerWidth, boy: innerHeight,
      kare: {left: r.left, top: r.top, width: r.width, height: r.height},
      isik: document.getElementById('isik-parilti')?.style.transform || ''});
  }
  try { sessionStorage.setItem('vip-donus', kayit); } catch { /* ana sayfa üstten başlar */ }
}
// Ana sayfadaki resim kitabın dinlenme hâlidir: ölçü ancak masa o hâle dönünce alınır, yoksa kitap sıçrar.
function git() {
  dispatchEvent(new Event('masa-ayril'));
  setTimeout(() => { birak(); location.href = geri.getAttribute('href'); }, hareketsiz ? 0 : DINLENME_MS);
}

function cik(e) {
  e?.preventDefault();
  if (cikiyor) return;
  cikiyor = true;
  if (!document.body.classList.contains('acik')) { git(); return; }
  document.getElementById('kapat').click();
  setTimeout(git, hareketsiz ? 0 : KAPANIS);
}
geri.addEventListener('click', cik);
// Esc: kitap açıksa kitabı kapatmak ana.js'in işidir; kitap kapalıyken sayfadan çıkılır.
addEventListener('keydown', e => {
  if (e.key === 'Escape' && !document.body.classList.contains('acik') && !document.getElementById('yazi').open) cik();
}, true);   // yakalama aşaması: ana.js kitabı kapatmadan önce durum okunur (aynı basışta ikisi birden olmasın)
addEventListener('pageshow', e => { if (e.persisted) cikiyor = false; });
