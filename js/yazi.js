// Kitabın düz yazı hali: Google ve ekran okuyucu bunu okur; 3D olmayan cihazda da bu açılır.
const KACIS = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'};
const kac = s => String(s).replace(/[&<>"']/g, h => KACIS[h]);

export function yaziHtml(kitap) {
  const sayfalar = kitap.sayfalar.map(s => {
    const maddeler = (s.maddeler ?? [])
      .map(m => `<li><b>${kac(m.ad)}</b>${m.not ? `<br>${kac(m.not)}` : ''}</li>`).join('');
    const paragraflar = (s.paragraflar ?? []).map(p => `<p>${kac(p)}</p>`).join('');
    return `<section><h3>${kac(s.baslik)}</h3>${maddeler ? `<ul>${maddeler}</ul>` : ''}${paragraflar}</section>`;
  }).join('');
  return `<h2>${kac(kitap.ad)}</h2>${kitap.taslak ? '<p class="taslak">TASLAK</p>' : ''}${sayfalar}`;
}
