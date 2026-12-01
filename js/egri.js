// Tek sayfa görünümünde (telefon) sırtın soluna geçen parçanın (kapak, çevrilen yaprak) görünürlüğü.
// t: 0 sağda yatıyor, 0.5 dik, 1 solda yatıyor. Solda ekrana sığmadığı için dikildikten sonra solar.
export const solGorunurluk = t => Math.min(Math.max((0.85 - t) / 0.35, 0), 1);

// Çevrilen yaprağın yandan görünüşü: sırtta x = 0, boy her zaman korunur.
// Dış kenar sırttan geride kalır; kivrim 1'i geçmediği sürece yaprak sayfanın altına inmez.
export function yaprakEgrisi(t, genislik, dilim, kivrim = 0.9) {
  const adim = genislik / dilim, noktalar = [{x: 0, z: 0}];
  let x = 0, z = 0;
  for (let i = 0; i < dilim; i++) {
    const aci = Math.PI * t - kivrim * Math.sin(Math.PI * t) * ((i + 0.5) / dilim);
    x += Math.cos(aci) * adim; z += Math.sin(aci) * adim;
    noktalar.push({x, z});
  }
  return noktalar;
}

// Sayfa yüzeyinin kesit profili {d: sırttan yatay uzaklıklar (artan), h: yükseklikler}; arada doğrusal.
export function profilYuksekligi({d, h}, x) {
  if (x <= d[0]) return h[0];
  for (let i = 1; i < d.length; i++) {
    if (x <= d[i]) return h[i - 1] + (h[i] - h[i - 1]) * ((x - d[i - 1]) / (d[i] - d[i - 1]));
  }
  return h[h.length - 1];
}

// Masada yaprak sayfa yüzeyinin üstünde kalkar: başlangıçta sağ yüzeye yatar (t = 0), sonunda sol yüzeye (t = 1).
// Sağa düşen noktalar sağ yüzeyin, sola düşenler sol yüzeyin yüksekliğini taşır; ağırlıklar t ile değişir.
export function yaprakNoktalari(egri, t, sag, sol) {
  return egri.map(({x, z}) => ({x, z: z + (x >= 0 ? profilYuksekligi(sag, x) * (1 - t) : profilYuksekligi(sol, x) * t)}));
}
