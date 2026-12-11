/* Prüft Datenkonsistenz aller Fragen und Kata-Daten. Ergebnis wird als Text ausgegeben. */
(function () {
  'use strict';
  const errors = [];
  const out = [];
  const kataUnits = SK.buildKataContent();
  const units = SK.generalUnits.concat(kataUnits, [SK.buildGlossaryContent()]);
  const lessons = new Map();
  units.forEach((u) => u.lessons.forEach((l) => lessons.set(l.id, u)));

  for (const id of SK.kataOrder) {
    const k = SK.kata[id];
    if (k.seq.length !== k.moves) errors.push(`${id}: seq ${k.seq.length} != moves ${k.moves}`);
    k.seq.forEach((r, i) => { if (r[0] !== i + 1) errors.push(`${id}: Nummer ${r[0]} an Position ${i + 1}`); });
    k.kiai.forEach((n) => { if (n < 1 || n > k.moves) errors.push(`${id}: Kiai ${n} ausserhalb`); });
    // Hinweise des Buches (`buch`): je Eintrag Bewegung(en) der Kata oder 'kata', Text; ein Lerntext je Kata (`learn`) gibt
    // es nicht mehr – die Kata-Lektionen stehen nur im Quiz, ihr „Wissen“ ist die Liste im Kata-Trainer
    if (!Array.isArray(k.buch) || !k.buch.length) errors.push(`${id}: keine Hinweise des Buches (buch)`);
    (k.buch || []).forEach(([w, t], i) => {
      if (w !== 'kata' && [].concat(w).some((n) => !Number.isInteger(n) || n < 1 || n > k.moves)) errors.push(`${id}: buch[${i}] nennt keine Bewegung der Kata`);
      if (typeof t !== 'string' || t.length < 10) errors.push(`${id}: buch[${i}] ohne Text`);
    });
    if (k.learn) errors.push(`${id}: Lerntext (learn) – die Hinweise gehören in buch`);
    (kataUnits.find((u) => u.id === `kata-${id}`) || { lessons: [] }).lessons.forEach((l) => {
      if (l.learn || l.lernen !== `#/ansage/${id}/liste`) errors.push(`${l.id}: Lektion soll nur im Quiz stehen (lernen: Liste im Kata-Trainer)`);
    });
    if (!SK.kataListe(k).includes(`data-n="${k.moves}"`)) errors.push(`${id}: Liste der Bewegungen unvollständig`);
    [...k.continuous.flat(), ...k.slow].forEach((n) => { if (n < 1 || n > k.moves) errors.push(`${id}: Bewegung ${n} ausserhalb`); });
    // Aufteilung für die Bewegungskarten: jede Technik muss Teile ergeben, Höhen nur noch im Label
    k.seq.forEach((r) => {
      const mp = SK.moveParts(r[2]);
      if (!mp) {
        if (!/^(Kao |Jotai|Rechte|Linker|Rechter|Migi Ashi-jiku)/.test(r[2])) errors.push(`${id} ${r[0]}: Technik nicht aufgeteilt: ${r[2]}`);
        return;
      }
      const all = mp.l.concat(mp.r, mp.b, mp.f);
      if (!all.length) errors.push(`${id} ${r[0]}: keine Hand/kein Bein erkannt: ${r[2]}`);
      all.forEach((p) => {
        if (!p.t || /undefined/.test(p.t)) errors.push(`${id} ${r[0]}: leerer Teil: ${r[2]}`);
        if (/(^| )(Jodan|Chudan|Gedan)( |$)/.test(p.t) && p.t !== { J: 'Jodan', C: 'Chudan', G: 'Gedan' }[p.h]) errors.push(`${id} ${r[0]}: Höhe doppelt im Text „${p.t}“`);
        if (/\b(Hidari|Migi)$/.test(p.t)) errors.push(`${id} ${r[0]}: Seitenangabe ohne Technik „${p.t}“`);
      });
    });
  }

  // Kata-Ansage: Zeitplan mit allen Bewegungen, Zeiten steigend, Zählwörter vorhanden
  SK.ansageKata().forEach((id) => {
    const k = SK.kata[id];
    if (!k.ansage.kana) errors.push(`${id}: Ansage ohne Namen (Kana)`);
    // Bodenkarte: je Bewegung zwei Füße mit Zahlen, Richtungen in Grad, Drehungen in Achteln (Diagonalen), höchstens eine ganze Drehung
    const a = k.ansage;
    if (!a.page || !Array.isArray(a.lines)) errors.push(`${id}: Bodenkarte ohne Buchseite oder Linien`);
    if (!a.moves || a.moves.length !== k.moves) errors.push(`${id}: Bodenkarte hat ${a.moves ? a.moves.length : 0} statt ${k.moves} Stellungen`);
    [a.rei, a.yoi, a.naore, a.end].concat(a.moves || []).forEach((p, i) => {
      const ok = p && p.f && p.f.length === 2 && p.f.every((f) => f.length === 4 && f.every(Number.isFinite)) && Number.isFinite(p.body) && p.h;
      if (!ok) errors.push(`${id}: Stellung ${i} unvollständig`);
      else if (p.turn && (p.turn % 45 || Math.abs(p.turn) > 360)) errors.push(`${id}: Stellung ${i} Drehung ${p.turn}`);
      else if (p.via && !(p.via.length === 4 && [0, 1].includes(p.via[0]) && p.via.every(Number.isFinite))) errors.push(`${id}: Stellung ${i} Zwischenstellung unvollständig`);
    });
    // Saubere Stände: Kiba- und Heisoku-dachi mit parallelen Füßen, Musubi-dachi mit Spitzen ±30°
    const sp = SK.ansagePoses(k);
    [['Musubi-dachi', sp.rei], ['Musubi-dachi', sp.end]].concat(sp.moves.map((p, n) => [k.seq[n][1], p])).forEach(([st, p], n) => {
      const [l, r] = p.f.map((f) => f[2]);
      if (/kiba|heisoku/i.test(st) && l !== r) errors.push(`${id}: Stellung ${n} ${st} – Füße nicht parallel`);
      if (/musubi/i.test(st) && (r - l + 360) % 360 !== 60) errors.push(`${id}: Stellung ${n} ${st} – Spitzen nicht ±30°`);
    });
    [true, false].flatMap((frame) => SK.ansageBeats.map((beat) => [frame, beat])).forEach(([frame, beat]) => {
      const tl = SK.ansageTimeline(k, beat, frame);
      const moves = tl.filter((s) => s.kind === 'move');
      if (moves.length !== k.moves) errors.push(`${id}: Ansage hat ${moves.length} statt ${k.moves} Bewegungen`);
      tl.forEach((s, i) => {
        if (i && !(s.t > tl[i - 1].t)) errors.push(`${id}: Ansage-Zeit ${i} nicht steigend`);
        if (!s.kana || !s.say || !s.ro) errors.push(`${id}: Ansage ${i} ohne Zählwort`);
        if (s.kind === 'move' && s.ro !== SK.ansageCount(((s.n - 1) % 10) + 1).ro) errors.push(`${id}: Bewegung ${s.n} nicht bis 10 gezählt`);
        // „Stand bleibt“: kein Fuß darf auf der Karte wandern
        if (s.kind === 'move' && /^(Langsam: )?Stand bleibt/.test(s.pose.h) && s.pose.f.some((f, j) => f.slice(0, 3).some((v, m) => v !== s.prev.f[j][m]))) errors.push(`${id}: Bewegung ${s.n} – Stand bleibt, Füße wandern`);
      });
    });
  });

  // Begriffe-Trainer: Die Quiz-Bedeutung darf den Namen nicht verraten (kein eigener Namensteil außer Gattungswörtern).
  {
    const GATTUNG = new Set(['dachi', 'zuki', 'geri', 'uchi', 'uke', 'kamae', 'barai', 'ashi']);
    const words = (x) => x.toLowerCase().split(/[^a-zäöüß]+/).filter((w) => w.length >= 3);
    SK.glossary.forEach((e) => {
      const dw = words(e.qde);
      const leak = words(e.t).filter((w) => !GATTUNG.has(w) && dw.some((d) => d.startsWith(w)));
      if (leak.length) errors.push(`Begriffe-Trainer „${e.t}“: Bedeutung verrät den Namen (${leak.join(', ')}) – Quiz-Text in QUIZ (data/glossary.js) ergänzen`);
    });
  }

  // Lexikon: erstes Vorkommen in den Kata (SK.glossaryErst) – Bewegung nennt die Technik, keine frühere Bewegung tut es
  {
    const norm = (x) => x.toLowerCase().replace(/-/g, '');
    const has = (txt, name) => norm(name).split(/\s+/).every((w) => norm(txt).split(/[^a-z]+/).some((t) => t.includes(w)));
    const text = (e, r) => (e.cat === 'stand' ? r[1] : `${r[2]} ${r[4] || ''}`);
    const names = new Set(SK.glossary.map((e) => e.t));
    Object.keys(SK.glossaryErst).forEach((t) => { if (!names.has(t)) errors.push(`Lexikon-Erstvorkommen: „${t}“ gibt es im Lexikon nicht`); });
    SK.glossary.filter((e) => e.erst).forEach((e) => {
      const z = e.erst, k = SK.kata[z.kata];
      const r = k && k.seq[z.n - 1];
      if (!r) return errors.push(`Lexikon „${e.t}“: ${z.kata} ${z.n} gibt es nicht`);
      const name = z.wort || z.buch || e.t;
      if (!has(text(e, r), name)) errors.push(`Lexikon „${e.t}“: ${k.name} ${z.n} enthält „${name}“ nicht`);
      if (z.wort) return;
      for (const id of SK.kataOrder) {
        if (id === z.kata) {
          const fr = SK.kata[id].seq.find((x) => x[0] < z.n && has(text(e, x), name));
          if (fr) errors.push(`Lexikon „${e.t}“: kommt schon in ${SK.kata[id].name} ${fr[0]} vor`);
          break;
        }
        const fr = SK.kata[id].seq.find((x) => has(text(e, x), name));
        if (fr) { errors.push(`Lexikon „${e.t}“: kommt schon in ${SK.kata[id].name} ${fr[0]} vor`); break; }
      }
    });
  }
  // Lexikon: jeder Begriff hat eine Lesung für die Aussprache (Wortteile in LESUNG, data/glossary.js) und seine Fragen im
  // Begriffe-Trainer; jeder Begriff mit Bild hat eine eigene Bildfrage (gl-…-c) – in deren Karteikasten zählen die Karteikarten
  {
    const qids = new Set(SK.questions.map((q) => q.id));
    SK.glossary.forEach((e) => {
      if (!e.kana || !/^[\u3041-\u3096ー、]+$/.test(e.kana)) errors.push(`Lexikon „${e.t}“: Lesung für die Aussprache fehlt – Wortteil in LESUNG (data/glossary.js) ergänzen`);
      // Kurzbeschreibung der Karteikarten: vorhanden, kürzer als ein Absatz, und sie verrät den Namen nicht
      const kurz = SK.glossaryKurz(e);
      if (!kurz || kurz.length > 130) errors.push(`Lexikon „${e.t}“: Kurzbeschreibung für die Karteikarten fehlt oder ist zu lang (${kurz.length} Zeichen)`);
      if (e.t.toLowerCase().split(/[^a-zäöüß]+/).some((w) => w.length >= 4 && !['dachi', 'zuki', 'geri', 'uchi', 'kamae', 'barai', 'ashi'].includes(w) && kurz.toLowerCase().includes(w))) errors.push(`Lexikon „${e.t}“: Kurzbeschreibung verrät den Namen („${kurz}“)`);
      ['a', 'b'].concat(e.img ? ['c'] : []).forEach((x) => { if (!qids.has(`${SK.glossaryId(e)}-${x}`)) errors.push(`Lexikon „${e.t}“: Frage ${SK.glossaryId(e)}-${x} fehlt${x === 'c' ? ' (Karteikarten; zwei Begriffe mit demselben Bild?)' : ''}`); });
    });
  }
  // Lexikon „Kommt vor in …“: jede Stelle gibt es im Kata-Trainer, und das erste Vorkommen (SK.glossaryErst) ist die erste davon.
  // Die Prüfung oben vergleicht den ganzen Buchnamen und übersieht dieselbe Technik mit anderem Zusatz
  // (Gedan-kakiwake: „Ryote …“ in Hangetsu 10, aber schon „Ryoken …“ in Jion 30) – diese hier geht vom Begriff aus.
  {
    let mit = 0;
    SK.glossary.forEach((e) => {
      const v = SK.glossaryVorkommen(e);
      if (v.length) mit++;
      v.forEach(({ k, ns }) => {
        if (!k.ansage) errors.push(`Lexikon „${e.t}“: Vorkommen in ${k.name} ohne Kata-Trainer`);
        ns.forEach((n) => { if (!(n >= 1 && n <= k.moves)) errors.push(`Lexikon „${e.t}“: Vorkommen ${k.name} ${n} gibt es nicht`); });
      });
      if (e.erst && !(v.length && v[0].k.id === e.erst.kata && v[0].ns[0] === e.erst.n)) errors.push(`Lexikon „${e.t}“: erstes Vorkommen in ERST (${e.erst.kata} ${e.erst.n}) ist nicht die erste Stelle in „Kommt vor in“ (${v.length ? `${v[0].k.id} ${v[0].ns[0]}` : 'keine'})`);
    });
    // Techniken, die das Buch als Kombination beschreibt (SK.glossaryMuster): Begriff bekannt, Muster trifft Bewegungen
    Object.keys(SK.glossaryMuster).forEach((t) => {
      const e = SK.glossary.find((x) => x.t === t);
      if (!e) errors.push(`Lexikon-Muster: „${t}“ gibt es im Lexikon nicht`);
      else if (!SK.glossaryVorkommen(e).length) errors.push(`Lexikon-Muster „${t}“ trifft keine Bewegung`);
    });
    out.push(`Lexikon: ${SK.glossary.length} Begriffe, ${mit} mit Stellen in den Kata`);
  }
  for (let n = 1; n <= 65; n++) {
    const c = SK.ansageCount(n);
    if (!c.kana || !c.kan || /undefined/.test(Object.values(c).join())) errors.push(`Zählwort ${n} fehlerhaft`);
  }

  const ids = new Set();
  const perUnit = {};
  for (const q of SK.questions) {
    if (ids.has(q.id)) errors.push(`doppelte ID ${q.id}`);
    ids.add(q.id);
    const u = lessons.get(q.lesson);
    if (!u) { errors.push(`${q.id}: Lektion ${q.lesson} fehlt`); continue; }
    perUnit[u.title] = (perUnit[u.title] || 0) + 1;
    if (!Array.isArray(q.options) || q.options.length < 2) errors.push(`${q.id}: zu wenige Optionen`);
    if (new Set(q.options).size !== q.options.length) errors.push(`${q.id}: doppelte Optionen: ${q.options.join(' | ')}`);
    if (q.type === 'mc' && !(q.answer >= 0 && q.answer < q.options.length)) errors.push(`${q.id}: answer ungültig`);
    if (q.type === 'mc' && q.options.length < 3) errors.push(`${q.id}: nur ${q.options.length} Optionen`);
    if (q.type === 'multi' && (!q.answer.length || q.answer.some((i) => i >= q.options.length))) errors.push(`${q.id}: multi answer ungültig`);
    if (q.type === 'order' && q.options.length < 3) errors.push(`${q.id}: order zu kurz`);
    if (u.kind === 'kata' && !/, (S\. [\divx]|Vorwort)/.test(q.src)) errors.push(`${q.id}: Kata-Frage ohne Buchseitenangabe (${q.src})`);
    if (q.g && SK.gradeIndex(q.g) < 0) errors.push(`${q.id}: unbekannter Grad ${q.g}`);
  }

  // Prüfungsprogramm: jede Seite braucht Kihon, Kata und Kumite; Kata-Verweise müssen im Buch existieren
  SK.grades.concat([SK.higherDan]).forEach((g) => {
    if (!g.kihon || !g.kihon.items.length || g.kihon.items.some((l) => !Array.isArray(l) || !l.length || l.some((t) => typeof t !== 'string' || !t))) errors.push(`${g.id}: Kihon unvollständig`);
    if (!g.kataProg || !g.kataProg.items.length) errors.push(`${g.id}: Kata fehlt`);
    if (!g.kumite || !g.kumite.form || !(g.kumite.angriff || g.kumite.text)) errors.push(`${g.id}: Kumite unvollständig`);
    (g.kata || []).forEach((k) => { if (!lessons.has(`${k}-ueberblick`)) errors.push(`${g.id}: Kata ${k} nicht im Kata-Wissen`); });
    ((g.kihon && g.kihon.ref) || []).forEach((id) => { if (SK.gradeIndex(id) < 0) errors.push(`${g.id}: Verweis auf unbekannten Grad ${id}`); });
  });

  SK.idCollisions.forEach((id) => errors.push(`${id}: gleiche Frage mit gleicher Lösung mehrfach in der Lektion`));

  // Zusatzzeilen im Lexikon (data/glossary.js, ZUSATZ) gehören zu einem vorhandenen Begriff
  Object.keys(SK.glossaryZusatz || {}).forEach((t) => { if (!SK.glossary.some((e) => e.t === t)) errors.push(`Lexikon-Zusatz: „${t}“ gibt es im Lexikon nicht`); });

  // Jede Grafik im Lexikon und in den Lektionen hat ein Bild: 3D-Figur oder SVG-Grafik
  const hasPic = (key) => SK.fig3d.known(key) || !!SK.gfx.byKey(key);
  SK.glossary.forEach((e) => e.img && !hasPic(e.img.key) && errors.push(`Lexikon ${e.t}: weder 3D-Figur noch Grafik (${e.img.key})`));
  units.forEach((u) => u.lessons.forEach((l) => {
    const html = String(l.learn || '');
    (html.match(/data-gfx="[^"]+"/g) || []).map((m) => m.slice(10, -1)).forEach((key) => !hasPic(key) && errors.push(`${l.id}: weder 3D-Figur noch Grafik (${key})`));
  }));

  // Keine SVG-Grafik als Rückfall: wo es eine 3D-Figur gibt, gibt es kein SVG (ohne WebGL 2 bleibt das Bild leer).
  // Ausnahme, weil das SVG etwas anderes zeigt: Fußbilder der Stände (st:).
  const SVG_NEBEN_3D = /^st:/;
  Object.keys(SK.fig3dDefs || {}).forEach((key) => {
    if (!SVG_NEBEN_3D.test(key) && SK.gfx.byKey(key)) errors.push(`${key}: SVG-Grafik neben der 3D-Figur – Rückfall-SVGs gibt es nicht mehr (CLAUDE.md, 3D-Figuren)`);
  });

  // Körperwaffen einheitlich: jede Karte mit gezeichnetem Bild im selben Format (js/graphics-waffen.js), keine 3D-Figur,
  // keine Stellen in den Kata; die Legende ist als Beschriftung markiert (das Quizbild lässt sie weg)
  SK.glossary.filter((e) => e.cat === 'waffe').forEach((e) => {
    if (!e.img || !/^wp:/.test(e.img.key)) return errors.push(`Körperwaffe ${e.t}: kein gezeichnetes Bild (wp:…)`);
    if (SK.fig3d.known(e.img.key)) errors.push(`Körperwaffe ${e.t}: 3D-Figur – Körperwaffen werden gezeichnet (CLAUDE.md)`);
    const svg = e.img();
    if (!svg.includes('viewBox="0 0 240 240"')) errors.push(`Körperwaffe ${e.t}: Bild nicht im Format 240 × 240`);
    if (!svg.includes('<g data-tag="1">') || SK.gfx.plainSvg(e.img).includes('data-tag')) errors.push(`Körperwaffe ${e.t}: Legende fehlt oder bleibt im Quizbild stehen`);
    if (SK.glossaryTextHtml(e).includes('lex-vor')) errors.push(`Körperwaffe ${e.t}: Karte zeigt Stellen in den Kata`);
  });
  Object.keys(SK.gfx.WEAPONS).forEach((k) => {
    const ids = SK.gfx.WEAPONS[k]().match(/ id="[^"]+"/g) || [];
    if (new Set(ids).size !== ids.length) errors.push(`Körperwaffe ${k}: doppelte Kennung im Bild`);
  });

  // 3D-Figuren: jede Pose rechenbar, Standfüße erreichen ihren Platz
  const F3 = window.Figur3D;
  // Bildqualität: „automatisch“ wird bei langsamen Bildern gröber und bei schnellen wieder schärfer, Pausen zählen nicht;
  // „flüssig“ hält die frühere Grenze. Einstellung und gelernter Wert werden danach zurückgesetzt.
  {
    const Q = F3.quality;
    const keep = ['shotokan-sensai-bildqualitaet', 'shotokan-sensai-bildpunkte'].map((k) => [k, localStorage.getItem(k)]);
    const mode = Q.mode();
    Q.set('auto');
    let t = 1e7;
    const feed = (gap, n) => { for (let i = 0; i < n; i++) { t += gap; Q.tick(t, Q.moving()); } };
    Q.begin();
    feed(2000, 1);
    const a = Q.moving();
    feed(15, 11);
    Q.begin();
    feed(5000, 1);
    feed(15, 1);
    if (Q.moving() < a) errors.push('Bildqualität: eine Pause zwischen zwei Bewegungen macht die Auflösung gröber');
    // drei Bilder sofort, dann ein langer Hänger: im Mittel langsam
    for (let i = 0; i < 3; i++) { feed(17, 3); feed(400, 1); }
    if (!(Q.moving() < a)) errors.push('Bildqualität: Hänger nach schnellen Bildern machen die Auflösung nicht gröber');
    feed(40, 13);
    const b = Q.moving();
    if (!(b < a)) errors.push('Bildqualität: langsame Bilder machen die Auflösung nicht gröber');
    feed(10, 12 * 12);
    if (!(Q.moving() > b)) errors.push('Bildqualität: schnelle Bilder machen die Auflösung nicht wieder schärfer');
    Q.set('fluessig');
    if (Q.moving() !== 260000 || Q.still() !== null) errors.push('Bildqualität: „flüssig“ weicht von der früheren Grenze ab');
    Q.set('scharf');
    if (Q.moving() !== Infinity) errors.push('Bildqualität: „scharf“ begrenzt die Auflösung');
    Q.set(mode);
    keep.forEach(([k, v]) => { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); });
  }
  Object.entries(SK.fig3dDefs || {}).forEach(([key, d]) => {
    const tl = F3.timeline(d.keys, d.fix);
    for (let i = 0; i <= 10; i++) {
      const P = tl(i / 10);
      const J = F3.solve(P);
      if (/null|NaN/.test(JSON.stringify(J))) { errors.push(`3D ${key}: ungültige Werte bei t=${i / 10}`); break; }
      ['L', 'R'].forEach((s) => {
        const a = J['ankle' + s];
        if (P[s].y < 0.1 && Math.hypot(a[0] - P[s].x, a[1] - P[s].y, a[2] - P[s].z) > 0.02) errors.push(`3D ${key}: Standfuß ${s} unerreichbar bei t=${i / 10}`);
      });
    }
    if (d.eff && !(d.eff in F3.solve(tl(0)))) errors.push(`3D ${key}: unbekannter Bahnpunkt ${d.eff}`);
    if (d.hit && !(d.hit.at in F3.solve(tl(0)))) errors.push(`3D ${key}: unbekannter Trefferpunkt ${d.hit.at}`);
    // Trefferfläche: bekannt und in jedem Bild als Punkt auf der richtigen Seite rechenbar
    if (d.hit && d.hit.fl) {
      const e = SK.fig3d.entry(key);
      for (let i = 0; i <= 10; i++) {
        const sp = SK.fig3d.spots(e, F3.solve(tl(i / 10)));
        if (!sp || sp.length !== d.hit.sides.length || /null|NaN/.test(JSON.stringify(sp))) { errors.push(`3D ${key}: Trefferfläche ${d.hit.fl} nicht rechenbar`); break; }
      }
    }
  });
  out.push(`3D-Figuren: ${Object.keys(SK.fig3dDefs || {}).length}`);

  // Kata als Figur (Kata-Trainer, Ansicht „Figur“): für jede freigegebene Kata ist der ganze Ablauf rechenbar – im
  // Trainingstempo und im schnellsten Tempo –, jede Technik und jeder Stand hat eine Figur, Füße erreichen ihren Platz.
  // Vorschau-Kata werden genauso geprüft, damit eine zurückgestellte Kata nicht unbemerkt kaputtgeht.
  SK.kataFigur.KATA.concat(SK.kataFigur.VORSCHAU).forEach((id) => {
    const k = SK.kata[id];
    if (!k || !k.ansage) { errors.push(`Kata-Figur ${id}: Kata ohne Ansage`); return; }
    [2, Math.min(...SK.ansageBeats)].forEach((beat) => {
      const a = SK.kataFigur.build(k, { beat });
      a.warn.concat(SK.kataFigur.check(a, 30)).slice(0, 5).forEach((w) => errors.push(`Kata-Figur ${k.name} (${beat === 2 ? 'Training' : 'schnell'}): ${w}`));
      const tl = SK.ansageTimeline(k, beat, true);
      if (a.ends.length !== tl.length || a.ends.some((e, i) => e < tl[i].t || (tl[i + 1] && e > tl[i + 1].t))) errors.push(`Kata-Figur ${k.name}: Bewegungen passen nicht in den Takt der Ansage`);
    });
  });
  out.push(`Kata als Figur: ${SK.kataFigur.KATA.join(', ')}${SK.kataFigur.VORSCHAU.length ? ` · Vorschau: ${SK.kataFigur.VORSCHAU.join(', ')}` : ''}`);

  // Sprunggelenk: die Sohle zeigt nie zum eigenen Knie. Winkel zwischen Sohle und Unterschenkel (vom Knie weg): 0° im Stand,
  // um 90° bei gestrecktem Fuß (Seiza) – über F3.SOHLE_MAX (110°) geht anatomisch nicht. Zwischenbilder begrenzt die Figur selbst
  // (figur3d.js, solve); die Schlüsselbilder müssen von sich aus darunter liegen. Dazu darf der Fuß beim Überblenden nicht springen
  // (sonst hätte die Begrenzung einen Ruck erzeugt oder die Sohle wäre umgeschlagen).
  const SPRUNG = 25;
  Object.entries(SK.fig3dDefs || {}).forEach(([key, d]) => {
    const tl = F3.timeline(d.keys, d.fix);
    ['L', 'R'].forEach((s) => {
      d.keys.forEach((k, i) => {
        const w = F3.solve(tl(k.t))['soleKnee' + s];
        if (w > F3.SOHLE_MAX) errors.push(`3D ${key}: Bild ${i + 1} – Sohle ${s} zeigt zum Knie (${Math.round(w)}°, höchstens ${F3.SOHLE_MAX}°)`);
      });
      const t0 = d.keys[0].t;
      const t1 = d.keys[d.keys.length - 1].t;
      let prev = null;
      let worst = null;
      for (let i = 0; i <= 200; i++) {
        const t = t0 + ((t1 - t0) * i) / 200;
        const so = F3.solve(tl(t))['sole' + s];
        if (prev) {
          const j = (Math.acos(Math.max(-1, Math.min(1, so[0] * prev[0] + so[1] * prev[1] + so[2] * prev[2]))) * 180) / Math.PI;
          if (j > SPRUNG && (!worst || j > worst.j)) worst = { j, t };
        }
        prev = so;
      }
      if (worst) errors.push(`3D ${key}: Fuß ${s} springt beim Überblenden (Sohle um ${Math.round(worst.j)}° bei t=${worst.t.toFixed(3)})`);
    });
  });

  // Pose-Editor: gezogene Punkte landen dort, wo der Finger sie hinschiebt
  if (SK.poseEditor && F3) {
    const PE = SK.poseEditor;
    const P = F3.full(SK.fig3d.entry('tc:age-zuki').pose(1));
    const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 0.002;
    const J0 = F3.solve(P);
    const wH = [J0.wristR[0] + 0.05, J0.wristR[1] - 0.2, J0.wristR[2] - 0.1];
    PE.setPoint(P, 'hR', wH);
    if (!near(F3.solve(P).wristR, wH)) errors.push('Pose-Editor: Hand folgt dem Finger nicht');
    const wF = [J0.ankleL[0] + 0.1, 0.075, J0.ankleL[2] - 0.05];
    PE.setPoint(P, 'fL', wF);
    if (!near(F3.solve(P).ankleL, wF)) errors.push('Pose-Editor: Fuß folgt dem Finger nicht');
    // Fuß kippen und Knie eindrehen: eingestellter Winkel wird wieder gelesen, auch nach Drehen des Fußes
    [-120, -35, 60, 150].forEach((a) => {
      PE.setFootRoll(P.R, 'R', a);
      if (Math.abs(PE.footRoll(P.R, 'R') - a) > 0.5) errors.push(`Pose-Editor: Fuß kippen ${a}° liest ${PE.footRoll(P.R, 'R').toFixed(1)}°`);
      PE.setLegTwist(P, 'L', a / 2);
      if (Math.abs(PE.legTwist(P, 'L') - a / 2) > 1) errors.push(`Pose-Editor: Knie eindrehen ${a / 2}° liest ${PE.legTwist(P, 'L').toFixed(1)}°`);
    });
    // Ellbogen abspreizen: Arm gebeugt (Hand vor der Brust), Winkel wird wieder gelesen
    P.hR = [-0.05, -0.1, 0.3];
    [-40, 0, 45, 90].forEach((a) => {
      PE.setElbowSpread(P, 'R', a);
      if (Math.abs(PE.elbowSpread(P, 'R') - a) > 1) errors.push(`Pose-Editor: Ellbogen abspreizen ${a}° liest ${PE.elbowSpread(P, 'R').toFixed(1)}°`);
    });
    const d = PE.diff(P);
    if (!d.hR || !d.L || d.oL != null) errors.push('Pose-Editor: Ausgabe der geänderten Werte falsch');
  }

  // Zählung (data/kata-bausteine.js): Bausteine – jede Zahl passt zur Technik der Spalte, auch in den Wiederholungen;
  // „Teil 1“-Zellen stehen im Buch als Teil 1/zuvor der nächsten Bewegung. Regeln mit Beispielen, Abweichungen.
  if (SK.bausteine && SK.zaehlung) {
    const Z = SK.zaehlung;
    SK.bausteine.forEach((b) => {
      const ids = new Set();
      b.spalten.forEach((s, i) => {
        if (!(s.tech instanceof RegExp)) errors.push(`Baustein ${b.id}: Spalte ${i + 1} ohne Technik-Muster`);
      });
      b.zeilen.forEach((r) => {
        const k = SK.kata[r.kata];
        if (!k) return errors.push(`Baustein ${b.id}: Kata ${r.kata} fehlt`);
        if (r.z.length !== b.spalten.length) return errors.push(`Baustein ${b.id} ${r.kata}: ${r.z.length} Zellen statt ${b.spalten.length}`);
        const cells = r.z.map(Z.zelle);
        [0].concat(r.auch || []).forEach((d) => {
          cells.forEach((c, i) => {
            if (!c) return;
            const s = b.spalten[i];
            const wo = `Baustein ${b.id} ${k.name} (+${d}) Spalte „${s.name}“`;
            if (c.ohne) {
              const nx = Z.naechste(cells, i);
              if (nx == null) return errors.push(`${wo}: ohne Zahl, aber keine Zahl danach`);
              const r4 = k.seq[nx + d - 1] && k.seq[nx + d - 1][4];
              if (c.teil && !(r4 && /Teil 1|zuvor/.test(r4) && s.tech.test(r4))) errors.push(`${wo}: im Buch nicht als Teil der ${nx + d} genannt`);
              if (c.mit && !s.tech.test(Z.technik(k, nx + d))) errors.push(`${wo}: steckt laut Buch nicht in der ${nx + d}`);
              return;
            }
            c.n.forEach((n) => {
              if (!k.seq[n + d - 1]) errors.push(`${wo}: Bewegung ${n + d} fehlt`);
              else if (!s.tech.test(Z.technik(k, n + d))) errors.push(`${wo}: Bewegung ${n + d} ist „${k.seq[n + d - 1][2]}“`);
            });
          });
        });
        ids.add(`${r.kata}|${cells.map((c) => (c ? c.n.join(',') : '')).join('/')}`);
      });
      if (ids.size !== b.zeilen.length) errors.push(`Baustein ${b.id}: doppelte Zeile`);
      const l = lessons.get(`kz-${b.id}`) && lessons.get(`kz-${b.id}`).lessons.find((x) => x.id === `kz-${b.id}`);
      if (!l || l.lernen !== Z.REGELN || l.learn) errors.push(`Baustein ${b.id}: Lektion soll nur im Quiz stehen (lernen: Regeln im Kata-Trainer)`);
      if (!SK.questions.some((q) => q.lesson === `kz-${b.id}`)) errors.push(`Baustein ${b.id}: keine Quizfragen`);
    });
    const regelIds = new Set(SK.zaehlRegeln.map((r) => r.id));
    SK.zaehlRegeln.forEach((r) => Z.regelHtml(r.id).includes(r.titel) || errors.push(`Zählregel ${r.id}: Fenster ohne Text`));
    if (!Z.regelnHtml().includes(SK.zaehlRegeln[SK.zaehlRegeln.length - 1].titel)) errors.push('Zählregeln: Übersicht unvollständig');
    if (regelIds.size !== SK.zaehlRegeln.length || regelIds.has(undefined)) errors.push('Zählregeln: Kennung fehlt oder doppelt');
    SK.zaehlRegeln.forEach((r, i) => {
      [r.bsp, r.falle && r.falle.bsp].filter(Boolean).forEach((bsp) => {
        const k = SK.kata[bsp[0]];
        if (!k || bsp[1].some((n) => typeof n === 'number' && !k.seq[n - 1])) errors.push(`Zählregel ${i + 1}: Beispiel fehlt in der Kata`);
      });
    });
    // Abweichungen: Bewegungen vorhanden, Regel bekannt, höchstens eine je Bewegung; „vor“: der Schritt ohne eigene Zahl
    // steht im Buch als Teil 1/zuvor dieser Bewegung oder in einem Baustein ohne Zahl vor ihr
    const ohneVor = (kid, n) => /(^|; )(Teil 1: |zuvor )/.test(SK.kata[kid].seq[n - 1][4] || '') || SK.bausteine.some((b) => b.zeilen.some((r) => r.kata === kid
      && [0].concat(r.auch || []).some((d) => r.z.map(Z.zelle).some((c, i, cells) => c && c.ohne && !c.mit && Z.naechste(cells, i) + d === n))));
    SK.abweichungen.forEach((a) => {
      const k = SK.kata[a.kata];
      const wo = `Abweichung ${k ? k.name : a.kata} ${a.n.join(', ')}`;
      if (!k) return errors.push(`${wo}: Kata fehlt`);
      if (!a.text) errors.push(`${wo}: Text fehlt`);
      [].concat(a.regel).forEach((r) => regelIds.has(r) || errors.push(`${wo}: Regel ${r} fehlt`));
      a.n.forEach((n) => {
        if (!k.seq[n - 1]) return errors.push(`${wo}: Bewegung ${n} fehlt`);
        if (a.vor && !ohneVor(a.kata, n)) errors.push(`${wo}: vor der ${n} steht laut Buch kein Schritt ohne eigene Zahl`);
      });
    });
    // nur Regeln mit Abweichung: jede Regel wird von mindestens einer Kata verletzt
    const verletzt = new Set(SK.kataOrder.flatMap((id) => Z.abweichungen(SK.kata[id]).flatMap((x) => x.regel.map((r) => r.id))));
    SK.zaehlRegeln.forEach((r) => verletzt.has(r.id) || errors.push(`Zählregel „${r.titel}“: keine Kata weicht ab – gehört nicht in die Regeln`));
    SK.kataOrder.forEach((id) => {
      const k = SK.kata[id];
      const abw = Z.abweichungen(k);
      const ns = abw.flatMap((x) => x.n);
      if (new Set(ns).size !== ns.length) errors.push(`${k.name}: mehr als eine Abweichung an einer Bewegung`);
      if (!Z.karteHtml(k) !== !abw.length) errors.push(`${k.name}: Aufklapper „Sonderfälle“ ${abw.length ? 'leer' : 'ohne Sonderfälle'}`);
      // Hinweise im Kata-Trainer: Teile ohne Zahl genau an den Stellen mit „Teil 1“/„zuvor“, roter Punkt genau an den Abweichungen
      const h = Z.hinweise(k);
      k.seq.forEach((r) => {
        const teil = /(^|; )(Teil 1: |zuvor )/.test(r[4] || '');
        if (teil !== !!(h.get(r[0]) && h.get(r[0]).teil)) errors.push(`${k.name} ${r[0]}: Hinweis „Teil ohne Zahl“ falsch`);
        if (ns.includes(r[0]) !== !!(h.get(r[0]) && h.get(r[0]).abw)) errors.push(`${k.name} ${r[0]}: roter Punkt der Abweichung falsch`);
      });
    });
    const yondan = Z.abweichungen(SK.kata['heian-yondan']);
    if (!yondan.some((x) => x.art === 'mae-geri' && x.n.join() === '12,15,19') || Z.abweichungen(SK.kata['heian-nidan']).some((x) => x.art === 'mae-geri')) errors.push('Abweichungen: Mae-geri Jodan falsch erkannt');
  } else errors.push('Kata-Bausteine nicht geladen');

  out.push(`Fragen gesamt: ${SK.questions.length}`);
  out.push(`Kata-Fragen: ${SK.questions.filter((q) => lessons.get(q.lesson) && lessons.get(q.lesson).kind === 'kata').length}`);
  out.push(`Typen: ${['mc', 'multi', 'order'].map((t) => `${t}=${SK.questions.filter((q) => q.type === t).length}`).join(', ')}`);
  Object.entries(perUnit).forEach(([k, v]) => out.push(`  ${k}: ${v}`));
  out.push(`Kata-Ansage: ${SK.ansageKata().join(', ')}`);
  out.push(`Prüfungsprogramm: ${SK.grades.map((g) => `${g.id} ${g.kihon.items.length} Kihon`).join(', ')}`);
  out.push('');
  out.push(errors.length ? `FEHLER (${errors.length}):\n${errors.join('\n')}` : 'OK – keine Fehler');
  document.getElementById('out').textContent = out.join('\n');
  // Fertig-Markierung für tools/test/run.js
  document.documentElement.dataset.ergebnis = errors.length ? 'fehler' : 'ok';
})();
