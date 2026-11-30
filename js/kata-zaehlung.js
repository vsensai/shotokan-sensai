/* Zählung & Bausteine (Wissen › Kata): Lektion „So zählt das Buch“, Übersicht und je Baustein eine Tabelle Spalten = Schritte,
   Zeilen = Kata (Daten: data/kata-bausteine.js), dazu Quizfragen und die Hinweise im Kata-Trainer (Teile ohne eigene Zahl,
   Stellen, die in einer verwandten Kata anders gezählt werden). Bilder der Schritte: Momentaufnahmen der Kata-Figur
   (SK.kataFigur.bild), erst beim Öffnen der Lektion gerechnet. */
(function () {
  'use strict';
  const { util } = SK;
  const esc = util.esc;
  const KAT = (id) => SK.kata[id];

  /* ---------- Zellen und Zeilen ---------- */
  // { n: [Zahlen], cap, ohne, teil }; null = kommt nicht vor
  function zelle(c) {
    if (c == null) return null;
    if (c === 'teil' || c === 0) return { n: [], ohne: true, teil: c === 'teil' };
    if (c === 'mit') return { n: [], ohne: true, mit: true };
    if (typeof c === 'number') return { n: [c] };
    if (Array.isArray(c)) return { n: [c[0]], cap: c[1] };
    return { n: c.n.slice(), cap: c.cap };
  }
  const verschiebe = (c, d) => c && Object.assign({}, c, { n: c.n.map((x) => x + d) });
  // Zahl, zu der eine Zelle ohne eigene Zahl gehört: die nächste Zahl der Zeile ('mit': die vorige)
  const naechste = (cells, i) => {
    if (cells[i] && cells[i].mit) {
      for (let j = i - 1; j >= 0; j--) if (cells[j] && cells[j].n.length) return cells[j].n[cells[j].n.length - 1];
      return null;
    }
    for (let j = i + 1; j < cells.length; j++) if (cells[j] && cells[j].n.length) return cells[j].n[0];
    return null;
  };
  // Stand, Technik und Zusatz einer Bewegung (gegen das Muster einer Spalte geprüft)
  const technik = (k, n) => {
    const r = k.seq[n - 1];
    return r ? `${r[1]} ${r[2]} ${r[4] || ''}` : '';
  };
  const HOEHE = /\b(Jodan|Chudan|Gedan)\b/;
  const hoeheVon = (k, n) => (HOEHE.exec(k.seq[n - 1][2]) || [])[1] || '';

  // Zeilen eines Bausteins (ohne Wiederholungen), mit Ausnahme-Kennzeichen
  const zeilenCache = new Map();
  function zeilen(b) {
    if (zeilenCache.has(b)) return zeilenCache.get(b);
    const rows = b.zeilen.map((r) => ({ src: r, k: KAT(r.kata), cells: r.z.map(zelle), auch: r.auch || [] }));
    // Spalten, in denen die Kata verschieden zählen (eigene Zahl oder nicht, Höhe, Anzahl der Zahlen); `vergleich` legt
    // Spalten mit derselben Technik zusammen (Nagashi-uke vor bzw. nach dem Manji-uke)
    const gruppen = b.vergleich || b.spalten.map((_, i) => [i]);
    const art = (r, g) => {
      const c = g.map((i) => r.cells[i]).find(Boolean);
      if (!c) return null;
      if (c.ohne) return 'ohne';
      const i = g.find((j) => r.cells[j]);
      return `${c.n.length}${b.spalten[i].hoehe ? hoeheVon(r.k, c.n[0]) : ''}`;
    };
    const anders = new Set();
    gruppen.forEach((g) => {
      const arten = rows.map((r) => art(r, g)).filter(Boolean);
      if (new Set(arten).size < 2) return;
      g.forEach((i) => anders.add(i));
      // Mehrheit: was die meisten Kata so zählen; wer abweicht, ist eine Ausnahme
      const zahl = {};
      arten.forEach((a) => (zahl[a] = (zahl[a] || 0) + 1));
      const max = Math.max(...Object.values(zahl));
      const mehrheit = Object.keys(zahl).filter((a) => zahl[a] === max);
      rows.forEach((r) => {
        const a = art(r, g);
        if (a && mehrheit.length === 1 && a !== mehrheit[0]) r.ausnahme = true;
      });
    });
    rows.forEach((r) => (r.ausnahme = r.ausnahme || !!r.src.ausnahme));
    rows.anders = anders;
    zeilenCache.set(b, rows);
    return rows;
  }
  const zahlen = (cells) => cells.flatMap((c) => (c ? c.n : []));
  // „5–7 · 8–10“: Bereich der Zeile und ihrer Wiederholungen
  function wo(r) {
    const z = zahlen(r.cells);
    const lo = Math.min(...z);
    const hi = Math.max(...z);
    return [0].concat(r.auch).map((d) => (lo === hi ? `${lo + d}` : `${lo + d}–${hi + d}`)).join(' · ');
  }
  const folge = (b, r) => b.spalten.map((s, i) => r.cells[i] && (r.cells[i].cap && !/^\d/.test(r.cells[i].cap) ? r.cells[i].cap : s.name)).filter(Boolean).join(' → ');

  /* ---------- Kästchen ---------- */
  function chip(k, n, o) {
    const opt = o || {};
    const cls = ['zk', opt.klein && 'klein', k.kiai.includes(n) && 'kiai', k.slow.includes(n) && 'slow',
      k.continuous.some((g) => g.includes(n) && g.includes(n + 1)) && 'link', opt.cur && 'cur'].filter(Boolean).join(' ');
    return `<span class="${cls}">${n}</span>`;
  }
  const ohneChip = (klein) => `<span class="zk ohne${klein ? ' klein' : ''}" title="ohne eigene Zahl">–</span>`;
  const lvl = (h) => (h ? `<span class="lvl lvl-${h[0]}">${h}</span>` : '');
  const kette = (k, cells, o) => cells.filter(Boolean).map((c) => (c.ohne ? ohneChip(true) : c.n.map((n) => chip(k, n, Object.assign({ klein: true }, o && { cur: o.cur === n }))).join(''))).join('');

  /* ---------- Bilder (Momentaufnahmen der Kata-Figur) ---------- */
  const bildBox = (spec) => (spec && SK.kataFigur && SK.kataFigur.bild ? `<span class="zk-bild" data-zk-bild="${esc(spec.join('|'))}" aria-hidden="true"></span>` : '');
  // nach dem Einfügen einer Lektion: Bilder rechnen (der Reihe nach, im Hintergrund)
  SK.zaehlBilder = function (root) {
    root.querySelectorAll('[data-zk-bild]').forEach((box) => {
      const [id, n, name, yaw] = box.dataset.zkBild.split('|');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round((box.clientWidth || 74) * dpr);
      const h = Math.round((box.clientHeight || 80) * dpr);
      SK.kataFigur.bild(id, Number(n), name || null, w, h, yaw ? Number(yaw) : null).then((url) => {
        box.style.backgroundImage = `url("${url}")`;
        box.classList.add('fertig');
      }).catch(() => box.classList.add('leer'));
    });
  };

  /* ---------- Lerntexte ---------- */
  const LEGENDE = `<div class="zk-legende"><span>${'<span class="zk klein">5</span>'} eigene Zahl</span><span>${ohneChip(true)} ohne eigene Zahl</span><span><span class="zk klein link"></span> fließend weiter</span><span><span class="zk klein slow"></span> langsam</span><span><span class="zk klein kiai"></span> Kiai</span><span>Σ Zahlen der Folge</span></div>`;

  function zelleHtml(b, r, i) {
    const c = r.cells[i];
    if (!c) return '<td class="zk-leer"><span class="muted">–</span></td>';
    if (c.ohne) {
      const nx = naechste(r.cells, i);
      return `<td>${ohneChip()}<span class="zk-cap">${c.teil ? `„Teil 1“ der ${nx}` : c.mit ? `steckt in der ${nx}` : `gehört zur ${nx}`}</span></td>`;
    }
    const h = b.spalten[i].hoehe ? lvl(hoeheVon(r.k, c.n[0])) : '';
    return `<td><span class="zk-zahlen">${c.n.map((n) => chip(r.k, n, { klein: c.n.length > 1 })).join('')}</span>${h ? `<span class="zk-cap">${h}</span>` : ''}${c.cap ? `<span class="zk-cap">${esc(c.cap)}</span>` : ''}</td>`;
  }

  function tabelle(b) {
    const rows = zeilen(b);
    const head = b.spalten.map((s) => `<th>${bildBox(s.bild)}<b>${esc(s.name)}</b>${s.note ? `<small>${esc(s.note)}</small>` : ''}</th>`).join('');
    const body = rows.map((r) => `<tr${r.ausnahme ? ' class="zk-ausn"' : ''}><td class="zk-kata"><b>${esc(r.k.name)}</b><small>${wo(r)}</small>${r.ausnahme ? '<span class="pill due">Ausnahme</span>' : ''}</td>${b.spalten.map((_, i) => zelleHtml(b, r, i)).join('')}<td class="zk-sum" title="Zahlen dieser Folge">${zahlen(r.cells).length}</td></tr>`).join('');
    return `<div class="zk-tab-wrap"><table class="zk-tab zk-matrix"><thead><tr><th></th>${head}<th class="zk-sum-h" title="Zahlen dieser Folge">Σ</th></tr></thead><tbody>${body}</tbody></table></div>${LEGENDE}`;
  }

  // alle Mae-geri der Kata mit Höhe
  function maeGeriListe() {
    const out = [];
    SK.kataOrder.forEach((id) => {
      const k = KAT(id);
      const ns = k.seq.filter((r) => /Mae-geri/.test(r[2])).map((r) => r[0]);
      if (ns.length) out.push({ k, ns, h: [...new Set(ns.map((n) => hoeheVon(k, n)))] });
    });
    return out;
  }
  const jodanKata = () => maeGeriListe().filter((x) => x.h.includes('Jodan')).map((x) => x.k.name);

  function maeGeriHtml() {
    const rows = maeGeriListe().map((x) => `<tr><td class="zk-kata"><b>${esc(x.k.name)}</b></td><td class="zk-links"><span class="zk-kette">${x.ns.map((n) => chip(x.k, n, { klein: true })).join('')}</span></td><td>${x.h.map(lvl).join(' ')}</td></tr>`).join('');
    return `<div class="zk-karte"><h3>Mae-geri in allen Kata</h3><table class="zk-tab zk-liste"><tbody>${rows}</tbody></table>
      <div class="zk-merk"><b>Regel</b>Mae-geri ist Chudan – außer in ${jodanKata().join(' und ')}.</div></div>`;
  }

  function bausteinLernen(b) {
    return () => `<p class="muted">Spalten sind die Schritte der Folge, Zeilen die Kata. Die Zahl im Kästchen ist die Bewegung im Buch; wo ein Schritt keine eigene Zahl hat, steht „–“.</p>
      <div class="zk-karte">${tabelle(b)}<div class="zk-merk"><b>Merksatz</b>${esc(b.merk)}</div></div>
      ${b.maeGeri ? maeGeriHtml() : ''}
      <p><a class="btn" href="#/quiz/kz-${b.id}">Quiz zu diesem Baustein</a></p>`;
  }

  function pillVon(b) {
    const n = zeilen(b).filter((r) => r.ausnahme).length;
    if (b.pill) return `<span class="pill due">${esc(b.pill)}</span>`;
    if (n) return `<span class="pill due">${n} ${n === 1 ? 'Ausnahme' : 'Ausnahmen'}</span>`;
    return '<span class="pill">überall gleich</span>';
  }

  function uebersicht() {
    const karten = SK.bausteine.map((b) => {
      const rows = zeilen(b);
      // Vorschau: eine übliche Zeile und (falls vorhanden) die Ausnahme
      const zeig = [rows.find((r) => !r.ausnahme) || rows[0], rows.find((r) => r.ausnahme)].filter(Boolean);
      const mini = zeig.map((r) => `<span class="zk-mini-k">${kette(r.k, r.cells)}</span>`).join('');
      const kata = [...new Set(rows.map((r) => r.k.name))].join(' · ');
      return `<a class="zk-nav" href="#/wissen/kz-${b.id}"><span class="zk-nav-t"><b>${esc(b.titel)}</b><small>${esc(kata)}</small><span class="zk-mini">${mini}${pillVon(b)}</span></span><span class="zk-chev" aria-hidden="true">›</span></a>`;
    }).join('');
    return `<p>Folgen, die in mehreren Kata vorkommen – und wie das Buch sie dort jeweils zählt. Wer eine Folge einmal kennt, merkt sich nur noch die Abweichung.</p>${karten}
      <p class="muted small">Die Regeln dahinter: <a href="#/wissen/kz-regeln">So zählt das Buch</a>.</p>`;
  }

  function beispiel(bsp) {
    const [id, cells, text] = bsp;
    const k = KAT(id);
    const cs = cells.map(zelle);
    return `<span class="zk-bsp">${kette(k, cs)}<span>${esc(text)}, ${esc(k.name)}</span></span>`;
  }

  function regeln() {
    const liste = SK.zaehlRegeln.map((r, i) => `<div class="zk-regel"><span class="zk-nr">${i + 1}</span><div><p><b>${esc(r.titel)}</b>${r.text ? ` ${esc(r.text)}` : ''}</p>${r.bsp ? beispiel(r.bsp) : ''}${r.falle ? `<p class="zk-falle"><b>Achtung:</b> ${esc(r.falle.text)}</p>${beispiel(r.falle.bsp)}` : ''}</div></div>`).join('');
    const ausn = SK.zaehlAusnahmen.map((a) => `<tr><td>${esc(a.wo)}</td><td>${esc(a.text)}${a.regel ? ` <span class="muted">(gegen Regel ${a.regel})</span>` : ''}${a.baustein ? ` <a href="#/wissen/kz-${a.baustein}">ansehen ›</a>` : ''}</td></tr>`).join('');
    return `<p>Jede Zahl im Buch ist eine Stellung mit eigenem Bild – meist eine Technik mit Kime. Sechs Regeln decken fast alles ab; die Ausnahmen stehen darunter.</p>
      <div class="zk-karte">${liste}
        <div class="zk-merk"><b>Zahl ist nicht Rhythmus</b>Mehrere Zahlen können in einem Zug laufen (grüner Rand <span class="zk klein link"></span>). Erst die Zahlen merken, dann den Rhythmus.</div></div>
      <div class="zk-karte"><h3>Ausnahmen</h3><table class="zk-ausnahmen"><tbody>${ausn}</tbody></table></div>
      <p>Weiter mit den <a href="#/wissen/kz-bausteine">Kata-Bausteinen</a>: gleiche Folgen in verschiedenen Kata nebeneinander.</p>`;
  }

  /* ---------- Fragen ---------- */
  const src = (k, n) => SK.bookSrc(k.seq[n - 1][3], k.vol);
  const srcZeile = (r) => src(r.k, zahlen(r.cells)[0]);
  // kleine Tabelle aller Zeilen nach der Antwort (aktuelle Kata hervorgehoben)
  const vergleichHtml = (b, hier) => `<table class="zk-tab zk-liste zk-nach">${zeilen(b).map((r) => `<tr${r === hier ? ' class="zk-hier"' : ''}><td class="zk-kata"><b>${esc(r.k.name)}</b><small>${wo(r)}</small></td><td class="zk-links"><span class="zk-kette">${kette(r.k, r.cells)}</span></td></tr>`).join('')}</table>`;
  function beschreibe(b, r) {
    return b.spalten.map((s, i) => {
      const c = r.cells[i];
      if (!c) return null;
      const name = c.cap && !/^\d/.test(c.cap) ? c.cap : s.name;
      if (c.ohne) return `${s.name} ohne eigene Zahl (${c.mit ? 'steckt in der' : 'gehört zur'} ${naechste(r.cells, i)})`;
      return `${name} ${c.n.join(', ')}`;
    }).filter(Boolean).join(' · ');
  }
  const zahlOptionen = (c) => [c, c + 1, c - 1, c + 2, c - 2].filter((x) => x >= 1).slice(0, 4).map(String);

  function fragen(b) {
    const L = SK.qb(`kz-${b.id}`, srcZeile(zeilen(b)[0]));
    const rows = zeilen(b);
    const nachher = (r) => () => vergleichHtml(b, r);
    rows.forEach((r) => {
      const f = folge(b, r);
      const exp = `${r.k.name}: ${beschreibe(b, r)}`;
      const anzahl = zahlen(r.cells).length;
      L.mc(`${r.k.name}: ${f} – wie viele Zahlen hat diese Folge im Buch?`, zahlOptionen(anzahl), exp, srcZeile(r)).nachher = nachher(r);
      b.spalten.forEach((s, i) => {
        const c = r.cells[i];
        if (!c) return;
        // Eigene Zahl oder nicht – nur in Spalten, in denen es irgendwo einen Schritt ohne Zahl gibt
        if (rows.some((x) => x.cells[i] && x.cells[i].ohne)) {
          const ja = 'Ja – eine eigene Zahl';
          const nein = 'Nein – er gehört zur nächsten Zahl';
          const vor = 'Nein – er gehört zur vorigen Zahl';
          const opts = c.mit ? [vor, ja, nein] : c.ohne ? [nein, ja, vor] : [ja, nein, vor];
          L.mc(`${r.k.name}, Folge „${f}“: Hat der Schritt „${s.name}“ eine eigene Zahl?`, opts, exp, srcZeile(r)).nachher = nachher(r);
        }
        if (c.n.length > 1) {
          L.mc(`${r.k.name}, Folge „${f}“: Wie viele Bewegungen hat „${s.name}“?`, zahlOptionen(c.n.length), exp, srcZeile(r)).nachher = nachher(r);
        }
        if (s.hoehe && c.n.length) {
          const h = hoeheVon(r.k, c.n[0]);
          if (h) L.mc(`${r.k.name}, Folge „${f}“: In welcher Höhe wird der ${s.name} getreten?`, [h].concat(['Jodan', 'Chudan', 'Gedan'].filter((x) => x !== h)), exp, srcZeile(r)).nachher = nachher(r);
        }
      });
    });
    // Welche Kata zählt einen Schritt anders?
    b.spalten.forEach((s, i) => {
      const ohne = rows.filter((r) => r.cells[i] && r.cells[i].ohne);
      const mit = rows.filter((r) => r.cells[i] && !r.cells[i].ohne);
      const namen = (list) => [...new Set(list.map((r) => r.k.name))];
      // mindestens drei Antworten: bei nur zwei Kata fragen die Fragen je Zeile („Hat der Schritt … eine eigene Zahl?“)
      if (ohne.length && namen(mit).length >= 2 && namen(ohne).length === 1 && !namen(mit).includes(namen(ohne)[0])) {
        const andere = namen(mit);
        L.mc(`${b.titel}: In welcher Kata hat der Schritt „${s.name}“ keine eigene Zahl?`, namen(ohne).concat(andere), `${ohne[0].k.name}: ${beschreibe(b, ohne[0])}. In ${andere.join(' und ')} hat der Schritt eine eigene Zahl.`, [srcZeile(ohne[0]), srcZeile(mit[0])].join('; ')).nachher = () => vergleichHtml(b, ohne[0]);
      }
    });
    if (b.maeGeri) {
      maeGeriListe().forEach((x) => x.ns.forEach((n) => {
        const h = hoeheVon(x.k, n);
        L.mc(`${x.k.name}, Bewegung ${n}: Mae-geri – in welcher Höhe?`, [h].concat(['Jodan', 'Chudan', 'Gedan'].filter((y) => y !== h)), `Mae-geri ist Chudan – außer in ${jodanKata().join(' und ')}.`, src(x.k, n));
      }));
    }
  }

  function regelFragen() {
    const yo = KAT('heian-yondan');
    const L = SK.qb('kz-regeln', src(yo, 6));
    const mg = maeGeriListe();
    const jodan = mg.filter((x) => x.h.includes('Jodan'));
    L.multi('In welchen Kata wird der Mae-geri laut Buch Jodan getreten?', jodan.map((x) => x.k.name), mg.filter((x) => !x.h.includes('Jodan')).map((x) => x.k.name),
      `Überall sonst Chudan: ${mg.filter((x) => !x.h.includes('Jodan')).map((x) => x.k.name).join(', ')}.`, jodan.map((x) => src(x.k, x.ns[0])).join('; '));
    const blick = SK.kataOrder.map(KAT).filter((k) => k.seq.some((r) => /^Kao /.test(r[2])));
    if (blick.length === 1) {
      const k = blick[0];
      const n = k.seq.find((r) => /^Kao /.test(r[2]))[0];
      L.mc('In welcher Kata hat auch ein reiner Blickwechsel eine eigene Zahl?', [k.name].concat(['Heian Shodan', 'Bassai Dai', 'Jion'].filter((x) => x !== k.name)), `${k.name}: ${k.seq.filter((r) => /^Kao /.test(r[2]) && !/kamae/.test(r[2])).map((r) => r[0]).join(', ')}.`, src(k, n));
    }
    L.mc('Heian Yondan 6: Yoko-geri-keage und Uraken kommen gleichzeitig. Wie zählt das Buch sie?', ['Als eine Bewegung (6)', 'Als zwei Bewegungen (6 und 7)', 'Der Tritt zählt, der Uraken nicht', 'Gar nicht – sie gehören zur Kamae'], 'Was gleichzeitig passiert, ist eine Zahl.', src(yo, 6));
    L.mc('Heian Yondan 16 und 17 (Ren-zuki): Wie zählt das Buch die beiden Zuki?', ['Jeder Zuki hat eine eigene Zahl', 'Beide zusammen sind eine Zahl', 'Nur der erste Zuki zählt', 'Sie gehören zum Mae-geri davor'], 'Jede Technik mit Kime ist eine Zahl.', src(yo, 16));
    L.mc('Heian Nidan 17 und 18: Mae-geri, dann Zuki bei der Landung. Wie viele Zahlen sind das?', ['Zwei – Tritt 17, Zuki 18', 'Eine – beides ist die 17', 'Drei – mit dem Absetzen des Fußes', 'Eine – beides ist die 18'], 'Tritt und Landung sind zwei Zahlen.', src(KAT('heian-nidan'), 17));
    const ba = KAT('bassai-dai');
    L.mc('Bassai Dai: Der Sukui-uke kommt in 6 (vor dem Soto-uke) und in 38 vor. Wo hat er eine eigene Zahl?', ['Nur in 38 – in 6 holt er nur zum Soto-uke aus', 'In beiden', 'Nur in 6', 'In keinem – er gehört immer zur nächsten Bewegung'], 'Dieselbe Technik zählt nur, wenn sie für sich steht: in 6 ist sie „zuvor“ des Soto-uke, in 38 und 39 die Abwehr selbst.', `${src(ba, 6)}; ${src(ba, 38)}`);
    L.mc('Was heißt es, wenn das Buch einen Schritt als „Teil 1“ oder „zuvor“ einer Bewegung nennt?', ['Er hat keine eigene Zahl, sondern gehört zu dieser Bewegung', 'Er hat die Zahl davor', 'Er wird im Wettkampf weggelassen', 'Er wird langsam ausgeführt'], 'Beispiel: Heian Yondan 11 – der Shuto-barai davor hat keine eigene Zahl.', src(yo, 11));
  }

  /* ---------- Einheit ---------- */
  SK.zaehlungUnit = function () {
    const unit = {
      id: 'kata-zaehlung',
      title: 'Zählung & Bausteine',
      kind: 'kata',
      desc: 'Wie das Buch zählt – gleiche Folgen in mehreren Kata und wo sie anders gezählt werden',
      lessons: [
        { id: 'kz-regeln', title: 'So zählt das Buch', learn: regeln },
        { id: 'kz-bausteine', title: 'Kata-Bausteine', learn: uebersicht },
      ].concat(SK.bausteine.map((b) => ({ id: `kz-${b.id}`, title: b.titel, learn: bausteinLernen(b) }))),
    };
    regelFragen();
    SK.bausteine.forEach(fragen);
    SK.lazyLearn(unit);
    return unit;
  };

  /* ---------- Hinweise im Kata-Trainer ---------- */
  const TEIL = /(?:^|; )(?:Teil 1: |zuvor )([^;]+)/;
  // n → Hinweise der Bewegung: teil (Schritt davor ohne eigene Zahl), anders (zählt in einer verwandten Kata anders)
  const hinweisCache = new Map();
  function hinweise(k) {
    if (hinweisCache.has(k.id)) return hinweisCache.get(k.id);
    const out = new Map();
    const an = (n) => (out.get(n) || out.set(n, { anders: [] }).get(n));
    k.seq.forEach((r) => {
      const m = TEIL.exec(r[4] || '');
      if (m) an(r[0]).teil = m[1].trim();
    });
    SK.bausteine.forEach((b) => {
      const rows = zeilen(b);
      rows.forEach((r) => {
        if (r.k !== k) return;
        [0].concat(r.auch).forEach((d) => {
          const cells = r.cells.map((c) => verschiebe(c, d));
          rows.anders.forEach((i) => {
            const c = cells[i];
            if (!c) return;
            const n = c.ohne ? naechste(cells, i) : c.n[0];
            if (n == null) return;
            const s = b.spalten[i];
            let text;
            if (c.ohne) text = `${s.name} hat hier keine eigene Zahl – ${c.mit ? 'steckt in der' : 'gehört zur'} ${n}.`;
            else if (s.hoehe) text = `${s.name} hier ${hoeheVon(k, n)}.`;
            else if (c.n.length > 1) text = `${s.name}: hier ${c.n.length} Bewegungen (${c.n.join(', ')}).`;
            else text = `${s.name} hat hier eine eigene Zahl (${n}).`;
            if (!an(n).anders.some((x) => x.b === b && x.text === text)) an(n).anders.push({ b, r, d, text });
          });
        });
      });
    });
    hinweisCache.set(k.id, out);
    return out;
  }

  // Inhalt des Hinweiskastens unter dem Raster für Bewegung n (leer: nichts zu sagen)
  function hinweisHtml(k, n) {
    const h = hinweise(k).get(n);
    if (!h) return '';
    const teile = [];
    if (h.teil) teile.push(`<p><b>Vor ${n}:</b> ${esc(h.teil)} – ohne eigene Zahl, gehört zur ${n}.</p>`);
    h.anders.forEach((x) => {
      const rows = zeilen(x.b).filter((r, i, a) => a.findIndex((y) => y.k === r.k) === i || r === x.r);
      const ketten = rows.map((r) => {
        const cells = r === x.r ? r.cells.map((c) => verschiebe(c, x.d)) : r.cells;
        return `<div class="ans-zk-row"><span>${esc(r.k.name)}</span>${kette(r.k, cells, r === x.r ? { cur: n } : null)}</div>`;
      }).join('');
      teile.push(`<p><b>${n} · ${esc(x.text)}</b></p>${ketten}<a href="#/wissen/kz-${x.b.id}">Baustein „${esc(x.b.kurz)}“ ansehen ›</a>`);
    });
    return teile.join('');
  }

  SK.zaehlung = { hinweise, hinweisHtml, zeilen, zelle, naechste, technik, maeGeriListe };
})();
