// Masa resmi ile canlı kitabın aynı yere oturması için kamera hesabı. DOM ve 3D bilmez.
// Koordinatlar three düzenindedir (yukarısı +y); pikseller resmin kendi ölçüsündedir.

// Resim ekranı kaplar; odak noktası (kitap) kırpma izin verdiği kadar ortaya alınır.
// buyutme > 1: resim o kadar daha büyük gösterilir (açık kitaba yaklaşma); kaplama kuralı yine geçerlidir.
export function kapla(resim, en, boy, odak, buyutme = 1) {
  const olcek = Math.max(en / resim.en, boy / resim.boy) * buyutme;
  const tamEn = resim.en * olcek, tamBoy = resim.boy * olcek;
  const arada = (v, ust) => Math.min(Math.max(v, 0), Math.max(ust, 0));
  return {olcek, tamEn, tamBoy,
    x: arada(odak[0] * olcek - en / 2, tamEn - en),
    y: arada(odak[1] * olcek - boy / 2, tamBoy - boy)};
}

export const ekranda = (piksel, yer) => [piksel[0] * yer.olcek - yer.x, piksel[1] * yer.olcek - yer.y];

const fark = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const nokta = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const capraz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const birim = a => { const u = Math.hypot(...a); return a.map(v => v / u); };

export function izdus(p, kamera, resim) {
  const ileri = birim(fark(kamera.hedef, kamera.konum));
  const sag = birim(capraz(ileri, [0, 1, 0]));
  const yukari = capraz(sag, ileri);
  const d = fark(p, kamera.konum), z = nokta(d, ileri);
  const t = Math.tan((kamera.dikeyAci * Math.PI) / 360);
  const x = nokta(d, sag) / (z * t * (resim.en / resim.boy));
  const y = nokta(d, yukari) / (z * t);
  return [((x + 1) / 2) * resim.en, ((1 - y) / 2) * resim.boy];
}
