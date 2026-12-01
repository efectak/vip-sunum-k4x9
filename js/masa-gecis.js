// Kitabın masada açılması: kapak sırt ekseninde devrilir, kitap açık duruşun yerine kayar. DOM ve 3D bilmez.
// Koordinatlar three düzenindedir (yukarısı +y). sahne.json: merkez (kapalı kitabın ortası) ve acilis
// {sirt, eksen, hedefMerkez, donus0, donus1}: açık kitabın sırtı ve kapalı kitabın varacağı yer (Blender'dan).

// Kapalı kitabın ön kapağının orta yüksekliği (masadan, metre): menteşe kapak hizasındadır.
export const KAPAK_Y = 0.0406;

const sinirla01 = v => Math.min(Math.max(v, 0), 1);
const yumusat = p => { const t = sinirla01(p); return t * t * (3 - 2 * t); };

// Y ekseni çevresinde (yukarı) a radyan döndürme, three.
const donY = ([x, y, z], a) => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
const cikar = (a, b) => a.map((v, i) => v - b[i]);

const yawFarki = a => ((a.donus1 - a.donus0) * Math.PI) / 180;

// Tam açık duruştaki bir dünya noktasının (three), kapalı kitabın merkezine göre yerel koordinatı: kitap açılınca
// o noktaya gelen kapalı-kitap noktası. Açık sayfadaki yazıyı açılış sırasında kitapla birlikte taşımak için.
export function acikTenKapaliya(sahne, nokta) {
  const a = sahne.acilis;
  return donY(cikar(nokta, a.hedefMerkez), -yawFarki(a));
}

// Kapalı kitabın kendi sırt ekseni (kitap merkezine göre, yerel): tam açılışta bu eksen açık kitabın sırtına gelir.
export function menteseKapali(sahne) {
  const {sirt, eksen, hedefMerkez} = sahne.acilis, geri = -yawFarki(sahne.acilis);
  const yerelSirt = donY(cikar(sirt, hedefMerkez), geri);
  return {nokta: [yerelSirt[0], KAPAK_Y - sahne.merkez[1], yerelSirt[2]], eksen: donY(eksen, geri)};
}

// e: 0 kapalı, 1 tam açık (zaten yumuşatılmış ilerleme). Dönen: kapakAci (radyan, menteşe ekseni çevresinde; negatif = yukarı ve sola),
// kayma (kitap kayması, metre), yaw (kitabın yukarı eksen çevresinde dönüşü, radyan), dusme (kapağın masaya inişi, metre).
export function acilisPozu(e, sahne) {
  const {sirt, hedefMerkez} = sahne.acilis, s = sinirla01(e); // e zaten yumuşatılmış ilerlemedir
  return {
    kapakAci: 0 - Math.PI * yumusat((sinirla01(e) - 0.05) / 0.85),
    kayma: cikar(hedefMerkez, sahne.merkez).map(v => v * s + 0), // + 0: -0 olmasın
    yaw: yawFarki(sahne.acilis) * s + 0,
    dusme: (KAPAK_Y - sirt[1]) * yumusat((sinirla01(e) - 0.5) / 0.5)
  };
}

// Nokta, verilen noktaların dışbükey örtüsünün içinde mi? (Kitaba dokunuldu mu.)
export function cokgendeMi(p, noktalar) {
  const sirali = [...noktalar].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const yon = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const yari = liste => liste.reduce((s, q) => {
    while (s.length > 1 && yon(s[s.length - 2], s[s.length - 1], q) <= 0) s.pop();
    s.push(q);
    return s;
  }, []).slice(0, -1);
  const ortu = [...yari(sirali), ...yari([...sirali].reverse())];
  return ortu.every((a, i) => yon(a, ortu[(i + 1) % ortu.length], p) >= 0);
}
