// Sayfa ve kapak resimleri. Her biri 1024×1448 bir tuvaldir; 3D kitap bunları doku olarak kullanır.
import {SAYFA, sayfaYerlestir} from './yerlesim.js';

const AILE = 'Manrope, "Segoe UI", sans-serif';
const yazi = (boyut, agirlik) => `${agirlik} ${boyut}px ${AILE}`;

// Tuval, henüz yüklenmemiş yazı tipini beklemez; çizmeden önce yüklenmesi gerekir.
export async function yazilariBekle() {
  await Promise.all([500, 700, 800].map(a => document.fonts.load(yazi(52, a), 'ŞşĞğİıÇçÖöÜü')));
}

function yeniTuval(zemin) {
  const tuval = document.createElement('canvas');
  tuval.width = SAYFA.en; tuval.height = SAYFA.boy;
  const c = tuval.getContext('2d');
  if (zemin) { c.fillStyle = zemin; c.fillRect(0, 0, SAYFA.en, SAYFA.boy); } // zemin yoksa şeffaf: yalnız mürekkep
  c.textBaseline = 'top';
  return [tuval, c];
}

// seffaf: zemin çizilmez; masadaki açık kitap resminin kâğıdının üstüne yalnız mürekkep biner.
export function sayfaTuvali(sayfa, no, taslak, {seffaf = false} = {}) {
  const [tuval, c] = yeniTuval(seffaf ? null : '#fffdf8');
  const {ogeler, tasti} = sayfaYerlestir(sayfa, (m, b, a) => { c.font = yazi(b, a); return c.measureText(m).width; });
  if (tasti) console.warn(`Sayfa taşıyor: ${sayfa.baslik}`);
  for (const o of ogeler) {
    c.font = yazi(o.boyut, o.agirlik); c.fillStyle = o.renk;
    c.fillText(o.metin, o.x, o.y);
  }
  if (taslak) {
    c.font = yazi(48, 800); c.fillStyle = '#b8461f'; c.textAlign = 'right';
    c.fillText('TASLAK', SAYFA.en - SAYFA.kenar, 56);
  }
  c.font = yazi(48, 500); c.fillStyle = '#52607f'; c.textAlign = 'center';
  c.fillText(String(no), SAYFA.en / 2, SAYFA.boy - SAYFA.kenar - 24);
  return tuval;
}

export function kapakTuvali(kitap, isaretResmi) {
  const [tuval, c] = yeniTuval(kitap.renk);
  const {en, boy, kenar} = SAYFA;
  c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 3;
  c.strokeRect(kenar / 2, kenar / 2, en - kenar, boy - kenar);

  const isaretEn = 360, isaretBoy = isaretEn * isaretResmi.naturalHeight / isaretResmi.naturalWidth;
  c.drawImage(isaretResmi, (en - isaretEn) / 2, 300, isaretEn, isaretBoy);

  c.fillStyle = '#fff'; c.textAlign = 'center';
  c.font = yazi(60, 700); c.fillText('VIP Kampüs Akademi', en / 2, 780);
  c.font = yazi(112, 800); c.fillText(kitap.ad, en / 2, 940);
  if (kitap.taslak) { c.font = yazi(48, 800); c.fillStyle = '#ffd36b'; c.fillText('TASLAK', en / 2, boy - 220); }
  return tuval;
}
