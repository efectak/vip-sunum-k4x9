// Masa resminin hangi bölümünün, ne kadar büyüklükte gösterileceği. DOM ve 3D bilmez.
// Bir görünüm {odak: [px, py], buyutme}: odak resim pikselidir, buyutme masa-kamera.js kapla()sının çarpanıdır.

export const BUYUT = 1.6; // "Büyüt" düğmesinin ek çarpanı

const kutuOlcusu = k => ({en: k[2] - k[0], boy: k[3] - k[1], orta: [(k[0] + k[2]) / 2, (k[1] + k[3]) / 2]});
const sinirla = (v, a, b) => Math.min(Math.max(v, a), b);

export const PANEL_GENISLIK = 288; // okuyucunun sol paneli (px), geniş ekranda kitap onun sağına kayar

// Sol panel yalnız geniş ekranda ve iki sayfa gösterilirken yer ayırır.
export const panelPayi = (en, tekSayfa) => (en >= 1100 && !tekSayfa ? PANEL_GENISLIK : 0);

// Açık kitap: iki sayfa (yayilma) veya tek sayfa (sagYari, telefon), ekranın üstte `ust`, altta `alt`, solda `sol`
// piksel boş bırakılmış kalan alanına `oran` kadar sığar ve onun ortasına gelir.
// buyutme 1'in altına inmez; resim ekranı kaplamak zorundadır.
export function acikGorunum(acik, en, boy, tekSayfa, {oran = 0.9, sol = 0, ust = 0, alt = 0} = {}) {
  const kutu = kutuOlcusu(tekSayfa ? acik.sagYari : acik.yayilma);
  const taban = Math.max(en / acik.resim.en, boy / acik.resim.boy);
  const alanEn = en - sol, alanBoy = boy - ust - alt;
  const hedef = Math.min((alanEn * oran) / kutu.en, (alanBoy * oran) / kutu.boy);
  const olcek = Math.max(taban, hedef);
  // kapla() odağı ekranın ortasına koyar; alanın ortası ekranın ortasından (dx, dy) kaymışsa odak ters yöne gider.
  const dx = sol + alanEn / 2 - en / 2, dy = ust + alanBoy / 2 - boy / 2;
  return {odak: [kutu.orta[0] - dx / olcek, kutu.orta[1] - dy / olcek], buyutme: olcek / taban};
}

// İki görünüm arası: odak doğrusal, büyütme geometrik (yaklaşma hızı sabit hissedilsin).
export function araGorunum(a, b, t) {
  if (t <= 0) return a;
  if (t >= 1) return b;
  return {
    odak: [a.odak[0] + (b.odak[0] - a.odak[0]) * t, a.odak[1] + (b.odak[1] - a.odak[1]) * t],
    buyutme: a.buyutme * (b.buyutme / a.buyutme) ** t
  };
}

// Büyütülmüş görünümde sürükleme: parmak (dx, dy) ekran pikseli kadar giderse görünüm tersine kayar.
// Görünür alan (yari: ekranın yarı genişliği ve yüksekliği, ekran pikseli) kitabın kutusunun (resim pikseli) dışına
// taşmaz; kutu alandan küçükse ortada kalır.
export function buyutKaydir(gorunum, dx, dy, kutu, olcek, yari = [0, 0]) {
  const [x, y] = gorunum.odak;
  const sinir = (v, a, b, y_) => {
    const alt = a + y_ / olcek, ust = b - y_ / olcek;
    return alt > ust ? (a + b) / 2 : sinirla(v, alt, ust);
  };
  return {
    odak: [sinir(x - dx / olcek, kutu[0], kutu[2], yari[0]), sinir(y - dy / olcek, kutu[1], kutu[3], yari[1])],
    buyutme: gorunum.buyutme
  };
}
