/* Bewegungs-Editor (früher Pose-Editor): jedes Bild einer 3D-Figur von Hand einstellen (fürs Handy gebaut), dazu
   Zeitpunkte, Übergänge, Dauer, Kernbild und Kamera; die Werte als Text kopieren – zum Übernehmen in js/figur-posen.js
   oder zum Sichern (Import holt sie zurück). Der Editor merkt sich nichts: beim Schließen ist alles Ungesicherte weg.
   Einschalten im Profil (Karte „Bearbeiten-Modus“); dann steht in der Großansicht jeder Figur der Knopf „✎ Bearbeiten“, und im
   Kata-Trainer öffnet „✎ <Nummer>“ die angehaltene Bewegung einer Kata (openKata, Momentaufnahme aus SK.kataFigur.moment).
   Bedienung: Punkt antippen und ziehen (bewegt ihn in der Bildebene), daneben ziehen dreht die Ansicht,
   zwei Finger zoomen. Feinarbeit mit den Reglern des gewählten Körperteils. */
(function () {
  'use strict';
  const E = window.Figur3D;
  if (!E || !window.SK) return;
  const { add, sub, mul, norm } = E.v;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const esc = (s) => SK.util.esc(s);

  /* ---------- Einschalten, Entwürfe ---------- */
  const FLAG = 'sk-pose-editor';
  // Frühere Fassungen merkten sich Entwürfe; der Editor vergisst jetzt alles beim Schließen (Arbeit über Export/Import sichern)
  const DRAFT = 'sk-pose-draft:';
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* ohne Speicher */ } },
  };
  const enabled = () => ls.get(FLAG) === '1';
  const setEnabled = (on) => ls.set(FLAG, on ? '1' : null);

  /* ---------- Umrechnen ---------- */
  // Weltpunkt → Brustkoordinaten (x links, y oben, z vorne; Ursprung Brustmitte), wie die Hände in den Posen
  const loc = (J, w) => { const d = sub(w, J.chest); return [dot(d, J.lc), dot(d, J.up), dot(d, J.fc)]; };
  const ANG = { yaw: 1, chest: 1, lean: 1, roll: 1, look: 1, nod: 1, tilt: 1, pitch: 1 };
  const rnd = (k, v) => (ANG[k] ? Math.round(v * 10) / 10 : Math.round(v * 1000) / 1000);
  function rounded(o, k) {
    if (typeof o === 'number') return rnd(k, o) || 0;
    if (Array.isArray(o)) return o.map((v) => rounded(v, k));
    const r = {};
    for (const key in o) r[key] = rounded(o[key], key);
    return r;
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // Nur Werte, die vom Grundwert der Figur abweichen (wie in js/figur-posen.js üblich)
  function diff(P) {
    const D = rounded(E.full({}));
    const R = rounded(P);
    const out = {};
    for (const k in R) {
      if (k === 'L' || k === 'R') {
        const f = {};
        for (const j in R[k]) if (!same(R[k][j], D[k][j])) f[j] = R[k][j];
        if (Object.keys(f).length) out[k] = f;
      } else if (!same(R[k], D[k])) out[k] = R[k];
    }
    return out;
  }
  const lit = (o) => JSON.stringify(o).replace(/"(\w+)":/g, '$1: ').replace(/,(?=[a-zA-Z"{[])/g, ', ');

  /* ---------- Körperteile ---------- */
  const PARTS = [
    { id: 'body', label: 'Körper', pt: (J) => J.pel },
    { id: 'head', label: 'Kopf', pt: (J) => add(J.head, mul(J.hf, 0.09)) },
    { id: 'hL', label: 'Hand links', s: 'L', pt: (J) => J.wristL },
    { id: 'hR', label: 'Hand rechts', s: 'R', pt: (J) => J.wristR },
    { id: 'eL', label: 'Ellbogen links', s: 'L', pt: (J) => J.elbowL },
    { id: 'eR', label: 'Ellbogen rechts', s: 'R', pt: (J) => J.elbowR },
    { id: 'fL', label: 'Fuß links', s: 'L', pt: (J) => J.ankleL },
    { id: 'fR', label: 'Fuß rechts', s: 'R', pt: (J) => J.ankleR },
    { id: 'kL', label: 'Knie links', s: 'L', pt: (J) => J.kneeL },
    { id: 'kR', label: 'Knie rechts', s: 'R', pt: (J) => J.kneeR },
  ];
  const partOf = (id) => PARTS.find((p) => p.id === id);
  // Was zu einem Körperteil gehört (für „Geändert:“ in der Ausgabe)
  const FIELDS = {
    body: ['pelvis', 'yaw', 'chest', 'lean', 'roll'],
    head: ['look', 'nod', 'tilt'],
    hL: ['hL', 'oL', 'pL', 'fL', 'qL'], hR: ['hR', 'oR', 'pR', 'fR', 'qR'], eL: ['eL'], eR: ['eR'],
    fL: ['L.x', 'L.y', 'L.z', 'L.yaw', 'L.pitch', 'L.tu', 'L.sole'], fR: ['R.x', 'R.y', 'R.z', 'R.yaw', 'R.pitch', 'R.tu', 'R.sole'],
    kL: ['L.kp'], kR: ['R.kp'],
  };
  const get = (P, f) => f.split('.').reduce((o, k) => o[k], P);

  // Gezogenen Punkt W (Welt) in die Pose übernehmen
  function setPoint(P, id, W) {
    const J = E.solve(P);
    const s = partOf(id).s;
    if (id === 'body') P.pelvis = [W[0], clamp(W[1], 0.3, 1.05), W[2]];
    else if (id === 'head') {
      // Kopf: der Punkt vor dem Gesicht zeigt, wohin er schaut (Blick waagerecht, Neigen aus der Höhe)
      const d = sub(W, J.neck);
      P.look = Math.round((Math.atan2(d[0], d[2]) * 180) / Math.PI);
      const el = (Math.atan2(d[1], Math.hypot(d[0], d[2])) * 180) / Math.PI;
      P.nod = clamp(Math.round((Math.atan2(0.07, 0.09) * 180) / Math.PI - el), -60, 60);
    }
    else if (id[0] === 'h') P['h' + s] = loc(J, W);
    else if (id[0] === 'e') {
      // Ellbogenrichtung: von der Schulter zum gewünschten Ellbogen, als Punkt um die Brust (Länge 0,6 = ganz vorgegeben)
      const d = norm(sub(W, J['sh' + s]));
      P['e' + s] = [dot(d, J.lc) * 0.6, dot(d, J.up) * 0.6, dot(d, J.fc) * 0.6];
    } else if (id[0] === 'f') Object.assign(P[s], { x: W[0], y: Math.max(0.075, W[1]), z: W[2] });
    else if (id[0] === 'k') P[s].kp = norm(sub(W, J['hip' + s]));
  }

  /* ---------- Drehungen um Längsachsen (Fuß, Bein) ---------- */
  const DEG = Math.PI / 180;
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const perp = (v, a) => sub(v, mul(a, dot(v, a)));
  const fwd = (deg) => [Math.sin(deg * DEG), 0, Math.cos(deg * DEG)];
  // Fußrichtung (Ferse → Zehen) und Sohle ohne Vorgabe, wie in figur3d.js
  function footAxes(F) {
    const fh = fwd(F.yaw);
    const dir = norm(add(mul(fh, Math.cos(F.pitch * DEG)), [0, Math.sin(F.pitch * DEG), 0]));
    let s0 = sub(mul(dir, dir[1]), [0, 1, 0]);
    s0 = Math.hypot(...s0) < 0.05 ? mul(fh, -1) : norm(s0);
    return { dir, s0, s90: cross(dir, s0) };
  }
  // Fuß kippen: Winkel der Sohle um die Fußachse; positiv = Sohle zeigt zur Körpermitte (wie beim Mawashi-geri: Sohle zum Ziel)
  const sgnIn = (s) => (s === 'L' ? -1 : 1);
  function footRoll(F, s) {
    if (Math.hypot(...F.sole) < 0.01) return 0;
    const { dir, s0, s90 } = footAxes(F);
    const v = perp(F.sole, dir);
    return (Math.atan2(dot(v, s90), dot(v, s0)) / DEG) * sgnIn(s);
  }
  function setFootRoll(F, s, deg) {
    const { s0, s90 } = footAxes(F);
    const a = deg * sgnIn(s) * DEG;
    F.sole = Math.abs(deg) < 0.5 ? [0, 0, 0] : add(mul(s0, Math.cos(a)), mul(s90, Math.sin(a)));
  }
  // Fuß drehen/neigen: das Kippen bleibt dabei erhalten (die Sohle dreht mit)
  const keepRoll = (F, s, fn) => { const r = footRoll(F, s); fn(); if (Math.hypot(...F.sole) > 0.01) setFootRoll(F, s, r); };
  // Bein eindrehen: Richtung des Knies um die Linie Hüfte → Knöchel; 0 = automatisch (über den Zehen), positiv = Knie nach innen
  function legAxes(P, s) {
    const J = E.solve(P);
    const a = norm(sub(J['ankle' + s], J['hip' + s]));
    let ref = perp(add(fwd(P[s].yaw), [0, 0.15, 0]), a);
    if (Math.hypot(...ref) < 1e-3) ref = perp([0, 0, 1], a);
    ref = norm(ref);
    return { J, a, ref, b: cross(a, ref) };
  }
  function legTwist(P, s) {
    const { J, a, ref, b } = legAxes(P, s);
    let v = perp(sub(J['knee' + s], J['hip' + s]), a);
    if (Math.hypot(...v) < 1e-3) { if (Math.hypot(...P[s].kp) < 0.01) return 0; v = perp(P[s].kp, a); }
    return (Math.atan2(dot(v, b), dot(v, ref)) / DEG) * (s === 'L' ? 1 : -1);
  }
  function setLegTwist(P, s, deg) {
    const { ref, b } = legAxes(P, s);
    const t = deg * (s === 'L' ? 1 : -1) * DEG;
    P[s].kp = add(mul(ref, Math.cos(t)), mul(b, Math.sin(t)));
  }

  // Ellbogen abspreizen: Lage des Ellbogens um die Linie Schulter → Hand; 0 = hängt nach unten, positiv = weg vom Körper (nach außen)
  function armAxes(P, s) {
    const J = E.solve(P);
    const sg = s === 'L' ? 1 : -1;
    const a = norm(sub(J['wrist' + s], J['sh' + s]));
    let ref = perp(mul(J.up, -1), a);
    if (Math.hypot(...ref) < 1e-3) ref = perp(mul(J.fc, -1), a);
    ref = norm(ref);
    let out = perp(perp(mul(J.lc, sg), a), ref);
    out = Math.hypot(...out) < 1e-3 ? cross(a, ref) : norm(out);
    return { J, a, ref, out };
  }
  function elbowSpread(P, s) {
    const { J, a, ref, out } = armAxes(P, s);
    let v = perp(sub(J['elbow' + s], J['sh' + s]), a);
    if (Math.hypot(...v) < 1e-3) {
      // Arm gestreckt: Richtung aus der Vorgabe
      const e = P['e' + s];
      if (Math.hypot(...e) < 0.01) return 0;
      v = perp(add(add(mul(J.lc, e[0]), mul(J.up, e[1])), mul(J.fc, e[2])), a);
    }
    return Math.atan2(dot(v, out), dot(v, ref)) / DEG;
  }
  function setElbowSpread(P, s, deg) {
    const { J, ref, out } = armAxes(P, s);
    const t = deg * DEG;
    const d = add(mul(ref, Math.cos(t)), mul(out, Math.sin(t)));
    P['e' + s] = [dot(d, J.lc) * 0.6, dot(d, J.up) * 0.6, dot(d, J.fc) * 0.6];
  }

  /* ---------- Regler je Körperteil ---------- */
  const DIRS = (s) => {
    const i = s === 'L' ? -1 : 1;
    return [['auto', 'automatisch', [0, 0, 0]], ['vorne', 'nach vorn', [0, 0, 1]], ['hinten', 'nach hinten', [0, 0, -1]], ['oben', 'nach oben', [0, 1, 0]],
      ['unten', 'nach unten', [0, -1, 0]], ['innen', 'zur Körpermitte', [i, 0, 0]], ['aussen', 'nach außen', [-i, 0, 0]]];
  };
  function controls(id, P) {
    const s = partOf(id).s;
    const R = (label, min, max, step, g, st, unit) => ({ t: 'range', label, min, max, step, get: g, set: st, unit });
    if (id === 'body') {
      return [
        R('Höhe Becken', 0.3, 1.05, 0.005, () => P.pelvis[1], (v) => (P.pelvis[1] = v), 'm'),
        R('Becken vor/zurück', P.pelvis[2] - 1, P.pelvis[2] + 1, 0.005, () => P.pelvis[2], (v) => (P.pelvis[2] = v), 'm'),
        R('Becken seitlich', P.pelvis[0] - 1, P.pelvis[0] + 1, 0.005, () => P.pelvis[0], (v) => (P.pelvis[0] = v), 'm'),
        R('Hüfte drehen', -180, 180, 1, () => P.yaw, (v) => (P.yaw = v), '°'),
        R('Oberkörper drehen', -90, 90, 1, () => P.chest, (v) => (P.chest = v), '°'),
        R('Vorlage', -30, 60, 1, () => P.lean, (v) => (P.lean = v), '°'),
        R('Seitneigung', -30, 30, 1, () => P.roll, (v) => (P.roll = v), '°'),
      ];
    }
    if (id === 'head') {
      return [
        R('Blick (Kopf drehen)', -180, 180, 1, () => P.look, (v) => (P.look = v), '°'),
        R('Kopf neigen (+ Kinn zur Brust)', -60, 60, 1, () => P.nod, (v) => (P.nod = v), '°'),
        R('Kopf kippen (+ zur linken Schulter)', -45, 45, 1, () => P.tilt, (v) => (P.tilt = v), '°'),
      ];
    }
    if (id[0] === 'h') {
      const h = P['h' + s];
      const open = () => P['o' + s] > 0.5;
      // gerade: ohne Vorgabe zeigen Finger bzw. Faust in Richtung des Unterarms (Verlängerung des Unterarms, figur3d.js) –
      // dafür muss auch das Abknicken der Faust frei sein, sonst folgen die Finger ihm
      const dirSel = (label, key, gerade) => ({
        t: 'select', label, opts: gerade ? [['auto', 'gerade (wie der Unterarm)']].concat(DIRS(s).slice(1)) : DIRS(s),
        get: () => { const v = P[key + s]; const m = DIRS(s).find((d) => same(d[2], v.map((x) => Math.round(x * 1000) / 1000))); return m ? m[0] : 'eigen'; },
        set: (v) => { const m = DIRS(s).find((d) => d[0] === v); if (!m) return; P[key + s] = m[2].slice(); if (gerade && v === 'auto') P['q' + s] = [0, 0, 0]; },
      });
      return [
        { t: 'select', label: 'Hand', opts: [['faust', 'Faust'], ['offen', 'offen']], get: () => (open() ? 'offen' : 'faust'), set: (v) => (P['o' + s] = v === 'offen' ? 1 : 0) },
        dirSel('Handfläche zeigt', 'p'),
        open() ? dirSel('Finger zeigen', 'f', true) : dirSel('Faust abgeknickt', 'q', true),
        R('seitlich (+ links)', -0.75, 0.75, 0.005, () => h[0], (v) => (P['h' + s][0] = v), 'm'),
        R('hoch/runter', -0.85, 0.75, 0.005, () => h[1], (v) => (P['h' + s][1] = v), 'm'),
        R('vor/zurück', -0.5, 0.8, 0.005, () => h[2], (v) => (P['h' + s][2] = v), 'm'),
        R('Ellbogen abspreizen (+ weg vom Körper)', -90, 180, 1, () => elbowSpread(P, s), (v) => setElbowSpread(P, s, v), '°'),
      ];
    }
    if (id[0] === 'f') {
      const F = P[s];
      return [
        R('Fuß drehen (Zehen links/rechts)', -180, 180, 1, () => F.yaw, (v) => keepRoll(F, s, () => (F.yaw = v)), '°'),
        R('Fuß neigen (Zehen hoch/runter)', -90, 90, 1, () => F.pitch, (v) => keepRoll(F, s, () => (F.pitch = v)), '°'),
        R('Fuß kippen (+ Sohle nach innen)', -180, 180, 1, () => footRoll(F, s), (v) => setFootRoll(F, s, v), '°'),
        R('Knie eindrehen (+ nach innen)', -180, 180, 1, () => legTwist(P, s), (v) => setLegTwist(P, s, v), '°'),
        R('Zehen hochziehen', 0, 1, 0.05, () => F.tu, (v) => (F.tu = v), ''),
        R('Höhe', 0.075, 2.2, 0.005, () => F.y, (v) => (F.y = v), 'm'),
        R('vor/zurück', F.z - 1, F.z + 1, 0.005, () => F.z, (v) => (F.z = v), 'm'),
        R('seitlich (+ links)', F.x - 1, F.x + 1, 0.005, () => F.x, (v) => (F.x = v), 'm'),
      ];
    }
    if (id[0] === 'k') {
      return [
        R('Knie eindrehen (+ nach innen)', -180, 180, 1, () => legTwist(P, s), (v) => setLegTwist(P, s, v), '°'),
        { t: 'button', label: 'Richtung wieder automatisch', help: 'Die Knierichtung wieder automatisch wählen lassen', run: () => (P[s].kp = [0, 0, 0]) },
      ];
    }
    // Ellbogen: Richtung abspreizen oder zurück auf automatisch (wie weit er vom Körper weg kann, hängt an der Lage der Hand)
    return [
      R('Ellbogen abspreizen (+ weg vom Körper)', -90, 180, 1, () => elbowSpread(P, s), (v) => setElbowSpread(P, s, v), '°'),
      { t: 'button', label: 'Richtung wieder automatisch', help: 'Die Ellbogenrichtung wieder automatisch wählen lassen', run: () => (P['e' + s] = [0, 0, 0]) },
    ];
  }

  /* ---------- Dialog ---------- */
  let S = null; // Zustand des offenen Editors
  function dialog() {
    let d = document.querySelector('.pe-dlg');
    if (d) return d;
    d = document.createElement('dialog');
    d.className = 'f3d-dlg pe-dlg';
    d.setAttribute('aria-label', 'Bewegungs-Editor');
    const touch = matchMedia('(pointer: coarse)').matches;
    const HELP = touch ? '1 Finger auf einem Punkt: ziehen · 1 Finger daneben: Ansicht drehen · 2 Finger: zoomen und verschieben' : 'Punkt ziehen: bewegen · daneben ziehen: Ansicht drehen · rechte Maustaste oder Umschalt: verschieben · Mausrad: zoomen';
    const pm = (cls, label, st) => `<div class="pe-ctl"><button type="button" class="pe-pm" data-pm="${cls}"${st ? ` data-st="${st}"` : ''} data-d="-1" aria-label="${label} weniger" title="${label}: einen Schritt weniger">−</button><input type="range" class="${cls}" aria-label="${label}"><button type="button" class="pe-pm" data-pm="${cls}"${st ? ` data-st="${st}"` : ''} data-d="1" aria-label="${label} mehr" title="${label}: einen Schritt mehr">+</button></div>`;
    d.innerHTML = `<div class="f3d-dlg-head"><button type="button" class="pe-sm pe-back" data-pe="back" hidden></button><b class="f3d-dlg-title"></b><button type="button" class="f3d-dlg-x pe-fullbtn" data-pe="full" aria-pressed="false" aria-label="Vollbild" title="Editor über das ganze Fenster">⛶</button><button type="button" class="f3d-dlg-x pe-close" aria-label="Schließen" title="Editor schließen – alles nicht Kopierte geht verloren">✕</button></div>
<div class="pe-main"><div class="pe-left">
<div class="pe-stage"><canvas class="pe-cv"></canvas>
<div class="pe-tools"><button type="button" class="pe-tb" data-pe="v-front" title="Figur von vorn ansehen (eingepasst)">Vorne</button><button type="button" class="pe-tb" data-pe="v-side" title="Figur von der Seite ansehen (eingepasst)">Seite</button><button type="button" class="pe-tb" data-pe="v-top" title="Figur von oben ansehen (eingepasst)">Oben</button><button type="button" class="pe-tb" data-pe="hide" aria-pressed="false" title="Anfasspunkte und Linien aus- bzw. einblenden">Punkte aus</button></div>
<button type="button" class="pe-tb pe-helpbtn" data-pe="help" aria-expanded="false" aria-label="Bedienung" title="Bedienung anzeigen">?</button>
<p class="pe-helptext" hidden>${HELP}</p>
<span class="pe-cam" aria-hidden="true"></span></div>
<div class="pe-grip" title="Ziehen: Bild höher oder niedriger" aria-hidden="true"></div>
<div class="pe-tl"><button type="button" class="pe-rb" data-pe="play"></button><button type="button" class="pe-rb" data-pe="stop" aria-label="Stopp" title="Stopp: Abspielen beenden und zum gewählten Bild zurück">■</button><button type="button" class="pe-rb pe-slow" data-pe="slow" aria-pressed="false" aria-label="Zeitlupe" title="Zeitlupe: beim Abspielen mit ▶ viermal langsamer (ändert die Bewegung nicht)">¼×</button><button type="button" class="pe-rb" data-pe="fprev" aria-label="Bild davor" title="Bild davor">‹</button><div class="pe-trackwrap"><div class="pe-track" role="radiogroup" aria-label="Bilder der Bewegung"></div><span class="pe-trackpad" aria-hidden="true"></span></div><button type="button" class="pe-rb" data-pe="fnext" aria-label="nächstes Bild" title="Nächstes Bild">›</button><button type="button" class="pe-rb pe-star" data-pe="fbest"></button><button type="button" class="pe-rb pe-ins" data-pe="ins">+</button></div>
</div>
<div class="pe-side">
<div class="pe-tabs" role="tablist"><button type="button" class="pe-tab" role="tab" data-tab="bild" title="Zeitpunkt, Übergang, Dauer und Kernbild des gezeigten Bildes">Bild</button><button type="button" class="pe-tab" role="tab" data-tab="koerper" title="Körperteile des gezeigten Bildes einstellen">Körper</button><button type="button" class="pe-tab" role="tab" data-tab="treffer" title="Rot markierte Trefferfläche: welche Fläche, welche Seite, genaue Lage und Größe">Treffer</button><button type="button" class="pe-tab" role="tab" data-tab="ausgabe" title="Text der ganzen Bewegung zum Kopieren, Import">Ausgabe</button></div>
<div class="pe-pane" data-pane="bild">
<div class="pe-ph"><h3 class="pe-bh"></h3><button type="button" class="pe-sm" data-pe="undo" aria-label="Rückgängig" title="Letzte Änderung an diesem Bild rückgängig">↶</button><button type="button" class="pe-sm" data-pe="orig" title="Dieses Bild zurück auf den Stand der App (Pose, Zeitpunkt und Übergang)">Original</button></div>
<p class="pe-finfo small"></p>
<div class="pe-kinfo" hidden></div>
<div class="pe-movonly">
<label class="pe-row"><span>Übergang zu diesem Bild</span><select class="pe-te" title="Wie die Figur zu diesem Bild kommt">${Object.entries(EASE_UI).map(([v, l]) => `<option value="${v}" title="${esc(EASE_HELP[v])}">${esc(l)}</option>`).join('')}</select></label>
${easeGuide()}
<details class="pe-copy"><summary>Pose übernehmen …</summary>
<div class="pe-cprow"><label class="pe-row"><span>Von Bild</span><select class="pe-cpsrc" aria-label="Pose übernehmen von Bild"></select></label><label class="pe-cpmir"><input type="checkbox" class="pe-cpm"> gespiegelt (links ↔ rechts)</label><button type="button" class="pe-wide" data-pe="cpgo" title="Die ganze Pose des gewählten Bildes in das gezeigte Bild übernehmen – Zeitpunkt und Übergang bleiben">In dieses Bild übernehmen</button></div>
<p class="small muted">Nur die Pose – Zeitpunkt und Übergang bleiben. ↶ nimmt es zurück. Einzelne Körperteile: im Reiter Körper.${touch ? '' : ' Tastatur: Strg+C kopiert die Pose des gezeigten Bildes, Strg+V fügt sie ein, Strg+Umschalt+V gespiegelt.'}</p></details>
<div class="pe-tbrow pe-pauserow" hidden><span><span class="pe-pl">Halten in diesem Bild</span> <b class="pe-pv"></b></span><button type="button" class="pe-pm" data-pe="pz-" aria-label="Halten kürzer" title="Die Figur verharrt in diesem Bild 0,05 s kürzer">−</button><button type="button" class="pe-pm" data-pe="pz+" aria-label="Halten länger" title="Die Figur verharrt in diesem Bild 0,05 s länger (die Bilder danach rücken mit)">+</button></div>
<p class="pe-total"></p>
<div class="pe-ttouch"><div class="pe-tbrow"><span>Zeit vom Bild davor <b class="pe-tsv"></b></span><button type="button" class="pe-pm" data-pe="seg-" aria-label="Zeit vom Bild davor kürzer" title="0,05 s kürzer">−</button><button type="button" class="pe-pm" data-pe="seg+" aria-label="Zeit vom Bild davor länger" title="0,05 s länger">+</button></div><div class="pe-tbrow"><span>Ganze Bewegung <b class="pe-ttv"></b></span><button type="button" class="pe-pm" data-pe="tot-" aria-label="Ganze Bewegung schneller" title="Ganze Bewegung 0,05 s kürzer (alle Abschnitte gleichmäßig)">−</button><button type="button" class="pe-pm" data-pe="tot+" aria-label="Ganze Bewegung langsamer" title="Ganze Bewegung 0,05 s länger (alle Abschnitte gleichmäßig)">+</button></div><p class="small muted">Die Bilder danach rücken mit. Auf der Zeitleiste: Punkt antippen wählt das Bild, wischen verschiebt die Leiste.</p></div>
<p class="pe-tthint small muted">Zeit ändern: den Punkt auf der Zeitleiste ziehen; die Bilder danach rücken mit. Ganze Bewegung schneller oder langsamer: den Griff am Ende der Zeitleiste ziehen. Mit der Tastatur: ← / → für das gewählte Bild.</p>
</div>
<div class="pe-camrow"><span class="pe-camv small"></span><button type="button" class="pe-wide" data-pe="camset" title="Die Ansicht, wie du die Figur gerade siehst (Drehung und Neigung), als Kamera fürs Kernbild in die Ausgabe übernehmen">Ansicht als Kamera fürs Kernbild</button><button type="button" class="pe-wide" data-pe="camreset" title="Wieder die Kamera der App verwenden; die Ansicht im Editor bleibt, wie sie ist">Zurück auf App-Kamera</button></div>
</div>
<div class="pe-pane" data-pane="koerper">
<div class="pe-ph"><h3 class="pe-kh"></h3><button type="button" class="pe-sm" data-pe="undo" aria-label="Rückgängig" title="Letzte Änderung an diesem Bild rückgängig">↶</button><button type="button" class="pe-sm" data-pe="orig" title="Dieses Bild zurück auf den Stand der App (Pose, Zeitpunkt und Übergang)">Original</button></div>
<p class="pe-parthint small muted">Anderes Körperteil: seinen Punkt im Bild antippen.</p>
<div class="pe-panel"></div></div>
<div class="pe-pane" data-pane="treffer">
<div class="pe-ph"><h3>Trefferfläche</h3><button type="button" class="pe-sm" data-pe="horig" title="Trefferfläche zurück auf den Stand der App">Original</button></div>
<p class="small muted">Der rote Fleck sitzt fest am Körperteil und gilt für die ganze Bewegung. Verschieben in cm am Körperteil.</p>
<div class="pe-panel pe-hpanel"></div></div>
<div class="pe-pane" data-pane="ausgabe">
<button type="button" class="pe-wide" data-pe="imp" title="Einen früher kopierten Text einfügen und weiterbearbeiten">Importieren</button>
<div class="pe-imp" hidden><textarea class="pe-imptext" rows="5" aria-label="Text zum Importieren" placeholder="Kopierten Text des Bewegungs-Editors hier einfügen"></textarea><div class="pe-acts"><button type="button" class="btn" data-pe="impok" title="Posen, Zeitpunkte, Übergänge, Dauer, Kernbild und Kamera aus dem Text übernehmen">Übernehmen</button><button type="button" class="pe-wide" data-pe="impx" title="Import abbrechen">Abbrechen</button></div></div>
<p class="pe-outhint small muted">Dieser Text kommt beim Kopieren in die Zwischenablage – alle Bilder der Bewegung, je mit dem, was geändert ist.</p><textarea class="pe-text" readonly aria-label="Bewegung als Text"></textarea></div>
<div class="pe-sticky"><p class="pe-msg muted small" aria-live="polite"></p><button type="button" class="btn" data-pe="copy" title="Den Text in die Zwischenablage kopieren – zum Einfügen im Chat oder zum Sichern (später mit „Importieren“ zurückholen)">Kopieren</button></div>
</div></div>`;
    document.body.appendChild(d);
    d.querySelector('.pe-close').addEventListener('click', () => {
      if (dirty() && !window.confirm('Editor schließen? Deine Änderungen sind noch nicht kopiert. (Beim nächsten Öffnen dieser Bewegung lassen sie sich wiederherstellen.)')) return;
      d.close();
    });
    // Esc schließt nicht, solange Änderungen nicht kopiert sind (versehentlich gedrückt) – Schließen dann nur mit ✕
    const noEsc = () => { const m = d.querySelector('.pe-msg'); if (m) m.textContent = 'Esc schließt den Editor nicht, solange Änderungen nicht kopiert sind – zum Schließen ✕.'; };
    d.addEventListener('cancel', (ev) => { if (dirty()) { ev.preventDefault(); noEsc(); } });
    d.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && dirty()) { ev.preventDefault(); noEsc(); } });
    d.addEventListener('close', () => {
      // Schon wieder geöffnet (Schließen und Öffnen im selben Augenblick): den neuen Stand behalten
      if (d.open) return;
      // Nicht kopierte Änderungen merken: beim nächsten Öffnen derselben Bewegung wiederherstellbar (bis die Seite neu lädt)
      if (dirty()) LAST = { id: S.id, text: S.text };
      S = null;
      d.classList.remove('pe-full');
      document.documentElement.classList.remove('pe-fs');
    });
    d.addEventListener('click', onClick);
    // Touch: Zeitleiste mit Mindestabstand (seitlich wischbar), Regler nur bei seitlichem Wischen
    d.classList.toggle('pe-coarse', touch);
    bindStage(d.querySelector('.pe-stage'));
    bindTrack(d.querySelector('.pe-track'));
    bindGrip(d.querySelector('.pe-grip'), d);
    // Pfeiltasten (PC): Zeit vom Bild davor in 0,05-s-Schritten
    // Strg+C / Strg+V (PC): Pose des gezeigten Bildes kopieren und in ein anderes Bild einfügen (mit Umschalt gespiegelt)
    d.addEventListener('keydown', (ev) => {
      if (!S || !(ev.ctrlKey || ev.metaKey) || !/^[cv]$/i.test(ev.key)) return;
      if (ev.target.closest('input, textarea, select') || String(window.getSelection() || '')) return;
      const msg = S.dlg.querySelector('.pe-msg');
      ev.preventDefault();
      if (ev.key.toLowerCase() === 'c') {
        S.clip = { P: clone(S.P), k: S.k };
        msg.textContent = `Pose von Bild ${nr(S.k)} kopiert – in einem anderen Bild mit Strg+V einfügen.`;
      } else if (S.clip) {
        applyPose(S.clip.P, ev.shiftKey, null);
        msg.textContent = `Pose von Bild ${nr(S.clip.k)}${ev.shiftKey ? ' gespiegelt' : ''} eingefügt (↶ nimmt es zurück).`;
      } else msg.textContent = 'Noch keine Pose kopiert (Strg+C im Bild, das du kopieren willst).';
    });
    d.addEventListener('keydown', (ev) => {
      if (!S || S.kata || S.k === 0 || S.keys.length < 2 || !/^Arrow(Left|Right)$/.test(ev.key)) return;
      if (ev.target.closest('input, textarea, select')) return;
      ev.preventDefault();
      const seg = (S.tm[S.k].t - S.tm[S.k - 1].t) * S.dur;
      setSeg(S.k, clamp(Math.round((seg + (ev.key === 'ArrowRight' ? 0.05 : -0.05)) * 20) / 20, 0.05, 3));
    });
    // Leertaste (PC): abspielen bzw. anhalten
    d.addEventListener('keydown', (ev) => {
      if (!S || S.keys.length < 2 || ev.key !== ' ' || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (ev.target.closest('input, textarea, select, button')) return;
      ev.preventDefault();
      play();
    });
    d.querySelector('.pe-te').addEventListener('change', (ev) => { S.tm[S.k].e = ev.target.value; timing(); });
    // Handy gedreht (Hoch-/Querformat): Einstellungen wandern unter bzw. neben die Figur, die Figur neu einpassen.
    // Andere Größenänderungen (z. B. Adressleiste) lassen Drehung und Zoom in Ruhe.
    let portrait = innerHeight > innerWidth;
    window.addEventListener('resize', () => {
      if (!S) return;
      const p = innerHeight > innerWidth;
      if (p !== portrait) { portrait = p; S.fit = true; }
      draw();
    });
    return d;
  }

  // Bewegungen: jedes Schlüsselbild (keys in js/figur-posen.js) lässt sich bearbeiten, Start ist das Kernbild.
  // Geänderte Bilder bleiben beim Wechseln erhalten und landen alle zusammen in der Ausgabe.
  // opt.def: eigener Ablauf (Bewegung einer Kata, Ablauf nur für Kata); opt.kata: Bewegung einer Kata (openKata);
  // opt.back: von dort aus geöffnet – „←“ führt zurück
  function open(key, title, opt) {
    opt = opt || {};
    const id = String(key).split(':').slice(0, 2).join(':');
    const e = SK.fig3d.entry(id, opt.def);
    const best = e.d.best == null ? 1 : e.d.best;
    // Eigene Liste: Halten fügt Bilder ein oder entfernt sie – die Bewegung der App bleibt unberührt
    const keys = e.d.keys.slice();
    const frames = keys.map((k) => E.full(k.p));
    // Kernbild: Schlüsselbild an der Zeit „best“ (sonst das nächstgelegene)
    let k0 = 0;
    keys.forEach((k, i) => { if (Math.abs(k.t - best) <= Math.abs(keys[k0].t - best)) k0 = i; });
    const edits = {};
    // Alte Entwürfe früherer Fassungen aufräumen
    try { Object.keys(localStorage).filter((k) => k.startsWith(DRAFT)).forEach((k) => localStorage.removeItem(k)); } catch (err) { /* ohne Speicher */ }
    const k0app = k0;
    // Timing: Zeitpunkt und Übergang je Bild, Dauer der ganzen Bewegung (änderbar, landen in der Ausgabe)
    const tk = keys.map((k) => ({ t: k.t, e: k.e || 'io' }));
    const tm = tk.map((x) => Object.assign({}, x));
    const dur0 = e.d.dur || 1.6;
    const d = dialog();
    S = { id, title: title || id, e, keys, frames, k0, k0app, kcam: null, tk, tm, dur0, dur: dur0, speed: 1, best, edits, undos: {}, sel: 'body', cam: Object.assign({}, e.cam, { target: e.cam.target.slice() }), dlg: d, mirrored: String(key).endsWith(':m'), fit: true, kata: opt.kata || null, back: opt.back || null };
    d.classList.toggle('pe-kata', !!S.kata);
    const bb = d.querySelector('.pe-back');
    bb.hidden = !S.back;
    if (S.back) {
      bb.textContent = `← ${S.back.M.kata.name} ${S.back.M.n}`;
      bb.title = `Zurück zur Bewegung ${S.back.M.n} der ${S.back.M.kata.name}`;
    }
    // Gehaltene Bilder: gleiche Pose wie das Bild davor – im Editor kein eigenes Bild, sondern „Halten“ beim Bild davor
    // (beim ersten Bild: „Pause am Anfang“). Bleiben mindestens zwei Bilder übrig.
    S.hid = new Set();
    for (let i = 1; i < keys.length; i++) if (same(rounded(frames[i]), rounded(frames[i - 1]))) S.hid.add(i);
    if (keys.length - S.hid.size < 2) S.hid.clear();
    S.hit0 = hitOf(e.d.hit);
    S.hit = S.hit0 && clone(S.hit0);
    S.hitAll = false;
    hpanel();
    d.querySelector('.f3d-dlg-title').textContent = `✎ ${S.title}`;
    const hb = d.querySelector('[data-pe="hide"]');
    hb.setAttribute('aria-pressed', 'false');
    hb.textContent = 'Punkte aus';
    d.querySelector('.pe-imp').hidden = true;
    // Standbild: keine Zeitleiste, kein Timing
    d.querySelector('.pe-tl').hidden = keys.length < 2;
    d.querySelector('.pe-movonly').hidden = keys.length < 2;
    tab(S.kata && TAB === 'treffer' ? 'koerper' : TAB);
    kinfo();
    d.querySelector('.pe-msg').textContent = '';
    if (!d.open) d.showModal();
    goFrame(k0);
    S.clean = S.text;
    if (LAST && LAST.id === id && LAST.text !== S.text) d.querySelector('.pe-msg').innerHTML = 'Nicht kopierte Änderungen vom letzten Mal: <button type="button" class="pe-sm" data-pe="restore">Wiederherstellen</button>';
    requestAnimationFrame(() => draw());
  }
  // Bewegung einer Kata (Momentaufnahme aus SK.kataFigur.moment): die Bilder Start, Ausholen …, Ende (★), Zurück im
  // Körperrahmen der Endstellung. Die Zeitleiste zeigt die Bilder ungefähr in ihren echten Abständen; Zeiten und Übergänge sind fest,
  // ▶ spielt die Bewegung, wie sie in der App läuft. Die Füße lassen sich nur im Bild „Ende“ verschieben (davor gehören sie
  // zur Bewegung davor bzw. zum gerechneten Schritt). Die Ausgabe nennt Kata, Bewegung, Herkunft und „Gilt für“.
  // Spur der Zeitleiste ↔ Anteil der echten Bewegung (Abspielen, Spulen). Jeder Abstand bekommt einen festen Teil (damit
  // dicht liegende Bilder sich noch treffen lassen) und einen Teil nach seiner echten Dauer – lange Lücken sehen lang aus
  const SPUR_FEST = 0.4;
  function kataSpur(M) {
    const n = M.frames.length;
    const span = M.t1 - M.t0 || 1;
    const real = M.frames.map((f) => (f.t - M.t0) / span);
    let acc = 0;
    const even = real.map((r, i) => {
      if (i) acc += SPUR_FEST / (n - 1) + (1 - SPUR_FEST) * (r - real[i - 1]);
      return Math.round(acc * 1e4) / 1e4;
    });
    if (n > 1) even[n - 1] = 1;
    const map = (xs, ys) => (u) => {
      if (n < 2) return u;
      let i = 0;
      while (i < n - 2 && u > xs[i + 1]) i++;
      const w = xs[i + 1] - xs[i] || 1;
      return clamp(ys[i] + ((u - xs[i]) / w) * (ys[i + 1] - ys[i]), 0, 1);
    };
    return { even, real, end: M.frames.findIndex((f) => f.ende), names: M.frames.map((f) => f.name), toTrack: map(real, even), fromTrack: map(even, real) };
  }
  function openKata(M0, was) {
    // eigene Liste der Bilder: eingefügte Bilder kommen hinein (und bleiben für „←“ aus dem Arm-Ablauf erhalten)
    const M = Object.assign({}, M0, { frames: M0.frames.map((f) => Object.assign({}, f)) });
    const sp = kataSpur(M);
    const keys = M.frames.map((f, i) => Object.assign({ t: sp.even[i], p: M.at(f.t), e: i ? 'io' : undefined }, f.neu ? { neu: true } : {}));
    const def = { keys, best: keys[sp.end].t, dur: M.t1 - M.t0 || 1, view: 'front3' };
    open(`kb:${M.kata.id}-${M.n}`, `${M.kata.name} ${M.n}`, {
      def,
      kata: Object.assign({ M, gilt: (was && was.gilt) || 'hier' }, sp),
    });
    if (was && was.dirty) {
      const r = importText(was.text);
      S.dlg.querySelector('.pe-msg').textContent = /^Importiert/.test(r) ? 'Deine Änderungen an dieser Bewegung sind wieder da.' : r;
    }
  }
  const zahl2 = (v) => v.toFixed(2).replace('.', ',');
  // Kata: echte Abstände zwischen den Bildern unter der Zeitleiste (die Punkte stehen nur ungefähr so weit auseinander, damit sie sich
  // treffen lassen – die Zahlen zeigen, wie dicht sie in Wirklichkeit liegen; zu dicht für ein weiteres Bild: markiert)
  function kataGaps() {
    const M = S.kata.M;
    const ev = S.kata.even;
    return M.frames.slice(1).map((f, j) => {
      const g = f.t - M.frames[j].t;
      const eng = g < 2 * MIN_KATA + 0.005;
      // (zu schmal für die Zahl: nur ein Punkt, die Zahl steht im Hinweis)
      const schmal = ev[j + 1] - ev[j] < 0.07;
      return `<span class="pe-gap${eng ? ' eng' : ''}" data-a="${ev[j]}" data-b="${ev[j + 1]}" title="${esc(S.kata.names[j])} → ${esc(S.kata.names[j + 1])}: ${zahl2(g)} s${eng ? ' – zu dicht für ein weiteres Bild' : ''}">${schmal ? '•' : zahl2(g)}</span>`;
    }).join('');
  }
  // Füße nur im Bild „Ende“ beweglich
  const footLocked = (id) => !!(S && S.kata && S.k !== S.kata.end && (id === 'fL' || id === 'fR'));
  // Reiter Bild bei einer Kata: woher die Bewegung kommt, „Gilt für“, Arm-Ablauf öffnen
  function kinfo() {
    const box = S.dlg.querySelector('.pe-kinfo');
    box.hidden = !S.kata;
    if (!S.kata) { box.innerHTML = ''; return; }
    const M = S.kata.M;
    const q = M.quelle;
    const self = `${M.kata.name} ${M.n}`;
    const use = q && q.def ? SK.kataFigur.nutzung(q.def).filter((x) => x !== self) : [];
    const auch = [use.length ? `auch in ${use.join(', ')}` : '', q && q.lexikon ? 'im Lexikon' : ''].filter(Boolean).join(' und ');
    const arme = q && q.def
      ? `Ablauf <code>${esc(q.def)}</code> (${q.lexikon ? 'Lexikon' : 'nur für Kata'})${q.gespiegelt ? ', hier gespiegelt' : ''}${q.tritt ? `, Tritt <code>${esc(q.tritt)}</code>` : ''}${auch ? `<br><span class="muted">${esc(auch)}</span>` : '<br><span class="muted">kommt nur hier vor</span>'}`
      : 'keine eigene Technik der Figur';
    const g = S.kata.gilt;
    const canOpen = q && q.def && SK.kataFigur.defOf(q.def);
    box.innerHTML = `<h4>Woher kommt das?</h4>
<p class="small"><b>Bewegung ${M.n}:</b> ${esc(M.stand || '')} · ${esc(M.tech || '')}</p>
<p class="small"><b>Arme:</b> ${arme}</p>
<p class="small"><b>Stand:</b> ${esc(M.stand || '–')} – Stand der Figur <code>${esc(M.standFigur || '?')}</code> auf den Plätzen der Bodenkarte. Die Füße lassen sich nur im Bild „Ende“ verschieben.</p>
<div class="pe-row"><span>Gilt für</span><div class="pe-gilt" role="group" aria-label="Gilt für"><button type="button" data-pe="gilt-hier" aria-pressed="${g === 'hier'}" title="Nur diese Stelle dieser Kata ändern">nur hier</button><button type="button" data-pe="gilt-ueberall" aria-pressed="${g === 'ueberall'}" title="Den Ablauf bzw. Stand selbst ändern – überall, wo er vorkommt">überall</button></div></div>
${canOpen ? `<button type="button" class="pe-wide" data-pe="kdef" title="Den Arm-Ablauf selbst im Editor öffnen (← führt hierher zurück)">Arm-Ablauf öffnen (${esc(q.def)})</button>` : ''}
<p class="small muted">▶ zeigt die Bewegung, wie sie in der App läuft, mit deinen Änderungen: zwischen zwei Bildern gehen sie weich ineinander über. Zeiten und Übergänge lassen sich hier nicht ändern.</p>
<p class="small muted">Stimmt der Weg zwischen zwei Bildern nicht: den Balken dorthin ziehen und mit + in der Zeitleiste ein Bild einfügen, dann ändern – die Wege davor und danach gehen durch diese Pose (Füße bleiben fest). − entfernt ein eingefügtes Bild wieder.</p>`;
  }
  // Gleiche Pose wie das Bild davor (Halten): beim Bearbeiten beide meinen
  const holdOf = (i) => { let j = i; while (j > 0 && same(rounded(S.frames[j - 1]), rounded(S.frames[i]))) j--; return j; };
  // Pause am Anfang: ist Bild 2 nur das stehende Bild 1 (Halten vor der Bewegung), zeigt der Editor es nicht als eigenes
  // Bild, sondern als Einstellung „Pause am Anfang“ (im Reiter Bild beim ersten Bild). Nummern zählen dann ohne dieses Bild.
  const isHid = (i) => !!(S && S.hid && S.hid.has(i));
  const shown = (i) => !isHid(i);
  const PZ = () => isHid(1);
  // Bild, zu dem ein gehaltenes Bild gehört; Nummer zählt nur gezeigte Bilder
  const ownerOf = (i) => { let j = i; while (j > 0 && isHid(j)) j--; return j; };
  const nr = (i) => { let c = 0; for (let j = 0; j <= ownerOf(i); j++) if (!isHid(j)) c++; return c; };
  const nTot = () => S.keys.length - S.hid.size;
  const showList = () => S.keys.map((_, i) => i).filter(shown);
  // Halten: letztes gehaltenes Bild und Dauer in Sekunden
  const holdEnd = (i) => { let j = i; while (isHid(j + 1)) j++; return j; };
  const holdSec = (i) => (S.tm[holdEnd(i)].t - S.tm[i].t) * S.dur;
  // Ungesicherte Änderungen: Ausgabe anders als beim Öffnen bzw. beim letzten Kopieren
  const dirty = () => !!(S && S.text != null && S.clean != null && S.text !== S.clean);
  let LAST = null;
  // Zeitleiste, Bildleiste und Reiter „Bild“ auf den Stand bringen: jedes Bild ist eine Marke an seinem Zeitpunkt
  // (★ Kernbild, gestrichelt = hält das Bild davor, rot = Übergang Kime); Klick wählt, Ziehen ändert den Zeitpunkt
  function frames() {
    const d = S.dlg;
    const n = S.keys.length;
    const ed = [...new Set(Object.keys(S.edits).map(Number).filter((i) => !same(rounded(S.edits[i]), rounded(S.frames[i]))).concat(S.keys.map((_, i) => i).filter(timingChanged)))].sort((x, y) => x - y);
    const h = holdOf(S.k);
    const isK = S.k === S.k0;
    const edS = ed.filter(shown);
    const head = S.kata ? `${S.kata.names[S.k]} · Bild ${nr(S.k)} von ${nTot()}${isK ? ' ★' : ''}` : n > 1 ? `Bild ${nr(S.k)} von ${nTot()}${isK ? ' · Kernbild ★' : ''}` : 'Standbild';
    d.querySelector('.pe-bh').textContent = head;
    d.querySelector('.pe-kh').textContent = `${partOf(S.sel).label}${S.kata ? ` · ${S.kata.names[S.k]}` : n > 1 ? ` · Bild ${nr(S.k)}${isK ? ' ★' : ''}` : ''}`;
    d.querySelector('.pe-finfo').innerHTML = [S.keys[S.k].neu ? 'eingefügtes Bild (− in der Zeitleiste entfernt es)' : '', isK && S.k0 !== S.k0app ? 'Kernbild neu gewählt' : '', h !== S.k ? `gleiche Pose wie Bild ${nr(h)}` : '', edS.length ? `<span class="pe-ed">geändert: Bild ${edS.map(nr).join(', ')}</span>` : ''].filter(Boolean).join(' · ');
    // Kamera fürs Kernbild: nur über den Knopf übernommen, Drehen zum Anschauen ändert nichts
    const kc = S.kcam || camInfo0();
    d.querySelector('.pe-camv').textContent = `Kamera ${n > 1 ? 'fürs Kernbild' : 'des Bildes'}: ${kc.y}° · ${kc.p}°${S.kcam ? ' (neu übernommen)' : ' (wie in der App)'}`;
    d.querySelector('[data-pe="camset"]').textContent = n > 1 ? 'Ansicht als Kamera fürs Kernbild' : 'Ansicht als Kamera übernehmen';
    d.querySelector('[data-pe="camreset"]').disabled = !S.kcam;
    if (n < 2) return;
    insBtn();
    fillSrc(d.querySelector('.pe-cpsrc'));
    const pb = d.querySelector('[data-pe="play"]');
    const run = S.play && !S.play.paused;
    pb.textContent = run ? '❚❚' : '▶';
    pb.setAttribute('aria-label', run ? 'Pause' : S.play ? 'Weiter abspielen' : 'Bewegung abspielen');
    pb.title = run ? 'Pause: an dieser Stelle anhalten (▶ spielt weiter)' : S.play ? 'Ab hier weiter abspielen' : `Bewegung mit allen Änderungen abspielen${S.speed < 1 ? ' – in Zeitlupe' : ''}`;
    d.querySelector('[data-pe="slow"]').setAttribute('aria-pressed', String(S.speed < 1));
    pb.setAttribute('aria-pressed', String(!!run));
    d.querySelector('[data-pe="stop"]').disabled = !S.play;
    d.querySelector('[data-pe="fprev"]').disabled = !showList().some((j) => j < S.k);
    d.querySelector('[data-pe="fnext"]').disabled = !showList().some((j) => j > S.k);
    d.querySelectorAll('[data-pe="fbest"]').forEach((b) => {
      b.textContent = isK ? '★' : '☆';
      b.setAttribute('aria-pressed', String(isK));
      b.setAttribute('aria-label', isK ? 'Kernbild' : 'Dieses Bild als Kernbild');
      b.title = isK ? 'Dieses Bild ist das Kernbild (das Standbild in der App)' : 'Dieses Bild zum Kernbild machen';
    });
    // Zeitleiste
    const tr = d.querySelector('.pe-track');
    // Maßstab: vom ersten bis zum letzten Bild (die Zeitleiste zeigt die tatsächliche Dauer)
    const sec = (t) => (t - S.tm[0].t) * S.dur;
    const total = sec(S.tm[n - 1].t);
    // Beim Ziehen bleibt der Maßstab vom Beginn des Ziehens, damit die Punkte nicht unter dem Finger wegspringen
    const scS = S.drag ? S.drag.scS : total || 1;
    const pos = (t) => `${clamp(sec(t) / scS, 0, 1) * 100}%`;
    const tipOf = (i, x, hold) => `Bild ${nr(i)} · nach ${sec(x.t).toFixed(2)} s${i ? ` · ${((x.t - S.tm[i - 1].t) * S.dur).toFixed(2)} s vom Bild davor · ${EASE_UI[x.e] || x.e}` : ''}${i === S.k0 ? ' · Kernbild' : ''}${hold ? ` · hält Bild ${nr(holdOf(i))}` : ''}${i ? ' – ziehen ändert die Zeit vom Bild davor, die Bilder danach rücken mit' : ''}`;
    tr.innerHTML = S.tm.map((x, i) => {
      if (!shown(i)) return `<span class="pe-pause" data-a="${S.tm[i - 1].t}" data-b="${x.t}" title="${ownerOf(i) === 0 ? 'Pause am Anfang' : `Bild ${nr(i)} hält`}: ${((x.t - S.tm[ownerOf(i)].t) * S.dur).toFixed(2)} s"></span>`;
      const seg = i && x.e === 'kime' ? `<span class="pe-seg" data-a="${S.tm[i - 1].t}" data-b="${x.t}"></span>` : '';
      const hold = i && holdOf(i) !== i;
      return `${seg}<button type="button" class="pe-mk${i === S.k ? ' sel' : ''}${i === S.k0 ? ' kern' : ''}${hold ? ' hold' : ''}${ed.includes(i) ? ' ed' : ''}${S.keys[i].neu ? ' neu' : ''}" role="radio" aria-checked="${i === S.k}" data-mk="${i}"${S.kata && !/^(Zwischenbild|Eingefügt)/.test(S.kata.names[i]) ? ` data-l="${esc(S.kata.names[i])}"` : ''} title="${S.kata ? esc(S.kata.names[i]) : tipOf(i, x, hold)}${S.keys[i].neu && !S.kata ? ' · eingefügt' : ''}"><span>${nr(i)}</span></button>`;
    }).join('') + (S.kata ? kataGaps() : '') + `<span class="pe-tick">0 s</span><button type="button" class="pe-endh" data-endh="1" title="Ziehen: ganze Bewegung gleichmäßig schneller (nach links) oder langsamer (nach rechts)"><b aria-hidden="true">⟷</b> ${total.toFixed(2)} s</button><span class="pe-head" hidden><span class="pe-hk" data-hk="1" title="Ziehen: die Bewegung vor- und zurückspulen"></span></span><span class="pe-dlab" hidden></span>`;
    // Balken: beim Abspielen (auch angehalten) an seiner Stelle, sonst beim gewählten Bild
    headAt(S.play ? S.play.u || 0 : (S.tm[S.k].t - S.tm[0].t) / (S.tm[n - 1].t - S.tm[0].t || 1));
    // Touch: so breit, dass auch die zwei dichtesten Punkte mindestens 28 px auseinanderliegen (höchstens 2400 px)
    if (d.classList.contains('pe-coarse')) {
      let minF = 1;
      const vis = S.tm.map((_, i) => i).filter(shown);
      for (let k = 1; k < vis.length; k++) minF = Math.min(minF, (S.tm[vis[k]].t - S.tm[vis[k - 1]].t) / (S.tm[n - 1].t - S.tm[0].t || 1));
      tr.style.minWidth = `${Math.round(Math.min(2400, Math.max(n * 34, 28 / Math.max(minF, 0.005))))}px`;
    }
    // gewähltes Bild sichtbar halten, wenn die Zeitleiste seitlich wischbar ist
    const wrap = tr.parentElement;
    if (wrap.scrollWidth > wrap.clientWidth + 2 && !S.drag) {
      requestAnimationFrame(() => {
        const sel = tr.querySelector('.pe-mk.sel');
        if (!sel) return;
        const a = sel.offsetLeft - wrap.scrollLeft;
        if (a < 24 || a > wrap.clientWidth - 24) wrap.scrollLeft = sel.offsetLeft - wrap.clientWidth / 2;
      });
    }
    // Lage per Skript (die Seite erlaubt keine style-Angaben im HTML)
    tr.querySelectorAll('[data-mk]').forEach((m) => (m.style.left = pos(S.tm[+m.dataset.mk].t)));
    tr.querySelectorAll('.pe-gap').forEach((g) => (g.style.left = `${((+g.dataset.a + +g.dataset.b) / 2) * 100}%`));
    tr.querySelectorAll('.pe-seg, .pe-pause').forEach((g) => { g.style.left = pos(+g.dataset.a); g.style.width = `${(((+g.dataset.b - +g.dataset.a) * S.dur) / scS) * 100}%`; });
    // Beim Ziehen: Zeit über dem Punkt bzw. Gesamtdauer über dem Griff
    if (S.drag && S.drag.label) {
      const lab = tr.querySelector('.pe-dlab');
      lab.hidden = false;
      lab.textContent = S.drag.label;
      lab.style.left = S.drag.end ? '100%' : pos(S.tm[S.drag.i].t);
    }
    // Reiter „Bild“
    const first = S.k === 0;
    const seg = first ? 0 : (S.tm[S.k].t - S.tm[S.k - 1].t) * S.dur;
    const pr = d.querySelector('.pe-pauserow');
    pr.hidden = false;
    d.querySelector('.pe-pl').textContent = first ? 'Pause am Anfang' : 'Halten in diesem Bild';
    d.querySelector('.pe-pv').textContent = `${holdSec(S.k).toFixed(2)} s`;
    d.querySelector('[data-pe="pz-"]').disabled = holdSec(S.k) < 0.001;
    d.querySelector('.pe-tsv').textContent = first ? '–' : `${seg.toFixed(2)} s`;
    d.querySelector('.pe-ttv').textContent = `${total.toFixed(2)} s`;
    d.querySelectorAll('[data-pe="seg-"], [data-pe="seg+"]').forEach((b) => (b.disabled = first));
    d.querySelector('.pe-total').textContent = `${first ? 'erstes Bild' : `${seg.toFixed(2)} s vom Bild davor${isHid(S.k - 1) ? ' (nach dem Halten)' : ''}`} · ganze Bewegung ${total.toFixed(2)} s`;
    const te = d.querySelector('.pe-te');
    te.disabled = first;
    te.value = S.tm[S.k].e in EASE_UI ? S.tm[S.k].e : 'io';
    te.title = first ? 'Das erste Bild hat keinen Übergang' : EASE_HELP[te.value];
    d.querySelectorAll('.pe-eh').forEach((x) => x.classList.toggle('on', !first && x.dataset.eh === te.value));
  }
  // Zeitleiste nur mit Punkten: antippen wählt das Bild; ziehen (ab 4 Pixel) ändert die Zeit vom Bild davor in
  // 0,05-s-Schritten, die Bilder danach rücken mit; der Griff am Ende streckt oder staucht die ganze Bewegung
  function bindTrack(tr) {
    const total = () => (S.tm[S.tm.length - 1].t - S.tm[0].t) * S.dur;
    const secOf = (i) => (S.tm[i].t - S.tm[0].t) * S.dur;
    let g = null;
    tr.addEventListener('pointerdown', (ev) => {
      if (!S) return;
      const touch = ev.pointerType === 'touch';
      // Griff am Balken: die Bewegung vor- und zurückspulen (bleibt dort angehalten, ▶ spielt von da weiter)
      if (ev.target.closest('[data-hk]')) {
        ev.preventDefault();
        g = { seek: true, id: ev.pointerId };
        tr.setPointerCapture(ev.pointerId);
        if (S.play && !S.play.paused) S.play.paused = true;
        const b = tr.getBoundingClientRect();
        const u = S.play ? (S.kata ? S.kata.toTrack(S.play.u) : S.play.u) : (ev.clientX - b.left) / b.width;
        if (!S.play) newRun().paused = true;
        frames();
        seek(u);
        return;
      }
      // Touch neben den Punkten oder auf dem Griff: die Zeitleiste seitlich wischen
      if (touch && !ev.target.closest('[data-mk]')) return;
      if (S.play) S.play = null;
      if (ev.target.closest('[data-endh]')) {
        ev.preventDefault();
        g = { end: true, armed: true, x0: ev.clientX, id: ev.pointerId, moved: false, tot0: total(), dur0: S.dur };
        tr.setPointerCapture(ev.pointerId);
        return;
      }
      // Punkt unter dem Finger, sonst der nächstgelegene (Maus)
      let m = ev.target.closest('[data-mk]');
      if (!m) {
        const b = tr.getBoundingClientRect();
        const at = ((ev.clientX - b.left) / b.width) * total();
        let best = 0;
        S.tm.forEach((x, k) => { if (shown(k) && Math.abs(secOf(k) - at) < Math.abs(secOf(best) - at)) best = k; });
        m = tr.querySelector(`[data-mk="${best}"]`);
        if (!m) return;
      }
      const i = +m.dataset.mk;
      if (!touch) {
        // Maus: sofort wählen und ziehen
        ev.preventDefault();
        if (i !== S.k) goFrame(i);
        g = { i, armed: !S.kata, x0: ev.clientX, y0: ev.clientY, id: ev.pointerId, moved: false };
        tr.setPointerCapture(ev.pointerId);
        return;
      }
      // Touch: nur antippen wählt das Bild, Wischen scrollt die Zeitleiste (Zeit ändern mit − / + im Reiter Bild)
      g = { i, touch: true, armed: false, x0: ev.clientX, y0: ev.clientY, id: ev.pointerId, moved: false };
    });
    // Touch: solange ein Punkt gezogen wird, darf die Zeitleiste nicht scrollen
    tr.addEventListener('pointermove', (ev) => {
      if (!g || !S || ev.pointerId !== g.id) return;
      if (g.seek) {
        const b = tr.getBoundingClientRect();
        seek((ev.clientX - b.left) / b.width);
        return;
      }
      if (S.kata && !g.touch) return;
      if (!g.armed) {
        // Touch vor dem Halten bewegt: das ist Wischen (Scrollen), kein Ziehen
        if (Math.abs(ev.clientX - g.x0) > 8 || Math.abs(ev.clientY - g.y0) > 8) { clearTimeout(g.timer); g = null; }
        return;
      }
      if (!g.moved && Math.abs(ev.clientX - g.x0) < 4) return;
      if (!g.end && g.i === 0) return;
      if (!g.moved) { g.moved = true; S.drag = { scS: total() || 1, end: g.end, i: g.i }; }
      const b = tr.getBoundingClientRect();
      if (g.end) {
        const tot = clamp(Math.round(((g.tot0 * (b.width + ev.clientX - g.x0)) / b.width) * 20) / 20, 0.3, 10);
        S.dur = Math.round(((g.dur0 * tot) / g.tot0) * 10000) / 10000;
        S.drag.label = `ganze Bewegung ${tot.toFixed(2)} s`;
        timing();
        return;
      }
      const at = ((ev.clientX - b.left) / b.width) * S.drag.scS;
      const seg = clamp(Math.round((at - secOf(g.i - 1)) * 20) / 20, 0.05, 3);
      S.drag.label = `${seg.toFixed(2)} s`;
      if (Math.abs(seg - (S.tm[g.i].t - S.tm[g.i - 1].t) * S.dur) > 0.001) setSeg(g.i, seg);
      else frames();
    });
    const up = (ev) => {
      if (!g || ev.pointerId !== g.id) return;
      const was = g;
      g = null;
      if (!S) return;
      if (was.seek) { S.fast = false; frames(); draw(); return; }
      // Touch nur angetippt: Bild wählen
      if (was.touch && !was.armed && ev.type === 'pointerup' && was.i !== S.k) { goFrame(was.i); return; }
      S.drag = null;
      if (was.moved) timing();
      else frames();
    };
    tr.addEventListener('pointerup', up);
    tr.addEventListener('pointercancel', up);
  }
  // Griff unter dem Bild (Hochformat): Bildhöhe ziehen
  function bindGrip(g, d) {
    let y0 = null;
    let h0 = 0;
    g.addEventListener('pointerdown', (ev) => {
      y0 = ev.clientY;
      h0 = d.querySelector('.pe-stage').offsetHeight;
      g.setPointerCapture(ev.pointerId);
    });
    g.addEventListener('pointermove', (ev) => {
      if (y0 == null) return;
      const h = clamp(h0 + ev.clientY - y0, 160, innerHeight * 0.75);
      d.style.setProperty('--pe-sh', `${Math.round(h)}px`);
      draw();
    });
    const up = () => { if (y0 != null) { y0 = null; if (S) { S.fit = true; draw(); } } };
    g.addEventListener('pointerup', up);
    g.addEventListener('pointercancel', up);
  }
  // Reiter: Bild, Körper, Ausgabe (bleibt beim nächsten Öffnen gewählt)
  let TAB = 'koerper';
  function tab(t) {
    TAB = t;
    const d = S.dlg;
    d.querySelectorAll('.pe-tab').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === t)));
    d.querySelectorAll('.pe-pane').forEach((p) => (p.hidden = p.dataset.pane !== t));
  }
  // Bild wechseln: Änderungen des bisherigen Bildes merken
  function goFrame(i) {
    if (S.k != null) keep();
    S.k = i;
    if (footLocked(S.sel)) S.sel = 'body';
    S.orig = clone(S.frames[i]);
    S.P = clone(S.edits[i] || S.frames[i]);
    S.undo = S.undos[i] || (S.undos[i] = []);
    S.t = S.tm[i].t;
    frames();
    panel();
    text();
    draw();
  }
  function keep() {
    if (!same(rounded(S.P), rounded(S.orig))) S.edits[S.k] = clone(S.P);
    else delete S.edits[S.k];
    syncHolds();
  }

  // Übergänge, wie sie im Editor heißen (e in den keys von js/figur-posen.js)
  const EASE_UI = { fl: 'fließend', io: 'weich', kime: 'Kime', in: 'anlaufen', out: 'auslaufen', lin: 'gleichmäßig' };
  const EASE_HELP = {
    fl: 'fließend: zieht ohne Anhalten durch dieses Bild weiter (für Zwischenbilder)',
    io: 'weich: fährt sanft an und hält an diesem Bild kurz an',
    kime: 'Kime: schnell ins Ziel und dort hart stoppen (Treffer)',
    in: 'anlaufen: startet langsam und wird schneller, ohne am Bild abzubremsen',
    out: 'auslaufen: startet schnell und bremst zum Bild hin sanft ab',
    lin: 'gleichmäßig: gleiches Tempo von Bild zu Bild',
  };
  // Übersicht der Übergänge: Tempo-Kurve (von Bild davor bis zu diesem Bild), Bedeutung, wofür man ihn nimmt
  const EASE_GUIDE = [
    ['fl', 'M2 12 C14 6 26 5 34 6 S54 9 58 8', 'zieht ohne Anhalten durch das Bild weiter', 'Zwischenbilder einer fließenden Bewegung'],
    ['io', 'M2 18 C14 18 20 4 30 4 S46 18 58 18', 'fährt sanft an und hält am Bild kurz an', 'Haltungen, Anfang und Ende'],
    ['kime', 'M2 10 C10 6 30 2 46 3 L52 4 L56 18 L58 18', 'schnell ins Ziel und dort hart stoppen', 'der Treffer'],
    ['in', 'M2 18 C24 18 44 10 58 3', 'startet langsam, wird schneller, bremst nicht', 'Ausholen vor einer schnellen Phase'],
    ['out', 'M2 3 C16 10 36 18 58 18', 'startet schnell, bremst zum Bild hin ab', 'Auslaufen nach einer schnellen Phase'],
    ['lin', 'M2 9 L58 9', 'gleiches Tempo vom Bild davor bis hier', 'gleichmäßige Wege, selten nötig'],
  ];
  const easeGuide = () => `<details class="pe-easehelp"><summary title="Kurze Übersicht: was die Übergänge bedeuten">Was bedeuten die Übergänge?</summary><p class="pe-eh-note">Die Kurve zeigt das Tempo auf dem Weg vom Bild davor bis zu diesem Bild (links Start, rechts Ankunft; oben schnell, unten Stillstand).</p><dl>${EASE_GUIDE.map(([k, d, what, use]) => `<div class="pe-eh" data-eh="${k}"><dt><svg viewBox="0 0 60 21" width="60" height="21" aria-hidden="true"><path d="M2 19 H58" stroke="currentColor" stroke-opacity="0.25" fill="none"/><path d="${d}" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg><b>${esc(EASE_UI[k])}</b></dt><dd>${esc(what)}<br><span class="muted">${esc(use)}</span></dd></div>`).join('')}</dl></details>`;
  // Schlüsselbilder mit allen Änderungen (Posen und Timing)
  const effKeys = () => S.keys.map((k, i) => Object.assign({}, k, { t: S.tm[i].t, e: S.tm[i].e, p: S.edits[i] || k.p }));
  // Geändert zählt in Sekunden (beim Strecken der Zeitachse ändern sich t und Dauer, die Sekunden aber nicht)
  const secChanged = (i) => !S.tk[i] || Math.abs((S.tm[i].t - S.tm[0].t) * S.dur - (S.tk[i].t - S.tk[0].t) * S.dur0) > 0.005;
  const timingChanged = (i) => !S.tk[i] || secChanged(i) || S.tm[i].e !== S.tk[i].e;
  // Zeit vom Bild davor (Sekunden) setzen: dieses und alle späteren Bilder rücken mit; reicht die Zeitachse (t bis 1)
  // nicht, wird sie gestreckt (Dauer und Zeitpunkte so umgerechnet, dass die Sekunden gleich bleiben)
  function setSeg(i, secs) {
    if (!i) return;
    const d = secs / S.dur - (S.tm[i].t - S.tm[i - 1].t);
    for (let j = i; j < S.tm.length; j++) S.tm[j].t = Math.round((S.tm[j].t + d) * 1000) / 1000;
    const last = S.tm[S.tm.length - 1].t;
    if (last > 1) {
      S.dur = Math.round(S.dur * last * 1000) / 1000;
      S.tm.forEach((x) => (x.t = Math.round((x.t / last) * 1000) / 1000));
    }
    S.t = S.tm[S.k].t;
    timing();
  }
  function timing() {
    save();
    text();
  }
  // Gehaltene Bilder haben immer die Pose ihres Bildes
  function syncHolds() {
    S.hid.forEach((j) => {
      const o = ownerOf(j);
      if (S.edits[o]) S.edits[j] = clone(S.edits[o]);
      else delete S.edits[j];
    });
  }
  const shiftIdx = (o, from, d) => { const r = {}; Object.keys(o).forEach((k) => (r[+k >= from ? +k + d : +k] = o[k])); return r; };
  // Bild an Stelle at in alle Listen einfügen bzw. daraus entfernen (Halten, eingefügte Bilder); Nummern rücken mit
  function addFrame(at, key, frame, tk, tm) {
    S.keys.splice(at, 0, key);
    S.frames.splice(at, 0, frame);
    S.tk.splice(at, 0, tk);
    S.tm.splice(at, 0, tm);
    S.edits = shiftIdx(S.edits, at, 1);
    S.undos = shiftIdx(S.undos, at, 1);
    S.hid = new Set([...S.hid].map((j) => (j >= at ? j + 1 : j)));
    ['k', 'k0', 'k0app'].forEach((f) => { if (S[f] != null && S[f] >= at) S[f]++; });
  }
  // Gehaltenes Bild an Stelle at einfügen (hält Bild at-1) bzw. entfernen
  function insertHold(at) {
    const o = at - 1;
    addFrame(at, Object.assign({}, S.keys[o], { neu: undefined }), clone(S.frames[o]), null, { t: S.tm[o].t, e: 'io' });
    S.hid.add(at);
  }
  function removeHold(at) {
    S.keys.splice(at, 1);
    S.frames.splice(at, 1);
    S.tk.splice(at, 1);
    S.tm.splice(at, 1);
    delete S.edits[at];
    delete S.undos[at];
    S.edits = shiftIdx(S.edits, at + 1, -1);
    S.undos = shiftIdx(S.undos, at + 1, -1);
    S.hid = new Set([...S.hid].filter((j) => j !== at).map((j) => (j > at ? j - 1 : j)));
    ['k', 'k0', 'k0app'].forEach((f) => { if (S[f] != null && S[f] > at) S[f]--; });
  }
  /* ---------- Bild einfügen (Balken zwischen zwei Bildern angehalten) ---------- */
  // Das neue Bild zeigt die Pose dieses Augenblicks, wie ▶ sie zeigt (samt den Änderungen der Bilder daneben). Ändert man
  // es, gehen die Wege vom Bild davor und zum Bild danach durch diese Pose. Im Lexikon wird es ein neues Bild des Ablaufs
  // (Übergang fließend: die Figur zieht ohne Anhalten hindurch); bei einer Kata ein Bild zwischen den Bildern der App –
  // die Füße bleiben dort fest (sie kommen aus Bodenkarte und Schrittregeln).
  // Stelle des Balkens: { at: Index des neuen Bildes, t: Zeit (Kata: Sekunden der Kata, sonst t des Ablaufs) } oder null
  const MIN_ABST = 0.02;
  // Kata: Mindestabstand eines eingefügten Bildes zu seinen Nachbarn (Sekunden) – die Bilder einer schnellen Technik
  // liegen oft nur wenige Hundertstel auseinander
  const MIN_KATA = 0.01;
  // Kata: wo der angehaltene Balken steht (zwischen welchen Bildern) und ob dort ein Bild passt
  function kataSpot() {
    const run = S.play;
    if (!S.kata || !run || !run.paused) return null;
    const M = S.kata.M;
    const t = M.t0 + Math.round(run.u * (M.t1 - M.t0) * 1000) / 1000;
    const at = M.frames.findIndex((f) => f.t > t);
    if (at < 1) return null;
    const a = M.frames[at - 1].t, b = M.frames[at].t;
    return { at, t, ok: t - a >= MIN_KATA && b - t >= MIN_KATA, gap: b - a, a: S.kata.names[at - 1], b: S.kata.names[at] };
  }
  function insSpot() {
    const run = S.play;
    if (!run || !run.paused || S.keys.length < 2) return null;
    if (S.kata) {
      const k = kataSpot();
      return k && k.ok ? { at: k.at, t: k.t } : null;
    }
    const t = Math.round((run.t0 + (run.t1 - run.t0) * run.u) * 1000) / 1000;
    const at = S.tm.findIndex((x) => x.t > t);
    // nicht in einer Pause (gehaltenes Bild) und nicht dicht an einem Bild
    if (at < 1 || isHid(at) || (t - S.tm[at - 1].t) * S.dur < MIN_ABST || (S.tm[at].t - t) * S.dur < MIN_ABST) return null;
    return { at, t };
  }
  // Bild mit Pose P an Stelle at, Zeit t einfügen
  function place(at, t, P) {
    P = E.full(clone(P));
    if (S.kata) {
      S.kata.M.frames.splice(at, 0, { name: 'Eingefügt', t, neu: true });
      addFrame(at, { t: 0, p: clone(P), e: 'io', neu: true }, clone(P), { t: 0, e: 'io' }, { t: 0, e: 'io' });
      kataTrack();
    } else addFrame(at, { t, p: clone(P), e: 'fl', neu: true }, clone(P), { t, e: 'fl' }, { t, e: 'fl' });
  }
  // Kata: Spur und Zeitpunkte der Bilder nach Einfügen oder Entfernen neu verteilen
  function kataTrack() {
    Object.assign(S.kata, kataSpur(S.kata.M));
    S.keys = S.keys.map((k, i) => Object.assign({}, k, { t: S.kata.even[i] }));
    S.tm.forEach((x, i) => { x.t = S.kata.even[i]; S.tk[i] = { t: x.t, e: x.e }; });
  }
  function insertHere() {
    const msg = S.dlg.querySelector('.pe-msg');
    const sp = insSpot();
    if (!sp) {
      msg.textContent = 'Zum Einfügen den Balken (Griff ziehen oder ▶ und ❚❚) zwischen zwei Bilder bringen – nicht direkt auf ein Bild und nicht in eine Pause.';
      return;
    }
    keep();
    const P = clone(S.play.pose);
    place(sp.at, sp.t, P);
    S.play = null;
    S.fast = false;
    goFrame(sp.at);
    msg.textContent = `Bild ${nr(sp.at)} eingefügt – jetzt im Reiter Körper ändern; die Wege davor und danach gehen durch diese Pose.${S.kata ? ' Die Füße bleiben fest.' : ''}`;
  }
  function removeHere() {
    const i = S.k;
    if (!S.keys[i] || !S.keys[i].neu) return;
    removeHold(i);
    if (S.kata) {
      S.kata.M.frames.splice(i, 1);
      kataTrack();
    }
    S.play = null;
    S.k = null;
    goFrame(Math.max(0, i - 1));
    S.dlg.querySelector('.pe-msg').textContent = 'Eingefügtes Bild entfernt.';
  }
  // Knopf in der Zeitleiste: + fügt an der Stelle des Balkens ein, − entfernt das gewählte eingefügte Bild
  function insBtn() {
    const b = S.dlg.querySelector('[data-pe="ins"]');
    const weg = !S.play && !!S.keys[S.k].neu;
    b.textContent = weg ? '−' : '+';
    b.disabled = !weg && !insSpot();
    b.setAttribute('aria-label', weg ? 'Eingefügtes Bild entfernen' : 'Bild hier einfügen');
    const ks = !weg && S.kata ? kataSpot() : null;
    b.title = weg ? 'Dieses eingefügte Bild wieder entfernen' : ks && !ks.ok ? `Hier passt kein Bild: „${ks.a}“ und „${ks.b}“ liegen nur ${zahl2(ks.gap)} s auseinander und der Balken steht zu dicht an einem von ihnen` : 'Bild hier einfügen: erst den Balken (Griff ziehen oder ▶ und ❚❚) zwischen zwei Bilder bringen';
  }
  // Halten in Bild i auf secs Sekunden setzen (0 = nicht halten); die Bilder danach rücken mit.
  // quiet: nur die Struktur und Zeiten (für den Import), ohne Anzeige
  function setHold(i, secs, quiet) {
    secs = clamp(Math.round(secs * 20) / 20, 0, 5);
    const e = holdEnd(i);
    const cur = (S.tm[e].t - S.tm[i].t) * S.dur;
    const dT = (secs - cur) / S.dur;
    for (let j = e + 1; j < S.tm.length; j++) S.tm[j].t += dT;
    if (!secs) for (let j = e; j > i; j--) removeHold(j);
    else {
      if (e === i) insertHold(i + 1);
      const e2 = holdEnd(i);
      for (let j = i + 1; j <= e2; j++) S.tm[j].t = S.tm[i].t + (j === e2 || cur < 0.001 ? secs : ((S.tm[j].t - S.tm[i].t) * S.dur * secs) / cur) / S.dur;
    }
    syncHolds();
    // Zeitachse (t bis 1) strecken, wenn sie nicht reicht – und wieder stauchen, wenn das Halten kürzer wird (höchstens bis zur Dauer der App)
    const last = S.tm[S.tm.length - 1].t;
    const nd = last > 1 ? S.dur * last : S.dur > S.dur0 ? Math.max(S.dur0, S.dur * last) : S.dur;
    if (Math.abs(nd - S.dur) > 1e-6) {
      const f = S.dur / nd;
      S.dur = Math.abs(nd - S.dur0) < 1e-6 ? S.dur0 : nd;
      S.tm.forEach((x) => (x.t *= f)); // nicht runden: mehrfaches Strecken und Stauchen soll genau zurückführen (gerundet wird in der Ausgabe)
    }
    if (quiet) return;
    S.t = S.tm[S.k].t;
    timing();
    draw();
  }

  /* ---------- Abspielen: die Bewegung mit den geänderten Bildern ---------- */
  // ▶ spielt ab, ❚❚ hält an der Stelle an (▶ spielt von dort weiter), ■ beendet und zeigt wieder das gewählte Bild
  function headAt(u) {
    const ph = S.dlg.querySelector('.pe-head');
    // Zeitleiste reicht vom ersten bis zum letzten Bild: der Balken steht beim Anteil der abgelaufenen Bewegung
    if (ph) { ph.hidden = false; ph.style.left = `${clamp(S.kata ? S.kata.toTrack(u) : u, 0, 1) * 100}%`; ph.classList.toggle('idle', !S.play); }
  }
  // Abspielen vorbereiten: die Bewegung mit allen Änderungen, am Anfang
  function newRun() {
    keep();
    if (S.kata) {
      // Kata: die Bewegung, wie sie in der App läuft (u = Anteil der echten Zeit vom Bild Start bis zum letzten Bild), mit den
      // Änderungen darüber – je Bild der Unterschied zur Pose der App, zwischen zwei Bildern weich übergeblendet
      const M = S.kata.M;
      const real = S.kata.real;
      const { D, ins } = kataIns();
      const sig = JSON.stringify(ins);
      if (ins.length && S.kata.insSig !== sig) {
        S.kata.insAt = M.mitBildern(ins);
        S.kata.insSig = sig;
      }
      const base = ins.length && S.kata.insAt ? S.kata.insAt : M.at;
      const tl = (t) => {
        const P = base(M.t0 + t * (M.t1 - M.t0));
        if (!D.some(Boolean)) return P;
        let i = 0;
        while (i < real.length - 2 && t > real[i + 1]) i++;
        const w = smooth01((t - real[i]) / (real[i + 1] - real[i] || 1));
        if (D[i]) addDelta(P, D[i], 1 - w);
        if (D[i + 1]) addDelta(P, D[i + 1], w);
        return P;
      };
      return (S.play = { tl, t0: 0, t1: 1, u: 0, pose: tl(0) });
    }
    const K = effKeys();
    const tl = E.timeline(K, S.e.d.fix);
    const t0 = K[0].t;
    const t1 = K[K.length - 1].t;
    return (S.play = { tl, t0, t1, u: 0, pose: tl(t0) });
  }
  // Kata: Änderungen je Bild (D) und die Bilder, mit denen die App die Kata neu rechnet (ins: im Arm-Ablauf, im Armweg bzw.
  // auf dem Weg davor (vorBilder), wie sie danach eingebaut werden – die Arme gehen dann fließend hindurch, statt nur einen
  // Abstecher zum Bild zu machen und danach auf dem alten Weg weiterzulaufen). Das gilt für eingefügte Bilder und für
  // geänderte Arme fester Bilder (außer Start und Zurück: sie gehören zu den Bewegungen davor und danach); was die App so
  // nicht neu rechnet (Füße, im Armweg Hüfte und Oberkörper), bleibt in D und wird wie bisher überblendet
  const ARM_NUR = ['hL', 'hR', 'eL', 'eR', 'oL', 'oR', 'pL', 'pR', 'fL', 'fR', 'qL', 'qR', 'sL', 'sR'];
  function kataIns() {
    const M = S.kata.M;
    const D = S.keys.map((k, i) => (S.edits[i] || k.neu ? delta(k.neu ? M.at(M.frames[i].t) : S.frames[i], S.edits[i] || S.frames[i]) : null));
    const ins = [];
    M.frames.forEach((f, i) => {
      if (!D[i] || !M.mitBildern || i === 0 || (!f.neu && f.name === 'Zurück')) return;
      const imAbl = M.armT(f.t) != null;
      if (!imAbl && !M.wegT && (!M.vorU || M.vorU(f.t) == null)) return;
      const teile = imAbl && !M.wegT ? ARM_UP : ARM_NUR;
      const d = {};
      const rest = Object.assign({}, D[i]);
      teile.forEach((q) => { if (rest[q] != null) { d[q] = rest[q]; delete rest[q]; } });
      if (!Object.keys(d).length) return;
      ins.push({ t: f.t, d });
      D[i] = f.neu || !Object.keys(rest).length ? null : rest;
    });
    return { D, ins };
  }
  // Unterschied zweier Posen (nur Zahlen; Winkel über den kürzeren Weg) und anteilig wieder aufaddieren
  // Was ein eingefügtes Bild einer Kata im Arm-Ablauf ändert (wie UP in js/kata-figur.js): Arme, Hüfte, Oberkörper, Blick
  const ARM_UP = ['hL', 'hR', 'eL', 'eR', 'oL', 'oR', 'pL', 'pR', 'fL', 'fR', 'qL', 'qR', 'sL', 'sR', 'chest', 'lean', 'roll', 'nod', 'tilt', 'look', 'yaw'];
  const smooth01 = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const wrapDeg = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
  function delta(a, b, k) {
    if (typeof a === 'number' && typeof b === 'number') { const d = ANG[k] ? wrapDeg(b - a) : b - a; return Math.abs(d) > 1e-9 ? d : null; }
    if (Array.isArray(a) && Array.isArray(b)) { if (a.length !== b.length) return null; const r = a.map((x, i) => b[i] - x); return r.some((x) => Math.abs(x) > 1e-9) ? r : null; }
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return null;
    const r = {};
    Object.keys(b).forEach((q) => { const d = delta(a[q], b[q], q); if (d != null) r[q] = d; });
    return Object.keys(r).length ? r : null;
  }
  function addDelta(P, d, w) {
    Object.keys(d).forEach((q) => {
      if (typeof d[q] === 'number') P[q] += d[q] * w;
      else if (Array.isArray(d[q])) P[q] = P[q].map((x, i) => x + d[q][i] * w);
      else if (P[q]) addDelta(P[q], d[q], w);
    });
  }
  // Spulen: Balken an die Stelle u (0 = erstes, 1 = letztes Bild), dort angehalten
  function seek(u) {
    const run = S.play || newRun();
    run.paused = true;
    run.u = clamp(S.kata ? S.kata.fromTrack(u) : u, 0, 1);
    run.pose = run.tl(run.t0 + (run.t1 - run.t0) * run.u);
    headAt(run.u);
    const lab = S.dlg.querySelector('.pe-dlab');
    if (lab) {
      lab.hidden = false;
      lab.classList.add('seek');
      // Kata: echte Zeit ab Start und zwischen welchen Bildern (zu dicht: kein Platz für ein weiteres Bild)
      const ks = S.kata ? kataSpot() : null;
      lab.textContent = S.kata ? `${zahl2(run.u * (S.kata.M.t1 - S.kata.M.t0))} s${ks ? ` · ${ks.a} → ${ks.b}: ${zahl2(ks.gap)} s${ks.ok ? '' : ' – zu dicht'}` : ''}` : `${(run.u * (run.t1 - run.t0) * S.dur).toFixed(2)} s`;
      lab.style.left = `${clamp(u, 0, 1) * 100}%`;
    }
    insBtn();
    S.fast = true;
    draw();
  }
  function stop() {
    if (!S.play) return;
    S.play = null;
    S.fast = false;
    frames();
    draw();
  }
  function play() {
    const old = S.play;
    if (old && !old.paused) {
      old.paused = true;
      S.fast = false;
      frames();
      headAt(old.u);
      draw();
      return;
    }
    const run = old || newRun();
    run.paused = false;
    // am Ende angehalten: wieder von vorn
    if (run.u >= 1) run.u = 0;
    // Zeitlupe wirkt auch beim Weiterspielen
    const dur = (S.dur * (run.t1 - run.t0 || 1)) / (S.speed || 1);
    const u0 = run.u;
    const start = performance.now();
    frames();
    headAt(u0);
    const step = (now) => {
      if (!S || S.play !== run || run.paused) return;
      const u = clamp(u0 + (now - start) / 1000 / dur, 0, 1);
      run.u = u;
      run.pose = run.tl(run.t0 + (run.t1 - run.t0) * u);
      headAt(u);
      S.fast = true;
      draw();
      if (u < 1) requestAnimationFrame(step);
      else setTimeout(() => { if (S && S.play === run && !run.paused) stop(); }, 600);
    };
    requestAnimationFrame(step);
  }

  function select(id) {
    S.sel = id;
    if (S.dlg.querySelector('.pe-pane[data-pane="koerper"]').hidden) tab('koerper');
    panel();
    frames();
  }
  function panel() {
    const box = S.dlg.querySelector('.pe-panel');
    const list = controls(S.sel, S.P);
    S.ctl = list;
    box.innerHTML = list.map((c, i) => {
      if (c.t === 'range') return `<div class="pe-row"><span>${esc(c.label)} <output data-o="${i}"></output></span><div class="pe-ctl"><button type="button" class="pe-pm" data-pi="${i}" data-d="-1" aria-label="${esc(c.label)} weniger" title="Einen Schritt weniger (${c.unit === '°' ? '1°' : c.unit === 'm' ? '1 cm' : c.step})">−</button><input type="range" data-i="${i}" min="${c.min}" max="${c.max}" step="${c.step}" aria-label="${esc(c.label)}"><button type="button" class="pe-pm" data-pi="${i}" data-d="1" aria-label="${esc(c.label)} mehr" title="Einen Schritt mehr (${c.unit === '°' ? '1°' : c.unit === 'm' ? '1 cm' : c.step})">+</button></div></div>`;
      if (c.t === 'select') return `<label class="pe-row"><span>${esc(c.label)}</span><select data-i="${i}">${c.opts.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}<option value="eigen" hidden>eigene Richtung</option></select></label>`;
      return `<button type="button" class="pe-wide" data-i="${i}" title="${esc(c.help || c.label)}">${esc(c.label)}</button>`;
    }).join('') + (S.keys.length > 1 ? `<div class="pe-row pe-cppart"><span>${esc(partOf(S.sel).label)} von Bild übernehmen</span><div class="pe-ctl"><select class="pe-cpp" aria-label="${esc(partOf(S.sel).label)} von Bild übernehmen"></select><button type="button" class="pe-wide" data-pe="cppart" title="Nur dieses Körperteil aus dem gewählten Bild übernehmen, der Rest der Pose bleibt">Übernehmen</button></div></div>` : '');
    if (S.keys.length > 1) fillSrc(box.querySelector('.pe-cpp'));
    sync();
    box.querySelectorAll('input[type=range]').forEach((inp) => {
      inp.addEventListener('input', () => {
        if (!inp._busy) { inp._busy = true; push(); }
        S.ctl[+inp.dataset.i].set(+inp.value);
        changed(true);
      });
      inp.addEventListener('change', () => { inp._busy = false; changed(false); });
      if (S.dlg.classList.contains('pe-coarse')) touchRange(inp);
    });
    box.querySelectorAll('select[data-i]').forEach((sel) => sel.addEventListener('change', () => {
      push();
      S.ctl[+sel.dataset.i].set(sel.value);
      changed(false);
      // Faust ↔ offen: andere Richtungswahl
      if (S.ctl[+sel.dataset.i].label === 'Hand') panel();
    }));
    box.querySelectorAll('button[data-i]').forEach((b) => b.addEventListener('click', () => { push(); S.ctl[+b.dataset.i].run(); changed(false); }));
    // − / +: ein fester Schritt (1° bzw. 1 cm)
    box.querySelectorAll('[data-pi]').forEach((b) => b.addEventListener('click', () => {
      const c = S.ctl[+b.dataset.pi];
      const st = c.unit === '°' ? 1 : c.unit === 'm' ? 0.01 : c.step;
      push();
      c.set(clamp(Math.round((c.get() + st * +b.dataset.d) / c.step) * c.step, c.min, c.max));
      changed(false);
    }));
  }
  // Touch: der Regler selbst nimmt keine Berührung an; erst ein klar seitliches Wischen über seine Zeile verstellt ihn
  // (relativ, wie beim Schieben des Knopfes), senkrechtes Wischen scrollt die Liste
  function touchRange(inp) {
    const row = inp.parentElement;
    let t = null;
    row.addEventListener('pointerdown', (ev) => {
      if (ev.pointerType !== 'touch' || ev.target.closest('button')) return;
      t = { x: ev.clientX, y: ev.clientY, v: +inp.value, mode: null, id: ev.pointerId };
    });
    row.addEventListener('pointermove', (ev) => {
      if (!t || ev.pointerId !== t.id) return;
      const dx = ev.clientX - t.x;
      const dy = ev.clientY - t.y;
      if (!t.mode) {
        if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) { t = null; return; }
        if (Math.abs(dx) < 8) return;
        t.mode = 'slide';
        row.setPointerCapture(ev.pointerId);
      }
      const w = inp.getBoundingClientRect().width || 1;
      const st = +inp.step || 0.01;
      const v = clamp(Math.round((t.v + (dx / w) * (+inp.max - +inp.min)) / st) * st, +inp.min, +inp.max);
      if (v !== +inp.value) { inp.value = v; inp.dispatchEvent(new Event('input')); }
    });
    const end = (ev) => {
      if (!t || ev.pointerId !== t.id) return;
      const was = t.mode;
      t = null;
      if (was) inp.dispatchEvent(new Event('change'));
    };
    row.addEventListener('pointerup', end);
    row.addEventListener('pointercancel', end);
  }
  // Regler auf die aktuellen Werte stellen (nach Ziehen, Rückgängig)
  function sync() {
    const box = S.dlg.querySelector('.pe-panel');
    S.ctl.forEach((c, i) => {
      const n = box.querySelector(`[data-i="${i}"]`);
      if (!n || c.t === 'button') return;
      const v = c.get();
      if (n.value !== String(v)) n.value = v;
      const o = box.querySelector(`[data-o="${i}"]`);
      if (o) o.textContent = c.unit === '°' ? `${Math.round(v)}°` : c.unit === 'm' ? `${Math.round(v * 100)} cm` : String(Math.round(v * 100) / 100);
    });
  }
  function push() {
    S.undo.push(clone(S.P));
    if (S.undo.length > 60) S.undo.shift();
  }
  // fast: während des Ziehens (kleineres Bild, Ausgabe erst danach)
  // view: nur die Ansicht gedreht/gezoomt – ein angehaltenes Abspielen bleibt dann stehen, sonst endet es
  function changed(fast, view) {
    if (S.play && !view) S.play = null;
    S.fast = fast;
    sync();
    draw();
    if (!fast) { text(); save(); }
  }
  // Nichts wird gespeichert: nur die Bildanzeige nachziehen
  function save() {
    keep();
    frames();
  }
  // Kamera wie in der App (cam.yaw, cam.pitch in js/figur-app.js): Drehung um die Figur, 0° = von vorn (+z), Neigung von oben
  const camOf = (c) => ({ y: Math.round(((((c.yaw + 180) % 360) + 360) % 360) - 180), p: Math.round(c.pitch) });
  const camInfo = () => camOf(S.cam);
  const camInfo0 = () => camOf(S.e.cam);
  // Ausgabe: alle geänderten Bilder (dazu immer das gezeigte), je mit Zeit und geänderten Körperteilen;
  // „Ganze Bewegung“: jedes Bild vollständig, zum Übernehmen der kompletten Bewegung.
  // Die Kamera gilt fürs Kernbild: nur was mit „Ansicht als Kamera fürs Kernbild“ übernommen wurde (sonst die Kamera der App).
  const EASE = { fl: 'fließend', io: 'weich', in: 'anlaufen', out: 'auslaufen', kime: 'Kime', lin: 'gleichmäßig' };
  // Kopf der Ausgabe bei einer Kata: was es ist, woher es kommt, wofür die Änderung gelten soll, worauf sich die Werte beziehen
  function kataLines() {
    const M = S.kata.M;
    const q = M.quelle;
    const zahl = (v) => String(Math.round(v * 100) / 100).replace('.', ',');
    return [
      `Kata: ${M.kata.name} (${M.kata.id}), Bewegung ${M.n}: ${M.stand} · ${M.tech} – Takt ${zahl(M.beat)} s`,
      `Gilt für: ${S.kata.gilt === 'ueberall' ? 'überall (den Ablauf bzw. Stand selbst ändern)' : 'nur diese Stelle'}`,
      `Arme: ${q && q.def ? `${q.def} (${q.lexikon ? 'Lexikon' : 'nur Kata'}), Seite ${q.seite}${q.gespiegelt ? ', gespiegelt' : ''}, ab ${q.from}${q.tritt ? `, Tritt ${q.tritt}` : ''}${q.opt.length ? `, Optionen ${q.opt.join(' ')}` : ''}` : 'keine Technik der Figur'}`,
      `Stand: ${M.stand || '–'} → Stand der Figur ${M.standFigur || '?'}`,
      `Bezug: Endstellung mit Blick nach vorn, Nullpunkt zwischen den Knöcheln (Körperrichtung in der Kata ${Math.round(M.byaw)}°); Füße nur im Bild Ende geändert`,
      `Bilder: ${S.kata.names.join(', ')} (Zeit ab Start: ${M.frames.map((f) => zahl(f.t - M.t0)).join(', ')} s)`,
      ...M.frames.map((f, i) => {
        if (!f.neu) return null;
        const at = M.armT ? M.armT(f.t) : null;
        const vu = M.vorU ? M.vorU(f.t) : null;
        const wo = M.wegT ? `im Armweg der Bewegung (ARMWEG) bei ${zahl(M.wegT(f.t))} s` : at != null && q && q.def ? `im Arm-Ablauf ${q.def} bei t = ${at}` : vu != null ? `vor dem Arm-Ablauf (vorBilder) bei u = ${vu} der Bewegung` : 'vor dem Arm-Ablauf (Übergang aus der Stellung davor)';
        return `Eingefügt: Bild ${nr(i)} bei ${zahl(f.t - M.t0)} s ab Start, zwischen ${S.kata.names[i - 1]} und ${S.kata.names[i + 1]} – ${wo}`;
      }).filter(Boolean),
      ...raumLines(),
    ];
  }
  // Armweg mit eingefügten Bildern: welche Hand dort ihren eigenen Weg im Raum geht (so spielt der Editor es ab)
  function raumLines() {
    const M = S.kata.M;
    const r = M.raumVon ? M.raumVon(kataIns().ins) : null;
    if (!r) return [];
    const zahl = (v) => String(Math.round(v * 1000) / 1000).replace('.', ',');
    return Object.entries(r).map(([q, [von, bis]]) => `Hand im Raum: Hand ${q === 'L' ? 'links' : 'rechts'} geht von ${zahl(von)} s bis ${zahl(bis)} s im Armweg ihren eigenen Weg im Raum, statt mit dem Körper mitzudrehen (ARMWEG raum: { ${q}: [${von}, ${bis}] })`);
  }
  function text() {
    keep();
    const changedParts = (P, O) => PARTS.filter((p) => FIELDS[p.id].some((f) => !same(rounded(get(P, f), f.split('.').pop()), rounded(get(O, f), f.split('.').pop())))).map((p) => p.label);
    const n = S.keys.length;
    // Immer die ganze Bewegung (jedes Bild vollständig, gehaltene Bilder als Verweis)
    const all = n > 1;
    const k0t = Math.round(S.tm[S.k0].t * 1000) / 1000;
    const lines = [`Bewegungs-Editor · ${S.id} · ${S.title}${S.mirrored ? ' (Figur ungespiegelt)' : ''}${n > 1 ? ` · ${all ? `ganze Bewegung, alle ${nTot()} Bilder` : `Bewegung mit ${nTot()} Bildern`}, Kernbild = Bild ${nr(S.k0)} (t = ${k0t})${S.k0 !== S.k0app ? `, neu gewählt (bisher Bild ${nr(S.k0app)})` : ''}${n > 1 ? ` · Dauer ${(S.dur * (S.tm[n - 1].t - S.tm[0].t)).toFixed(2)} s (dur ${Math.round(S.dur * 10000) / 10000}${Math.abs(S.dur - S.dur0) > 1e-6 ? `, bisher ${S.dur0}` : ''})` : ''}` : ''}`];
    const kc = S.kcam || camInfo0();
    if (S.kata) lines.push(...kataLines());
    else lines.push(`Kamera${n > 1 ? ' fürs Kernbild' : ''}: Drehung ${kc.y}°, Neigung ${kc.p}°${S.kcam ? '' : ' (wie in der App)'}`);
    // Pause am Anfang statt eines eigenen Bildes (im Code: Bild 1 noch einmal zum Zeitpunkt t der Pause)
    if (S.hit || S.hit0) lines.push(...hitLines());
    if (PZ()) lines.push(`Pause am Anfang: ${holdSec(0).toFixed(2)} s (t = ${Math.round(S.tm[holdEnd(0)].t * 1000) / 1000})${secChanged(holdEnd(0)) ? ', geändert' : ''}`);
    const list = all ? S.keys.map((_, i) => i) : [...new Set(Object.keys(S.edits).map(Number).concat(S.k).concat(S.keys.map((_, i) => i).filter(timingChanged)))].sort((x, y) => x - y);
    list.forEach((i) => {
      if (!shown(i)) return;
      const P = S.edits[i] || S.frames[i];
      const ch = changedParts(P, S.frames[i]);
      if (secChanged(i)) ch.push('Zeitpunkt');
      if (S.tm[i].e !== S.tk[i].e) ch.push('Übergang');
      const h = holdOf(i);
      const tt = Math.round(S.tm[i].t * 1000) / 1000;
      if (all) {
        // Gleiche Pose wie ein früheres Bild (gehalten oder übernommen): nur als Verweis, der Import liest ihn
        const same0 = S.keys.map((_, j) => j).find((j) => j < i && shown(j) && same(rounded(P), rounded(S.edits[j] || S.frames[j])));
        const hold = same0 != null;
        const ease = i && !S.kata ? `, Übergang ${EASE[S.tm[i].e] || S.tm[i].e}` : '';
        const hs = i && holdEnd(i) > i ? `, hält ${holdSec(i).toFixed(2)} s bis t = ${Math.round(S.tm[holdEnd(i)].t * 1000) / 1000}` : '';
        lines.push('', `Bild ${nr(i)} von ${nTot()} (t = ${tt}${ease}${i === S.k0 ? ', Kernbild' : ''}${hs}${S.keys[i].neu && !S.kata ? ', neu eingefügt' : ''})${S.kata ? ` ${S.kata.names[i]}` : ''} – ${hold ? `gleiche Pose wie Bild ${nr(same0)}` : `geändert: ${ch.length ? ch.join(', ') : 'nichts'}`}`);
        if (!hold) lines.push(lit(diff(P)));
        return;
      }
      const info = n > 1 ? `Bild ${i + 1} von ${n} (t = ${tt}${i ? `, Übergang ${EASE[S.tm[i].e] || S.tm[i].e}` : ''}${i === S.k0 ? ', Kernbild' : ''}${h !== i ? `, in der App gleiche Pose wie Bild ${h + 1}` : ''})` : 'Standbild';
      lines.push('', `${info} – geändert: ${ch.length ? ch.join(', ') : 'nichts'}`, lit(diff(P)));
    });
    S.text = lines.join('\n');
    S.dlg.querySelector('.pe-text').value = S.text;
  }

  /* ---------- Trefferfläche (Reiter „Treffer“) ---------- */
  // Flächen aus js/figur-app.js (FL); Feineinstellung x, y, z (m) im Körperteil-Rahmen, rot (°) um Unterarm/Unterschenkel, r Größe (m).
  // Übernahme in die App: nur diese Technik → FLAECHE (Fläche, Seite) und FLAECHE_FEIN in js/figur-posen.js;
  // für alle Techniken mit dieser Fläche → die Fläche selbst in FL (js/figur-app.js).
  const FLN = {
    seiken: 'Seiken (Faustknöchel)', uraken: 'Uraken (Faustrücken)', tettsui: 'Tettsui (Hammerfaust)', innen: 'Faust innen (Hasami)',
    shuto: 'Shuto (Handkante)', haito: 'Haito (Innenhandkante)', teisho: 'Teisho (Handballen)', fingerspitzen: 'Nukite (Fingerspitzen)',
    handflaeche: 'Handfläche', handgelenk: 'Handgelenk', unterarm: 'Unterarm', ellbogen: 'Ellbogen (Enpi)',
    koshi: 'Koshi (Fußballen)', kakato: 'Kakato (Ferse)', sokuto: 'Sokuto (Fußkante)', teisoku: 'Teisoku (Fußsohle)',
    haisoku: 'Haisoku (Fußrücken)', hiza: 'Hiza (Knie)', wade: 'Wade',
  };
  const SIDES = { R: 'rechts', L: 'links', LR: 'beide' };
  // Achsen je Körperteil: [Schlüssel, Beschriftung, Richtung +, Richtung −]
  const HAX = {
    hand: [['x', 'Finger ⇄ Handgelenk', 'zu den Fingern', 'zum Handgelenk'], ['y', 'Handfläche ⇄ Handrücken', 'zur Handfläche', 'zum Handrücken'], ['z', 'Daumen ⇄ kleiner Finger', 'zur Daumenseite', 'zur Kleinfingerseite']],
    fuss: [['x', 'Zehen ⇄ Ferse', 'zu den Zehen', 'zur Ferse'], ['y', 'Sohle ⇄ Rist', 'zur Sohle', 'zum Rist'], ['z', 'innen ⇄ außen', 'nach innen', 'nach außen']],
    arm: [['x', 'Hand ⇄ Ellbogen', 'zur Hand', 'zum Ellbogen'], ['rot', 'Um den Unterarm drehen']],
    bein: [['x', 'Knöchel ⇄ Knie', 'zum Knöchel', 'zum Knie'], ['rot', 'Um den Unterschenkel drehen']],
  };
  const flInfo = (id) => SK.fig3d.flaechen().find((f) => f.id === id);
  const r3 = (v) => Math.round(v * 1000) / 1000;
  function hitOf(h) {
    if (!h || !h.fl || !FLN[h.fl]) return null;
    const a = h.adj || {};
    return { fl: h.fl, sides: h.sides || 'R', x: a.x || 0, y: a.y || 0, z: a.z || 0, rot: a.rot || 0, r: a.r || flInfo(h.fl).r };
  }
  // Fläche für die Zeichnung; { fl: null } = keine (nicht die der App)
  function hov() {
    if (!S.hit) return { fl: null };
    const h = S.hit;
    return { fl: h.fl, sides: h.sides, t: S.e.d.hit ? S.e.d.hit.t : undefined, adj: { x: h.x, y: h.y, z: h.z, rot: h.rot, r: h.r } };
  }
  const nameOf = (id) => { const n = id.split(':')[1] || id; return n.charAt(0).toUpperCase() + n.slice(1); };
  // Andere Techniken mit derselben Fläche
  const sharing = (fl) => Object.keys(SK.fig3dDefs).filter((id) => id !== S.id && SK.fig3dDefs[id].hit && SK.fig3dDefs[id].hit.fl === fl);
  const cmTxt = (v) => String(Math.round(Math.abs(v) * 1000) / 10).replace('.', ',');
  function hval(k, v) {
    if (k === 'r') return `${cmTxt(v)} cm`;
    if (k === 'rot') return `${Math.round(v)}°`;
    const ax = HAX[flInfo(S.hit.fl).part].find((a) => a[0] === k);
    return Math.abs(v) < 0.0005 ? 'Mitte' : `${cmTxt(v)} cm ${v > 0 ? ax[2] : ax[3]}`;
  }
  function hitChanges() {
    const a = S.hit;
    const b = S.hit0;
    if (!a || !b) return a || b ? ['Fläche'] : [];
    const ch = [];
    if (a.fl !== b.fl) return a.sides !== b.sides ? ['Fläche', 'Seite'] : ['Fläche'];
    if (a.sides !== b.sides) ch.push('Seite');
    if (['x', 'y', 'z', 'rot'].some((k) => r3(a[k]) !== r3(b[k]))) ch.push('Lage');
    if (r3(a.r) !== r3(b.r)) ch.push('Größe');
    return ch;
  }
  function hitLines() {
    const h = S.hit;
    const ch = hitChanges();
    if (!h) return [`Trefferfläche: keine (bisher ${FLN[S.hit0.fl]})`];
    const sh = sharing(h.fl);
    const scope = S.hitAll && sh.length ? `gilt für alle Techniken mit dieser Fläche (auch ${sh.join(', ')})` : 'nur diese Technik';
    return [`Trefferfläche: ${FLN[h.fl]}, Seite ${SIDES[h.sides] || h.sides} – geändert: ${ch.length ? ch.join(', ') : 'nichts'}${ch.length ? ` – ${scope}` : ''}`,
      lit({ fl: h.fl, sides: h.sides, x: r3(h.x), y: r3(h.y), z: r3(h.z), rot: Math.round(h.rot), r: r3(h.r) })];
  }
  function hpanel() {
    const box = S.dlg.querySelector('.pe-hpanel');
    const h = S.hit;
    const part = h && flInfo(h.fl).part;
    const ctl = !h ? [] : HAX[part].map((a) => (a[0] === 'rot' ? { k: 'rot', label: a[1], min: -180, max: 180, step: 5 } : { k: a[0], label: a[1], min: -0.08, max: 0.08, step: 0.005 })).concat({ k: 'r', label: 'Größe (Radius)', min: 0.02, max: 0.16, step: 0.005 });
    const sh = h ? sharing(h.fl) : [];
    box.innerHTML = `<label class="pe-row"><span>Fläche</span><select data-h="fl"><option value="">keine</option>${Object.keys(FLN).map((k) => `<option value="${k}">${esc(FLN[k])}</option>`).join('')}</select></label>`
      + (h ? `<label class="pe-row"><span>Seite</span><select data-h="sides">${Object.keys(SIDES).map((k) => `<option value="${k}">${SIDES[k]}</option>`).join('')}</select></label>` : '')
      + ctl.map((c) => `<div class="pe-row"><span>${esc(c.label)} <output data-ho="${c.k}"></output></span><div class="pe-ctl"><button type="button" class="pe-pm" data-hk="${c.k}" data-d="-1" aria-label="${esc(c.label)} weniger" title="Einen Schritt weniger">−</button><input type="range" data-hk="${c.k}" min="${c.min}" max="${c.max}" step="${c.step}" aria-label="${esc(c.label)}"><button type="button" class="pe-pm" data-hk="${c.k}" data-d="1" aria-label="${esc(c.label)} mehr" title="Einen Schritt mehr">+</button></div></div>`).join('')
      + (h ? (sh.length ? `<label class="pe-row pe-hall"><span><input type="checkbox" data-h="all"> Für alle Techniken mit dieser Fläche</span><span class="small muted">Sonst nur diese Technik. Die Fläche nutzen auch: ${esc(sh.map(nameOf).join(', '))}</span></label>` : '<p class="small muted">Keine andere Technik nutzt diese Fläche – die Änderung gilt nur hier.</p>') : '');
    const upd = () => {
      if (!S.hit) return;
      ctl.forEach((c) => {
        const v = S.hit[c.k];
        const n = box.querySelector(`input[data-hk="${c.k}"]`);
        if (n.value !== String(v)) n.value = v;
        box.querySelector(`[data-ho="${c.k}"]`).textContent = hval(c.k, v);
      });
    };
    const done = (fast) => { upd(); S.fast = fast; draw(); if (!fast) text(); };
    box.querySelector('[data-h="fl"]').value = h ? h.fl : '';
    if (h) box.querySelector('[data-h="sides"]').value = h.sides;
    const all = box.querySelector('[data-h="all"]');
    if (all) {
      all.checked = S.hitAll;
      all.addEventListener('change', () => { S.hitAll = all.checked; text(); });
    }
    box.querySelector('[data-h="fl"]').addEventListener('change', (ev) => {
      const fl = ev.target.value;
      // Andere Fläche: Lage und Größe neu (wie in der App), Seite bleibt
      S.hit = fl ? (S.hit0 && S.hit0.fl === fl ? clone(S.hit0) : { fl, sides: (S.hit || S.hit0 || { sides: 'R' }).sides, x: 0, y: 0, z: 0, rot: 0, r: flInfo(fl).r }) : null;
      S.hitAll = false;
      hpanel();
      done(false);
    });
    if (h) box.querySelector('[data-h="sides"]').addEventListener('change', (ev) => { S.hit.sides = ev.target.value; done(false); });
    box.querySelectorAll('input[data-hk]').forEach((inp) => {
      inp.addEventListener('input', () => { S.hit[inp.dataset.hk] = +inp.value; done(true); });
      inp.addEventListener('change', () => done(false));
      if (S.dlg.classList.contains('pe-coarse')) touchRange(inp);
    });
    box.querySelectorAll('button[data-hk]').forEach((b) => b.addEventListener('click', () => {
      const c = ctl.find((x) => x.k === b.dataset.hk);
      S.hit[c.k] = clamp(Math.round((S.hit[c.k] + c.step * +b.dataset.d) / c.step) * c.step, c.min, c.max);
      if (c.k !== 'rot') S.hit[c.k] = r3(S.hit[c.k]);
      done(false);
    }));
    upd();
  }

  /* ---------- Pose übernehmen (Reiter Bild: ganze Pose, Reiter Körper: ein Körperteil, PC: Strg+C / Strg+V) ---------- */
  // Pose eines Bildes, wie sie gerade im Editor steht (mit Änderungen)
  const srcPose = (j) => clone(j === S.k ? S.P : S.edits[j] || S.frames[j]);
  // Auswahl der anderen Bilder (ohne das gezeigte und ohne die Pause am Anfang); bleibt bei der letzten Wahl, sonst Bild davor
  function fillSrc(sel) {
    if (!sel) return;
    const was = sel.value;
    const list = S.keys.map((_, j) => j).filter((j) => j !== S.k && shown(j));
    sel.innerHTML = list.map((j) => `<option value="${j}">Bild ${nr(j)}${j === S.k0 ? ' ★' : ''}${S.edits[j] ? ' (geändert)' : ''}</option>`).join('');
    const prev = list.filter((j) => j < S.k).pop();
    sel.value = list.includes(+was) && was !== '' ? was : String(prev != null ? prev : list[0]);
  }
  const setPath = (P, f, v) => { const ks = f.split('.'); const last = ks.pop(); ks.reduce((o, k) => o[k], P)[last] = v; };
  // part: nur die Felder dieses Körperteils (FIELDS), sonst die ganze Pose; mir: links und rechts getauscht (Spiegel an der Mitte)
  function applyPose(src, mir, part) {
    const P = mir ? E.full(SK.fig3dPose.mirror(src)) : clone(src);
    push();
    if (part) FIELDS[part].forEach((f) => setPath(S.P, f, clone(get(P, f))));
    else S.P = P;
    panel();
    changed(false);
  }

  // Vollbild: Dialog füllt das ganze Browserfenster (kein Vollbild des Browsers)
  function full(on) {
    const d = S ? S.dlg : document.querySelector('.pe-dlg');
    if (!d) return;
    d.classList.toggle('pe-full', on);
    document.documentElement.classList.toggle('pe-fs', on);
    const b = d.querySelector('[data-pe="full"]');
    b.setAttribute('aria-pressed', String(on));
    b.title = on ? 'Wieder kleiner' : 'Editor über das ganze Fenster';
    if (S) { S.fit = true; draw(); }
  }

  // Import: Text aus „Kopieren“ zurück in den Editor (Posen, Zeitpunkte, Übergänge, Dauer, Kernbild, Kamera)
  function importText(txt) {
    const L = String(txt || '').split(/\r?\n/).map((l) => l.trim());
    const head = L.find((l) => /Editor · /.test(l));
    if (!head) return 'Kein Text des Bewegungs-Editors gefunden.';
    if (!head.includes(`· ${S.id} ·`)) return `Der Text gehört zu einer anderen Figur (${(head.split(' · ')[1] || '?')}), nicht zu ${S.id}.`;
    const n = S.keys.length;
    const pzl = L.find((l) => /^Pause am Anfang: /.test(l));
    const pzm = pzl && pzl.match(/^Pause am Anfang: ([\d.]+) s(?: \(t = ([\d.]+)\))?/);
    const lit2obj = (l) => JSON.parse(l.replace(/([{,]\s*)([A-Za-z_]\w*)\s*:/g, '$1"$2":'));
    const easeOf = (name) => Object.keys(EASE).find((k) => name.startsWith(EASE[k])) || null;
    // Zeilen lesen (Bildnummern wie im Text)
    const rows = [];
    let tot = null;
    try {
      for (let li = 0; li < L.length; li++) {
        const m = L[li].match(/^Bild (\d+) von (\d+) \(t = ([\d.]+)(?:, Übergang ([^,)]+))?/);
        let r = null;
        if (m) {
          tot = +m[2];
          r = { num: +m[1], t: +m[3], e: m[4] ? easeOf(m[4]) : null, neu: /neu eingefügt/.test(L[li]) };
          const h = L[li].match(/hält ([\d.]+) s bis t = ([\d.]+)/);
          if (h) r.hold = { sec: +h[1], until: +h[2] };
        } else if (n === 1 && /^Standbild/.test(L[li])) r = { num: 1 };
        if (!r) continue;
        const same2 = L[li].match(/gleiche Pose wie Bild (\d+)/);
        if (same2) r.sameAs = +same2[1];
        else if (L[li + 1] && L[li + 1][0] === '{') r.p = E.full(lit2obj(L[li + 1]));
        rows.push(r);
      }
    } catch (err) {
      return 'Der Text ließ sich nicht lesen (Posen-Zeile beschädigt?).';
    }
    if (!rows.length) return 'Im Text stehen keine Bilder.';
    keep();
    // Eingefügte Bilder des Textes, die hier noch fehlen, an ihrer Zeit einfügen (ihre Pose kommt gleich aus dem Text)
    let kzeit = null;
    if (S.kata) {
      const M = S.kata.M;
      const bm = (L.find((l) => /^Bilder: /.test(l)) || '').match(/^Bilder: (.*) \(Zeit ab Start: (.*) s\)$/);
      if (bm) {
        const ts = bm[2].split(', ').map((x) => +x.replace(',', '.'));
        kzeit = ts;
        bm[1].split(', ').forEach((name, j) => {
          const t = M.t0 + ts[j];
          if (name !== 'Eingefügt' || !Number.isFinite(t) || M.frames.some((f) => Math.abs(f.t - t) < 0.005)) return;
          const at = M.frames.findIndex((f) => f.t > t);
          if (at > 0) place(at, t, M.at(t));
        });
      }
    } else if (n > 1) {
      rows.filter((r) => r.neu && !S.tm.some((x) => Math.abs(x.t - r.t) < 5e-4)).forEach((r) => {
        const at = S.tm.findIndex((x) => x.t > r.t);
        if (at > 0) place(at, r.t, E.timeline(effKeys(), S.e.d.fix)(r.t));
      });
    }
    // Neue Texte zählen ohne gehaltene Bilder (Halten steht beim Bild); ältere zählten jedes Bild außer der Pause am Anfang
    let map;
    if (kzeit) {
      // Kata: Bilder nach ihrer Zeit zuordnen (ältere Texte kennen manche Bilder noch nicht, z. B. die des Armwegs)
      const M = S.kata.M;
      map = (num) => {
        const t = M.t0 + kzeit[num - 1];
        let best = null;
        M.frames.forEach((f, i) => { const d = Math.abs(f.t - t); if (d < 0.006 && (best == null || d < Math.abs(M.frames[best].t - t))) best = i; });
        return best;
      };
    } else if (n === 1 || tot === nTot()) {
      // Halten wie im Text (von hinten, damit die Nummern davor stimmen)
      rows.slice().sort((x, y) => y.num - x.num).forEach((r) => {
        const i = showList()[r.num - 1];
        if (i != null && i > 0) setHold(i, r.hold ? r.hold.sec : 0, true);
      });
      if (pzm) setHold(0, +pzm[1], true);
      else if (PZ()) setHold(0, 0, true);
      map = (num) => showList()[num - 1];
    } else {
      const old = S.keys.map((_, i) => i).filter((i) => !(pzl && i === 1));
      if (tot !== old.length) return `Der Text hat ${tot} Bilder, die Figur hier ${nTot()}.`;
      if (pzl && !PZ()) return 'Der Text hat eine Pause am Anfang, diese Figur nicht.';
      map = (num) => old[num - 1];
    }
    rows.forEach((r) => {
      const i = map(r.num);
      if (i == null) return;
      const src = r.p || (r.sameAs != null ? (rows.find((x) => x.num === r.sameAs) || {}).p || S.edits[map(r.sameAs)] || S.frames[map(r.sameAs)] : null);
      if (src) {
        if (same(rounded(src), rounded(S.frames[i]))) delete S.edits[i];
        else S.edits[i] = clone(src);
      }
      if (r.t != null && !S.kata) S.tm[i].t = r.t;
      if (r.e) S.tm[i].e = r.e;
      if (r.hold && holdEnd(i) > i) S.tm[holdEnd(i)].t = r.hold.until;
    });
    if (pzm && PZ()) S.tm[holdEnd(0)].t = pzm[2] ? +pzm[2] : Math.round((S.tm[0].t + +pzm[1] / S.dur) * 1000) / 1000;
    syncHolds();
    const k = head.match(/Kernbild = Bild (\d+)/);
    if (k && map(+k[1]) != null) S.k0 = map(+k[1]);
    const du = head.match(/\(dur ([\d.]+)/);
    if (du) S.dur = +du[1];
    const cam = L.find((l) => /^Kamera/.test(l));
    const cm = cam && cam.match(/Drehung (-?\d+)°, Neigung (-?\d+)°/);
    if (cm && !/wie in der App/.test(cam)) {
      S.kcam = { y: +cm[1], p: +cm[2] };
      Object.assign(S.cam, { yaw: S.kcam.y, pitch: S.kcam.p });
      S.fit = true;
    }
    const hl = L.findIndex((l) => /^Trefferfläche: /.test(l));
    if (hl >= 0) {
      if (/^Trefferfläche: keine/.test(L[hl])) S.hit = null;
      else if (L[hl + 1] && L[hl + 1][0] === '{') {
        try {
          const o = lit2obj(L[hl + 1]);
          if (FLN[o.fl]) S.hit = Object.assign({ x: 0, y: 0, z: 0, rot: 0 }, o);
        } catch (err) { /* Zeile beschädigt: Fläche bleibt */ }
      }
      S.hitAll = /alle Techniken/.test(L[hl]);
      hpanel();
    }
    if (S.kata) {
      const gl = L.find((l) => /^Gilt für: /.test(l));
      if (gl) S.kata.gilt = /überall/.test(gl) ? 'ueberall' : 'hier';
      kinfo();
    }
    const at = S.k;
    S.k = null;
    // (ein angehaltenes Abspielen gehört zu den Bildern vor dem Import)
    S.play = null;
    goFrame(at);
    return `Importiert: ${rows.length} Bild${rows.length === 1 ? '' : 'er'}${k ? `, Kernbild Bild ${nr(S.k0)}` : ''}${du ? `, Dauer ${Math.round(S.dur * 10000) / 10000}` : ''}${S.kcam ? ', Kamera' : ''}${hl >= 0 ? ', Trefferfläche' : ''}.`;
  }

  function onClick(ev) {
    if (!S) return;
    const tb = ev.target.closest('[data-tab]');
    if (tb) return tab(tb.dataset.tab);
    const pmb = ev.target.closest('[data-pm]');
    if (pmb) {
      const inp = S.dlg.querySelector(`.${pmb.dataset.pm}`);
      const v = clamp(Math.round((+inp.value + +(pmb.dataset.st || inp.step) * +pmb.dataset.d) * 100) / 100, +inp.min, +inp.max);
      inp.value = v;
      inp.dispatchEvent(new Event('input'));
      return;
    }
    const b = ev.target.closest('[data-pe]');
    if (!b) return;
    const a = b.dataset.pe;
    if (a === 'help') {
      const h = S.dlg.querySelector('.pe-helptext');
      h.hidden = !h.hidden;
      b.setAttribute('aria-expanded', String(!h.hidden));
      return;
    }
    const J = E.solve(S.P);
    const msg = S.dlg.querySelector('.pe-msg');
    if (a === 'v-front' || a === 'v-side' || a === 'v-top') {
      S.fit = true;
      if (a === 'v-front') Object.assign(S.cam, { yaw: S.P.yaw, pitch: 6 });
      if (a === 'v-side') Object.assign(S.cam, { yaw: S.P.yaw - 90, pitch: 6 });
      if (a === 'v-top') Object.assign(S.cam, { yaw: S.P.yaw, pitch: 86 });
      draw();
      text();
    }
    // Markierungen (Punkte, Linien) aus- und einblenden, um die Figur ungestört anzusehen; ohne Punkte nur drehen und zoomen
    if (a === 'hide') {
      S.hide = !S.hide;
      b.setAttribute('aria-pressed', String(S.hide));
      b.textContent = S.hide ? 'Punkte an' : 'Punkte aus';
      draw();
    }
    if (a === 'play') return play();
    if (a === 'ins') return !S.play && S.keys[S.k].neu ? removeHere() : insertHere();
    if (a === 'gilt-hier' || a === 'gilt-ueberall') {
      S.kata.gilt = a === 'gilt-hier' ? 'hier' : 'ueberall';
      kinfo();
      text();
      return;
    }
    // Arm-Ablauf der Kata-Bewegung öffnen; die Bewegung samt Änderungen bleibt für „←“ gemerkt
    if (a === 'kdef') {
      const M = S.kata.M;
      const q = M.quelle;
      const back = { M, text: S.text, dirty: dirty(), gilt: S.kata.gilt };
      if (q.lexikon) open(q.def, q.def, { back });
      else open(`kd:${q.def}`, `${q.def} (Ablauf nur für Kata)`, { def: SK.kataFigur.defOf(q.def), back });
      S.dlg.querySelector('.pe-msg').textContent = `Arm-Ablauf ${q.def}${q.gespiegelt ? ' – in der Kata gespiegelt' : ''}. ← führt zurück zu ${M.kata.name} ${M.n}.`;
      return;
    }
    if (a === 'back') {
      if (!S.back) return;
      if (dirty() && !window.confirm('Zurück zur Kata? Deine Änderungen an diesem Ablauf sind noch nicht kopiert.')) return;
      openKata(S.back.M, S.back);
      return;
    }
    if (a === 'stop') return stop();
    if (a === 'slow') {
      S.speed = S.speed < 1 ? 1 : 0.25;
      frames();
      return;
    }
    if (a === 'full') return full(!S.dlg.classList.contains('pe-full'));
    if (a === 'imp' || a === 'impx') {
      const box = S.dlg.querySelector('.pe-imp');
      box.hidden = a === 'impx' || !box.hidden;
      if (!box.hidden) {
        const ta = box.querySelector('.pe-imptext');
        ta.value = '';
        ta.focus();
        if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then((t) => { if (/Editor · /.test(t) && !ta.value) ta.value = t; }).catch(() => {});
      }
      return;
    }
    if (a === 'impok') {
      const r = importText(S.dlg.querySelector('.pe-imptext').value);
      msg.textContent = r;
      if (/^Importiert/.test(r)) S.dlg.querySelector('.pe-imp').hidden = true;
      return;
    }
    if (a === 'pz-' || a === 'pz+') {
      setHold(S.k, holdSec(S.k) + (a === 'pz+' ? 0.05 : -0.05));
      return;
    }
    if (a === 'restore') {
      const t = LAST && LAST.id === S.id ? LAST.text : null;
      LAST = null;
      msg.textContent = t ? importText(t) : '';
      return;
    }
    // Handy: Zeit mit − / + (0,05 s)
    if (a === 'seg-' || a === 'seg+') {
      if (!S.k) return;
      const seg = (S.tm[S.k].t - S.tm[S.k - 1].t) * S.dur;
      setSeg(S.k, clamp(Math.round((seg + (a === 'seg+' ? 0.05 : -0.05)) * 20) / 20, 0.05, 3));
      return;
    }
    if (a === 'tot-' || a === 'tot+') {
      const n = S.tm.length;
      const tot = (S.tm[n - 1].t - S.tm[0].t) * S.dur;
      const nt = clamp(Math.round((tot + (a === 'tot+' ? 0.05 : -0.05)) * 20) / 20, 0.3, 10);
      S.dur = Math.round(((S.dur * nt) / tot) * 10000) / 10000;
      timing();
      return;
    }
    if (a === 'camset' || a === 'camreset') {
      const c = camInfo();
      const c0 = camInfo0();
      S.kcam = a === 'camset' && (c.y !== c0.y || c.p !== c0.p) ? c : null;
      save();
      text();
      msg.textContent = S.kcam ? `Kamera übernommen: Drehung ${c.y}°, Neigung ${c.p}°.` : 'Es gilt wieder die Kamera der App.';
      return;
    }
    if (a === 'fbest') {
      if (S.k === S.k0) return;
      S.k0 = S.k;
      save();
      text();
      msg.textContent = `Bild ${nr(S.k)} ist jetzt das Kernbild.`;
      return;
    }
    if (a === 'fprev' || a === 'fnext') {
      if (S.play) S.play = null;
      const sl = showList();
      let i = a === 'fnext' ? sl.find((j) => j > S.k) : sl.filter((j) => j < S.k).pop();
      if (i == null) i = S.k;
      if (i !== S.k) goFrame(i);
      else { frames(); draw(); }
      return;
    }
    if (a === 'cpgo') {
      const j = +S.dlg.querySelector('.pe-cpsrc').value;
      const mir = S.dlg.querySelector('.pe-cpm').checked;
      applyPose(srcPose(j), mir, null);
      msg.textContent = `Pose von Bild ${nr(j)}${mir ? ' gespiegelt' : ''} übernommen (↶ nimmt es zurück).`;
      return;
    }
    if (a === 'cppart') {
      const j = +S.dlg.querySelector('.pe-cpp').value;
      applyPose(srcPose(j), false, S.sel);
      msg.textContent = `${partOf(S.sel).label} von Bild ${nr(j)} übernommen (↶ nimmt es zurück).`;
      return;
    }
    if (a === 'horig') {
      S.hit = S.hit0 && clone(S.hit0);
      S.hitAll = false;
      hpanel();
      text();
      draw();
      msg.textContent = 'Trefferfläche zurück auf den Stand der App.';
      return;
    }
    if (a === 'undo' && S.undo.length) { S.P = S.undo.pop(); panel(); changed(false); }
    if (a === 'orig') {
      if (same(rounded(S.P), rounded(S.orig)) && !timingChanged(S.k)) return;
      push();
      S.P = clone(S.orig);
      S.tm[S.k] = Object.assign({}, S.tk[S.k]);
      S.t = S.tm[S.k].t;
      panel();
      changed(false);
      msg.textContent = 'Bild zurück auf die gespeicherte Pose der App (↶ holt deine Änderungen zurück).';
    }
    if (a === 'copy') {
      const ta = S.dlg.querySelector('.pe-text');
      const done = () => { S.clean = S.text; msg.textContent = 'Kopiert – jetzt im Chat einfügen.'; };
      const fallback = () => {
        tab('ausgabe');
        ta.focus();
        ta.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
        if (ok) S.clean = S.text;
        msg.textContent = ok ? 'Kopiert – jetzt im Chat einfügen.' : 'Kopieren ging nicht – Text unten markieren und kopieren.';
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(S.text).then(done, fallback);
      else fallback();
    }
  }

  /* ---------- Bild und Anfasser ---------- */
  // Figur einpassen: Blickpunkt in die Mitte der Figur, Abstand so, dass sie die Bildfläche füllt
  // (beim Öffnen und bei Vorne/Seite/Oben; Drehen und Zoomen lassen die Kamera dann in Ruhe)
  function fit(w, h) {
    const J = E.solve(S.P);
    const pts = [add(J.head, [0, 0.13, 0]), J.toeL, J.toeR, J.heelL, J.heelR, J.tipL, J.tipR, J.fistL, J.fistR, J.elbowL, J.elbowR, J.kneeL, J.kneeR, J.shL, J.shR, J.pel];
    const cam = S.cam;
    cam.fov = 30;
    cam.dist = 6;
    cam.target = [0, 1, 2].map((i) => (Math.min(...pts.map((p) => p[i])) + Math.max(...pts.map((p) => p[i]))) / 2);
    // Gelenke plus Körperbreite (Gi, Gürtel) quer zur Blickrichtung
    const box = () => {
      const C = E.camera(cam, w, h);
      const q = pts.flatMap((p) => [C.project(add(p, mul(C.cu, 0.28))), C.project(add(p, mul(C.cu, -0.28)))]);
      const xs = q.map((v) => v[0]);
      const ys = q.map((v) => v[1]);
      return { C, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
    };
    for (let it = 0; it < 8; it++) {
      // Abstand fest, Blickwinkel passend (schmale, hohe Bildfläche am Handy: weiterer Winkel statt sehr weiter Kamera)
      let B = box();
      const k = Math.max((B.x1 - B.x0) / (w * 0.9), (B.y1 - B.y0) / (h * 0.86), 0.05);
      cam.fov = clamp((2 * Math.atan(Math.tan((cam.fov * Math.PI) / 360) * k) * 180) / Math.PI, 8, 90);
      // dann mittig rücken
      B = box();
      const m = (2 * cam.dist) / (B.C.f * h);
      cam.target = add(add(cam.target, mul(B.C.cu, ((B.x0 + B.x1) / 2 - w / 2) * m)), mul(B.C.cv, -((B.y0 + B.y1) / 2 - h / 2) * m));
    }
  }
  let raf = 0;
  function draw() {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (!S) return;
      const cv = S.dlg.querySelector('.pe-cv');
      const stage = cv.parentElement;
      const cw = stage.clientWidth || 1;
      const ch = stage.clientHeight || 1;
      let r = Math.min(window.devicePixelRatio || 1, 2);
      if (S.fast) r = Math.min(r, Math.sqrt(180000 / (cw * ch)));
      const w = Math.max(80, Math.round(cw * r));
      const h = Math.max(80, Math.round(ch * r));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      if (S.fit) { S.fit = false; fit(w, h); }
      const ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, w, h);
      // Trefferfläche rot wie in der App; sie sitzt fest am Körperteil und wandert mit, wenn die Pose geändert wird
      const pose = S.play ? S.play.pose : S.P;
      const C = E.draw(ctx, w, h, pose, S.cam, { mode: 0, hit: SK.fig3d.spots(S.e, E.solve(pose), hov()) });
      if (!C) {
        S.dlg.querySelector('.pe-msg').textContent = 'Die Figur lässt sich auf diesem Gerät nicht zeichnen (kein WebGL 2).';
        return;
      }
      S.C = C;
      S.scale = w / cw;
      const c = camInfo();
      S.dlg.querySelector('.pe-cam').textContent = `Kamera ${c.y}° · ${c.p}°`;
      if (!S.hide && !S.play) handles(ctx, C, r);
    });
  }
  const COL = { L: '#1565c0', R: '#c62828', C: '#2e7d32' };
  function spots() {
    const J = E.solve(S.P);
    return PARTS.filter((p) => !footLocked(p.id)).map((p) => ({ p, w: p.pt(J), q: S.C.project(p.pt(J)) }));
  }
  function handles(ctx, C, r) {
    const J = E.solve(S.P);
    ctx.save();
    // Knochenlinien dünn, damit die Punkte zuzuordnen sind
    ctx.lineWidth = 1.5 * r;
    ctx.strokeStyle = 'rgba(0,0,0,.35)';
    [['shL', 'elbowL', 'wristL'], ['shR', 'elbowR', 'wristR'], ['hipL', 'kneeL', 'ankleL'], ['hipR', 'kneeR', 'ankleR']].forEach((ch) => {
      ctx.beginPath();
      ch.forEach((k, i) => { const q = C.project(J[k]); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
      ctx.stroke();
    });
    spots().forEach(({ p, q }) => {
      const sel = p.id === S.sel;
      ctx.beginPath();
      ctx.arc(q[0], q[1], (sel ? 9 : 6) * r, 0, Math.PI * 2);
      ctx.fillStyle = COL[p.s || 'C'];
      ctx.globalAlpha = sel ? 1 : 0.8;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineWidth = (sel ? 3 : 1.5) * r;
      ctx.strokeStyle = '#fff';
      ctx.stroke();
    });
    ctx.restore();
  }

  function bindStage(stage) {
    const pts = new Map();
    let grab = null; // gezogener Punkt
    let pinch = 0;
    const xy = (ev) => { const b = stage.getBoundingClientRect(); return [(ev.clientX - b.left) * (S.scale || 1), (ev.clientY - b.top) * (S.scale || 1)]; };
    stage.addEventListener('contextmenu', (ev) => ev.preventDefault());
    // Bild verschieben: Bildschirm-Pixel → Blickpunkt in der Bildebene (die Figur folgt dem Finger)
    const pan = (dx, dy) => {
      const C = S.C;
      const k = (2 * S.cam.dist) / (C.f * (stage.clientHeight || 1));
      S.cam.target = add(add(S.cam.target, mul(C.cu, -dx * k)), mul(C.cv, dy * k));
    };
    // Mausrad: zoomen (PC)
    stage.addEventListener('wheel', (ev) => {
      if (!S || !S.C) return;
      ev.preventDefault();
      S.cam.dist = clamp(S.cam.dist * Math.exp(ev.deltaY * (ev.deltaMode === 1 ? 0.05 : 0.0018)), 1.2, 14);
      S.fast = true;
      draw();
      clearTimeout(S.wheelT);
      S.wheelT = setTimeout(() => S && changed(false, true), 200);
    }, { passive: false });
    stage.addEventListener('pointerdown', (ev) => {
      if (!S || !S.C) return;
      // Werkzeugleiste und Hilfe im Bild sind Knöpfe, kein Ziehen
      if (ev.target.closest('button, .pe-helptext')) return;
      if (S.play && !S.play.paused) { S.play = null; frames(); }
      stage.setPointerCapture && stage.setPointerCapture(ev.pointerId);
      // rechte/mittlere Maustaste oder Umschalt: verschieben statt drehen
      pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, pan: ev.button === 1 || ev.button === 2 || ev.shiftKey });
      if (pts.size === 2) {
        grab = null;
        const [a, b] = [...pts.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
        return;
      }
      // nächster Punkt in Fingerreichweite; der gewählte zuerst
      const [px, py] = xy(ev);
      const reach = 26 * (S.scale || 1);
      let best = null;
      (S.hide || S.play ? [] : spots()).forEach((s) => {
        const d = Math.hypot(s.q[0] - px, s.q[1] - py) - (s.p.id === S.sel ? 8 * (S.scale || 1) : 0);
        if (d < reach && (!best || d < best.d)) best = Object.assign({ d }, s);
      });
      if (best) {
        if (best.p.id !== S.sel) select(best.p.id);
        push();
        const z = dot(sub(best.w, S.C.ro), S.C.cw);
        grab = { id: best.p.id, w0: best.w, x0: ev.clientX, y0: ev.clientY, k: (2 * z) / (S.C.f * (stage.clientHeight || 1)), moved: false };
      } else grab = null;
    });
    stage.addEventListener('pointermove', (ev) => {
      const p = pts.get(ev.pointerId);
      if (!p || !S) return;
      const dx = ev.clientX - p.x;
      const dy = ev.clientY - p.y;
      p.x = ev.clientX;
      p.y = ev.clientY;
      if (pts.size >= 2) {
        // zwei Finger: Abstand zoomt, Mitte verschiebt (ein Finger bewegt die Mitte um die Hälfte)
        pan(dx / 2, dy / 2);
        const [a, b] = [...pts.values()];
        const dd = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch > 10) S.cam.dist = clamp(S.cam.dist * (pinch / dd), 1.2, 14);
        pinch = dd;
        S.fast = true;
        draw();
        return;
      }
      if (grab) {
        const C = S.C;
        const mx = (ev.clientX - grab.x0) * grab.k;
        const my = (ev.clientY - grab.y0) * grab.k;
        setPoint(S.P, grab.id, add(add(grab.w0, mul(C.cu, mx)), mul(C.cv, -my)));
        grab.moved = true;
        changed(true);
      } else if (p.pan) {
        pan(dx, dy);
        S.fast = true;
        draw();
      } else {
        S.cam.yaw -= dx * 0.45;
        S.cam.pitch = clamp(S.cam.pitch + dy * 0.35, -4, 86);
        S.fast = true;
        draw();
      }
    });
    const up = (ev) => {
      if (!pts.has(ev.pointerId)) return;
      pts.delete(ev.pointerId);
      if (pts.size) return;
      // nur angetippt: kein Schritt zum Rückgängigmachen
      if (grab && !grab.moved) S.undo.pop();
      const moved = !!(grab && grab.moved);
      grab = null;
      if (S) changed(false, !moved);
    };
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
  }

  // state: offener Editor (für Tests)
  window.addEventListener('beforeunload', (ev) => { if (dirty()) { ev.preventDefault(); ev.returnValue = ''; } });
  // (seek, insertHere, removeHere, importText: für tools/test/smoke.js)
  SK.poseEditor = { enabled, setEnabled, open, openKata, diff, setPoint, loc, footRoll, setFootRoll, legTwist, setLegTwist, elbowSpread, setElbowSpread, state: () => S, seek, insertHere, removeHere, importText };
})();
