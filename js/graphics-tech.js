/* Schemabilder ohne 3D-Figur: Enbusen, Kumite-Abläufe, Kraftrichtung (gezeichnet in js/graphics-waffen.js) (baut auf SK.gfx.kit auf).
   Techniken mit Figur zeigt die App als 3D-Figur (js/figur-posen.js). */
(function () {
  'use strict';
  const { frame, arrow, FONT, HL } = SK.gfx.kit;

  // Kumite-Ablauf schematisch: Angreifer (rot) vorwärts, Verteidiger (blau) rückwärts, am Ende Konter
  function kumite(label, n, lines) {
    const W = 320;
    const step = n > 1 ? 44 : 70;
    const x0 = (W - (n + 1) * step) / 2;
    const ax = (i) => x0 + i * step;
    const vx = (i) => x0 + (i + 1) * step;
    const RED = '#e53935';
    const BLUE = '#1e88e5';
    const ar = (x1, x2, y, c) => `<path d="M${x1} ${y} H${x2 - 6}" stroke="${c}" stroke-width="2.5"/><path d="M${x2} ${y} l-8 -5 v10 z" fill="${c}"/>`;
    const txt = (x, y, t, o) => `<text x="${x}" y="${y}" font-size="${(o && o.s) || 10}" text-anchor="${(o && o.a) || 'middle'}"${o && o.b ? ' font-weight="700"' : ''} fill="${(o && o.c) || '#455a64'}" ${FONT}>${t}</text>`;
    let s = txt(14, 44, 'Angreifer', { a: 'start', b: true, c: RED }) + txt(14, 176, 'Verteidiger', { a: 'start', b: true, c: BLUE });
    for (let i = 0; i <= n; i++) {
      const last = i === n;
      s += `<circle cx="${ax(i)}" cy="76" r="${last ? 11 : 7}" fill="${RED}" opacity="${last ? 1 : 0.35}"/><circle cx="${vx(i)}" cy="136" r="${last ? 11 : 7}" fill="${BLUE}" opacity="${last ? 1 : 0.35}"/>`;
      if (i < n) s += ar(ax(i) + 9, ax(i + 1) - 9, 76, RED) + ar(vx(i) + 9, vx(i + 1) - 9, 136, BLUE) + txt((ax(i) + ax(i + 1)) / 2, 64, i + 1, { s: 9 }) + txt((vx(i) + vx(i + 1)) / 2, 156, i + 1, { s: 9 });
    }
    s += txt(ax(n), 80, 'A', { b: true, c: '#fff' }) + txt(vx(n), 140, 'V', { b: true, c: '#fff' });
    s += arrow(`M${vx(n)} 123 C${vx(n)} 104 ${ax(n) + 26} 100 ${ax(n) + 12} 88`) + txt(ax(n) - 4, 110, n > 1 ? 'Gegenangriff mit Kiai' : 'Konter', { a: 'end', b: true, c: '#c62828' });
    return frame(W, 230, label, s, lines);
  }

  const T = {
    enbusen: () =>
      frame(
        220,
        260,
        'Enbusen',
        `<path d="M40 46 H180 M110 46 V176 M40 176 H180" stroke="#90a4ae" stroke-width="8" stroke-linecap="round" fill="none"/><circle cx="110" cy="176" r="9" fill="${HL}"/><text x="110" y="202" font-size="11" text-anchor="middle" fill="#455a64" ${FONT}>Start</text>`,
        ['Linie, auf der sich eine Kata bewegt', '(z. B. Heian Shodan: „工“-Form)']
      ),

    /* ---------- Kumite-Formen und Kraftrichtung (schematisch) ---------- */
    'gohon-kumite': () => kumite('Gohon-Kumite', 5, ['Gohon-Kumite: 5 Angriffe vorwärts, 5 Abwehren', 'rückwärts, dann Gegenangriff mit Kiai']),
    'kihon-ippon-kumite': () => kumite('Kihon-Ippon-Kumite', 1, ['Kihon-Ippon-Kumite: ein angesagter Angriff,', 'Abwehr und Konter']),
    // Kraftrichtung: plastisch gezeichnet wie die Körperwaffen (js/graphics-waffen.js)
    'tsuki-uchi': () => SK.gfx.KRAFT['tsuki-uchi'](),
    'keage-kekomi': () => SK.gfx.KRAFT['keage-kekomi'](),
  };

  SK.gfx.TECH = T;
})();
