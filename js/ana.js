// Parçaları bağlar: düğmeler, dokunma, klavye, adres ve çizim döngüsü.
import {KITAPLAR} from './icerik.js';
import {cevirici, gorunum, gorunumSayisi, tekSayfaMi} from './durum.js';
import {adresCoz, adresYap} from './adres.js';
import {yazilariBekle, sayfaTuvali, kapakTuvali} from './sayfa-ciz.js';
import {yaziHtml} from './yazi.js';
import {ucBoyutVarMi} from './destek.js';
import {olcumOzet} from './olcum.js';
import {ortak} from './masa-ortak.js';
import {yaziResimden} from './klip-secim.js';
// three.js'i taşıyan kitap3d.js yalnız 3D destekleniyorsa yüklenir.

const kitap = KITAPLAR.lise;
// Masa sayfasında (masa.html) kitap masada açılır; açılıp kapanma masaya (masa-ana.js) bu olayla bildirilir.
const masaSayfasi = document.body.classList.contains('masa-sayfa');
function bildir(acikMi, aninda = false) {
  // Masada açılış/kapanışta yazı kitapla birlikte hareket etsin (hayalet geçiş olmasın): sayfaların yazısı masaya verilir.
  if (masaSayfasi && murekkep) {
    const {sol, sag} = gorunum(acikMi ? 0 : hedefGorunum(), n, cev.durum.tek);
    ortak.sayfaYazisi?.(sag === null ? null : murekkep[sag], sol === null ? null : murekkep[sol]);
  }
  dispatchEvent(new CustomEvent('kitap', {detail: {acik: acikMi, aninda}}));
}
const n = kitap.sayfalar.length;
const $ = id => document.getElementById(id);
const tuval = masaSayfasi ? $('yazi-tuval') : $('kitap-tuval');

$('panel-ad').textContent = kitap.ad;
$('panel-aciklama').textContent = kitap.aciklama;
$('panel-taslak').hidden = !kitap.taslak;
$('basvur').href = kitap.basvuru;
$('ara').href = `tel:${kitap.telefon}`;
$('ara').textContent = kitap.telefonYazi;

const cev = cevirici({n, tek: tekSayfaMi(innerWidth, innerHeight)});
let klipler = null; // önceden çizilmiş sayfa çevirme klipleri (js/masa-klip.js)
let sahne = null, murekkep = null; // murekkep: masada sayfaların şeffaf yazı tuvalleri
let acik = false;
let buyuk = false, kayma = {x: 0, y: 0};
let kare = null, onceki = null; // çevirme döngüsü
let geriDonuluyor = false;
let sonSayfa = 0; // 3D yokken yazı görünümünün açılacağı sayfa

// ?olcum: her çevirmeden sonra köşede akıcılık sayıları durur.
const kareler = [];
let gosterge = null;
if (new URLSearchParams(location.search).has('olcum')) {
  gosterge = document.createElement('output');
  gosterge.className = 'olcum';
  gosterge.textContent = 'Ölçüm: bir sayfa çevir';
  document.body.append(gosterge);
}
function olcumYaz() {
  if (!gosterge || !kareler.length) return;
  const {fps, enYavasMs} = olcumOzet(kareler);
  gosterge.textContent = `${fps} kare/sn · en yavaş ${enYavasMs} ms`;
  kareler.length = 0;
}

// Çevirme sürüyorsa varılacak görünüm, yoksa şimdiki.
const hedefGorunum = () => cev.durum.cevirme?.hedef ?? cev.durum.gorunum;
function hedefSayfa() {
  const d = cev.durum;
  if (!d.cevirme) return d.sayfa;
  const {sol, sag} = gorunum(d.cevirme.hedef, n, d.tek);
  return sol ?? sag;
}

let sonArac = '';
function aracYaz() {
  const i = hedefGorunum(), {sol, sag} = gorunum(i, n, cev.durum.tek);
  const yazi = `${[sol, sag].filter(s => s !== null).map(s => s + 1).join('–')} / ${n}`, son = i === gorunumSayisi(n, cev.durum.tek) - 1;
  const imza = `${yazi}|${i === 0}|${son}`;
  if (imza === sonArac) return;   // çevirme sırasında her karede aynı değerleri yeniden yazmayalım
  sonArac = imza;
  $('sayfa-no').textContent = yazi;
  $('geri').disabled = i === 0;
  $('ileri').disabled = son;
}

let klipOynuyor = false;
function goster() {
  const d = cev.durum;
  if (d.cevirme && klipOynuyor) { yaziKaynagi(); aracYaz(); return; }   // klip oynarken canlı 3D çizilmez
  if (d.cevirme) sahne.yaprak(d.cevirme, d.cevirme.yaprakT);
  else sahne.goster(gorunum(d.gorunum, n, d.tek));
  yaziKaynagi();
  sahne.ciz();
  aracYaz();
}

// Sayfa yazısı: dururken ve klip oynarken Blender videosundan, klip yoksa veya büyütülünce canlı motordan (js/klip-secim.js).
function yaziKaynagi() {
  if (!sahne?.resimden) return;
  const d = cev.durum;
  const resimden = yaziResimden({durakHazir: !!klipler?.durakHazir(d.gorunum), buyuk, cevirme: !!d.cevirme, klipOynuyor});
  // Klip oynarken duran sayfayı klip sistemi yönetir; varılınca yeni duran sayfa gösterilir.
  if (!resimden) klipler?.durak(null);
  else if (!d.cevirme) klipler.durak(d.gorunum);
  sahne.resimden(resimden);
}

function donguDurdur() {
  if (klipOynuyor) { klipOynuyor = false; klipler?.durdur(true); }
  if (kare !== null) cancelAnimationFrame(kare);
  kare = onceki = null;
  kareler.length = 0;
  document.body.classList.remove('cevriliyor');
}

// Otomatik hafif kip: sayfa çevirme ortalama 26 ms'den (≈38 kare/sn) yavaşsa ışık/paralaks kapanır ve çözünürlük düşer.
let turToplam = 0, turKare = 0;
function hafifKip() {
  document.documentElement.classList.add('hafif');
  try { sessionStorage.setItem('vipHafif', '1'); } catch { /* özel gezinme */ }
  sahne?.kalite?.(0.7);
}

function dongu(zaman) {
  const gecen = onceki === null ? 16 : zaman - onceki;
  if (gosterge && onceki !== null) kareler.push(gecen); // sınırlanmamış gerçek süre
  onceki = zaman;
  // Arka plandan dönüşte yaprak sıçramasın diye bir kare en çok 50 ms sayılır.
  let suruyor;
  if (klipOynuyor) {
    // Klip süreyi belirler: bitince çevirme tamamlanır (canlı yazı katmanı geri gelir).
    suruyor = klipler.suruyor();
    if (!suruyor) { klipOynuyor = false; cev.git(hedefSayfa()); klipler.durdur(); }
  } else suruyor = cev.ilerlet(Math.min(gecen, 50));
  goster();
  if (masaSayfasi && gecen < 500) { turKare++; if (turKare > 3) turToplam += gecen; }   // ilk kareler ısınma sayılır
  if (suruyor) kare = requestAnimationFrame(dongu);
  else {
    kare = onceki = null;
    document.body.classList.remove('cevriliyor');
    if (masaSayfasi && turKare >= 10 && turToplam / (turKare - 3) > 26 && !document.documentElement.classList.contains('hafif')) hafifKip();
    turToplam = turKare = 0;
    olcumYaz();
  }
}

function adresGuncelle() {
  history.replaceState(history.state, '', adresYap(kitap.kimlik, hedefSayfa()));
}

function buyutAyarla(yeni) {
  // Büyütülmüş görünümde havada yaprak kalmasın: süren çevirme hemen biter.
  if (yeni && cev.durum.cevirme) { donguDurdur(); cev.git(hedefSayfa()); goster(); }
  buyuk = yeni;
  // Büyütünce sayfanın sol üstünden başlanır.
  kayma = sahne.buyut(yeni, 1e6, 1e6);
  $('buyut').setAttribute('aria-pressed', String(yeni));
  $('buyut').textContent = yeni ? 'Küçült' : 'Büyüt';
  tuval.classList.toggle('buyuk', yeni);
  yaziKaynagi();
  sahne.ciz();
}

function cevir(yon) {
  if (!acik) return;
  if (buyuk) buyutAyarla(false);
  if (klipOynuyor) { klipOynuyor = false; klipler.durdur(true); }
  cev.iste(yon);
  const c = cev.durum.cevirme;
  // Hazır bir klip varsa çevirme onunla oynar; yoksa canlı 3D yaprak.
  if (c && klipler?.hazirMi(Math.min(c.hedef, c.hedef - c.yon), c.yon)) { klipOynuyor = true; klipler.oynat(Math.min(c.hedef, c.hedef - c.yon), c.yon); }
  goster();
  adresGuncelle();
  // Canlı 3D çevirmede ışık bindirmesi gizlenir; klip oynarken video ucuz olduğundan o da yerinde kalır.
  if (cev.durum.cevirme && !klipOynuyor) document.body.classList.add('cevriliyor');
  if (kare === null && cev.durum.cevirme) kare = requestAnimationFrame(dongu);
}

function ac({sayfa = 0, adresEkle = true} = {}) {
  if (!sahne) return;
  donguDurdur();
  cev.git(sayfa);
  const yeniAcildi = !acik;
  acik = true;
  document.body.classList.add('acik');
  $('arac').hidden = false;
  $('panel').hidden = false;
  goster();
  if (!yeniAcildi) return;
  if (adresEkle) history.pushState({kitapAcik: true}, '', adresYap(kitap.kimlik, cev.durum.sayfa));
  boyutla();
  bildir(true, !adresEkle);
  // Masadan geliyorsa kapak, kitap ekrana vardıktan sonra açılır.
  const gecikme = adresEkle ? Number(document.body.dataset.gecikme || 0) : 0;
  if (gecikme) setTimeout(() => { if (acik) sahne?.ac(); }, gecikme);
  else sahne.ac();
}

function kapatGorsel() {
  if (!acik) return;
  donguDurdur();
  cev.git(hedefSayfa());
  if (buyuk) buyutAyarla(false);
  acik = false;
  document.body.classList.remove('acik');
  $('arac').hidden = true;
  $('panel').hidden = true;
  boyutla();
  sahne.kapat();
  bildir(false);
}

// Kitabı bu sayfada açtıysak geri gideriz; bağlantıyla gelindiyse sitede kalıp adresi düzeltiriz.
function kapatIstegi() {
  if (!acik || geriDonuluyor) return;
  if (history.state?.kitapAcik) { geriDonuluyor = true; history.back(); return; }
  kapatGorsel();
  history.replaceState(null, '', adresYap(kitap.kimlik, null));
}

function adresiUygula() {
  geriDonuluyor = false;
  const a = adresCoz(location.hash, KITAPLAR);
  if (a && a.sayfa !== null) ac({sayfa: a.sayfa, adresEkle: false});
  else kapatGorsel();
}

function boyutla() {
  if (!sahne) return;
  const tek = tekSayfaMi(innerWidth, innerHeight);
  if (tek !== cev.durum.tek) { donguDurdur(); cev.modDegistir(tek); }
  if (buyuk) buyutAyarla(false);
  sahne.boyutla(tuval.clientWidth, tuval.clientHeight, tek);
  goster();
}

$('yazi-icerik').innerHTML = yaziHtml(kitap);

function yaziAc(sayfa = 0) {
  if (!$('yazi').open) $('yazi').showModal();
  // İlk sayfada en baştan (kitap adı görünsün), diğerlerinde o sayfanın bölümünden başlanır.
  if (sayfa) $('yazi-icerik').querySelectorAll('section')[sayfa]?.scrollIntoView({block: 'start'});
  else $('yazi').scrollTop = 0;
}

// 3D yoksa veya sonradan kaybolursa: düz kapak durur, açmak isteyen yazı görünümünü alır.
function yedegeGec(kapak) {
  // Okuyan kaldığı sayfayı kaybetmesin.
  if (acik) sonSayfa = hedefSayfa();
  // Açarken eklenen geçmiş kaydı geri alınır; yoksa geri düğmesine bir kez boşa basılır.
  if (acik && history.state?.kitapAcik) history.back();
  donguDurdur();
  sahne?.yokEt();
  sahne = null;
  acik = buyuk = false;
  document.body.classList.remove('acik');
  $('arac').hidden = true;
  $('panel').hidden = true;
  tuval.hidden = true;
  $('ac').disabled = false;
  bildir(false, true);
  if (masaSayfasi) return; // masada hazır resim durur; dokununca yazı görünümü açılır
  const dugme = document.createElement('button');
  dugme.type = 'button';
  dugme.className = 'kapak';
  dugme.setAttribute('aria-label', `${kitap.ad} kitabını yazı olarak aç`);
  const resim = new Image();
  resim.alt = '';
  resim.src = kapak.toDataURL();
  dugme.append(resim);
  dugme.addEventListener('click', () => yaziAc(sonSayfa));
  $('sahne').append(dugme);
  $('ac').disabled = false;
}

$('oku').addEventListener('click', () => yaziAc(acik ? hedefSayfa() : sonSayfa));
$('ac').addEventListener('click', () => (sahne ? ac() : yaziAc(sonSayfa)));
$('geri').addEventListener('click', () => cevir(-1));
$('ileri').addEventListener('click', () => cevir(1));
$('buyut').addEventListener('click', () => buyutAyarla(!buyuk));
$('kapat').addEventListener('click', kapatIstegi);
addEventListener('popstate', adresiUygula);

addEventListener('keydown', e => {
  if (!acik || $('yazi').open || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowRight') cevir(1);
  else if (e.key === 'ArrowLeft') cevir(-1);
  else if (e.key === 'Escape') { if (buyuk) buyutAyarla(false); else kapatIstegi(); }
});

let basma = null;
tuval.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0) return;
  basma = {x: e.clientX, y: e.clientY, kayma: {...kayma}};
  tuval.setPointerCapture(e.pointerId);
});
tuval.addEventListener('pointermove', e => {
  if (!basma || !buyuk) return;
  kayma = sahne.buyut(true, basma.kayma.x + e.clientX - basma.x, basma.kayma.y + e.clientY - basma.y);
  sahne.ciz();
});
tuval.addEventListener('pointercancel', () => { basma = null; });
tuval.addEventListener('pointerup', e => {
  if (!basma) return;
  const dx = e.clientX - basma.x, dy = e.clientY - basma.y;
  basma = null;
  if (buyuk) return;
  const dokunma = Math.hypot(dx, dy) < 10;
  if (!acik) { if (dokunma) ac(); return; }
  if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy)) cevir(dx < 0 ? 1 : -1);
  else if (dokunma) {
    const k = tuval.getBoundingClientRect();
    cevir(e.clientX > k.left + k.width / 2 ? 1 : -1);
  }
});

async function basla() {
  const isaret = new Image();
  isaret.src = 'gorsel/isaret.png';
  await Promise.all([yazilariBekle(), isaret.decode()]);
  let kapak;
  if (document.body.dataset.kapak) {
    kapak = new Image();
    kapak.src = document.body.dataset.kapak;
    await kapak.decode();
  } else kapak = kapakTuvali(kitap, isaret);
  const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (ucBoyutVarMi(() => document.createElement('canvas'), azHareket)) {
    try {
      if (masaSayfasi) {
        // Masada açık kitap: masa tarafı hazır olunca yazı katmanı masanın kamerasına kurulur.
        if (!(await ortak.hazir)) throw new Error('masa sahnesi hazır değil');
        const {acikSahnesi} = await import('./masa-acik.js');
        murekkep = kitap.sayfalar.map((s, i) => sayfaTuvali(s, i + 1, kitap.taslak, {seffaf: true}));
        sahne = acikSahnesi(tuval, {
          sahne: ortak.veri, acik: ortak.acik,
          murekkep
        });
        ortak.sahne = sahne;
        import('./masa-klip.js').then(async ({klipSistemi}) => {
          // Bir video sonradan inerse duran sayfa resimden videoya geçer.
          const k = klipSistemi(() => { if (klipler && !cev.durum.cevirme) goster(); });
          await k.yukle(ortak.duzen);
          // Düzen değişince eski kareler hemen kalkar: yenileri inene kadar canlı yazı görünür.
          ortak.duzenAbone.push(() => {
            const indi = k.yukle(ortak.duzen);
            yaziKaynagi(); sahne.ciz();
            indi.then(() => { if (!cev.durum.cevirme) goster(); });
          });
          klipler = k;
          if (!cev.durum.cevirme) goster();
        }).catch(() => {});
        try { if (sessionStorage.getItem('vipHafif')) hafifKip(); } catch { /* özel gezinme */ }
        ortak.abone.push((y, e, b) => { sahne?.yerlestir(y, e, b); sahne?.ciz(); });
        ortak.duzenAbone.push((v, a) => sahne?.duzenDegis({sahne: v, acik: a}));
        sahne.yerlestir(ortak.yer, ortak.en, ortak.boy);
        addEventListener('masa-kayip', () => yedegeGec(kapak));
      } else {
        const {kitapSahnesi} = await import('./kitap3d.js');
        sahne = kitapSahnesi(tuval, {
          kapak,
          sayfalar: kitap.sayfalar.map((s, i) => sayfaTuvali(s, i + 1, kitap.taslak)),
          renk: kitap.renk
        });
      }
    } catch (hata) {
      console.warn('3D kitap açılamadı:', hata);
    }
  }

  if (!sahne) {
    yedegeGec(kapak);
    // Bir sayfaya verilen bağlantıyla gelen, o sayfanın yazısını görür.
    const a = adresCoz(location.hash, KITAPLAR);
    if (a && a.sayfa !== null) { sonSayfa = a.sayfa; yaziAc(sonSayfa); }
    return;
  }
  tuval.addEventListener('webglcontextlost', e => { e.preventDefault(); yedegeGec(kapak); });
  new ResizeObserver(boyutla).observe(tuval);
  boyutla();
  $('ac').disabled = false;
  window.__kitap = {cevirici: cev, sahne};
  adresiUygula();
}

basla();
