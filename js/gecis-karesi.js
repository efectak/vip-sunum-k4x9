// Ana sayfa ile ders masası arasındaki geçişin hesabı. DOM bilmez.
// Arada geçiş ekranı yoktur: Kitaplık kartındaki masa resmi büyüyüp masanın ilk karesine birebir oturur, sayfa o anda değişir.
import {kapla} from './masa-kamera.js';

export const PAR_ZOOM = 1.075; // masa kapalıyken yakınlık (masa-ana.js)

// Kapalı masanın ilk karesi. yer: resmin iç kaptaki yeri; ekran: iç kap yakınlaştırıldıktan sonra ekrandaki yeri.
export function masaIlkKaresi(sahne, en, boy) {
  const y = kapla(sahne.resim, en, boy, sahne.odak);
  const yer = {left: -y.x, top: -y.y, width: y.tamEn, height: y.tamBoy};
  const ekran = {
    left: en / 2 + (yer.left - en / 2) * PAR_ZOOM, top: boy / 2 + (yer.top - boy / 2) * PAR_ZOOM,
    width: yer.width * PAR_ZOOM, height: yer.height * PAR_ZOOM
  };
  return {yer, ekran};
}

// Kutuyu ortadan dolduran resmin (object-fit: cover) kapladığı dikdörtgen. oran: resmin eni / boyu.
export function dolduranKare(kutu, oran) {
  const width = Math.max(kutu.width, kutu.height * oran), height = width / oran;
  return {left: kutu.left + (kutu.width - width) / 2, top: kutu.top + (kutu.height - height) / 2, width, height};
}

// `taban` yerinde duran resmi `hedef` yerinde gösteren CSS dönüşümü (transform-origin 0 0; iki dikdörtgenin oranı aynı).
export const donusum = (taban, hedef) => `translate(${hedef.left - taban.left}px,${hedef.top - taban.top}px) scale(${hedef.width / taban.width})`;

// el'in dönüşüm geçişi bitip son hâli ekrana çizildikten sonra sonra() çağrılır; olay gelmezse en geç enGec ms'de.
export function gecisBitince(el, sonra, {enGec = 1600, kare = f => requestAnimationFrame(f)} = {}) {
  let bitti = false;
  const tamam = () => {
    if (bitti) return;
    bitti = true;
    clearTimeout(zaman);
    el.removeEventListener('transitionend', dinle);
    kare(() => kare(sonra));                 // iki kare: bitiş hâli gerçekten gösterilmiş olsun
  };
  const dinle = e => { if (e.target === el && e.propertyName === 'transform') tamam(); };
  el.addEventListener('transitionend', dinle);
  const zaman = setTimeout(tamam, enGec);
}

// en x boy ölçüsündeki katmanda yalnız kutuyu gösteren kırpma.
export const kirpma = (kutu, en, boy, yaricap) =>
  `inset(${kutu.top}px ${en - kutu.left - kutu.width}px ${boy - kutu.top - kutu.height}px ${kutu.left}px round ${yaricap}px)`;
