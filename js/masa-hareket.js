// Fare veya parmakla kitabın hafif kalkıp eğilmesi. İşaretçi yoksa kitap resimdeki duruşuna tam döner.
const KALKMA = 0.006, EGIM_X = 0.07, EGIM_Y = 0.09; // metre ve radyan
export const DINLENME = Object.freeze({kaldir: 0, egimX: 0, egimY: 0, parlama: 0});

const sinirla = v => Math.min(Math.max(v, -1), 1);

export function hedefDurus(isaretci) {
  if (!isaretci) return DINLENME;
  const x = sinirla(isaretci.x), y = sinirla(isaretci.y);
  // Parlama ortada az, kenarlara gidildikçe belirgin.
  return {kaldir: KALKMA, egimX: y * EGIM_X, egimY: x * EGIM_Y, parlama: 0.35 + 0.65 * Math.min(1, Math.hypot(x, y))};
}

export function yaklas(durus, hedef, dtMs) {
  const k = 1 - Math.exp(-Math.max(dtMs, 0) / 140);
  const yeni = {};
  let bitti = true;
  for (const ad of Object.keys(DINLENME)) {
    yeni[ad] = durus[ad] + (hedef[ad] - durus[ad]) * k;
    if (Math.abs(hedef[ad] - yeni[ad]) >= 1e-4) bitti = false;
  }
  return {durus: bitti ? {...hedef} : yeni, bitti};
}
