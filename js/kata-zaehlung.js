/* Zählung – alles im Kata-Trainer: oben in der Kata-Liste die Regeln, die in allen Kata gelten („So zählt das Buch“,
   aufklappbar, Adresse #/ansage/regeln); wo eine Kata davon abweicht (SK.abweichungen, dazu Mae-geri Jodan aus dem
   Ablauf): rotes Schild in der Liste, Karte „Abweichungen“ in der Kata (Regel als Fenster), roter Punkt im Raster.
   Unter „Wissen“ steht nichts zur Zählung. Die Kata-Bausteine (data/kata-bausteine.js) liefern nur noch Quizfragen;
   ihre Lektionen stehen im Quiz, der Link „Wissen“ führt zu den Regeln im Kata-Trainer. */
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

  // Zeilen eines Bausteins (ohne Wiederholungen)
  const zeilenCache = new Map();
  function zeilen(b) {
    if (!zeilenCache.has(b)) zeilenCache.set(b, b.zeilen.map((r) => ({ src: r, k: KAT(r.kata), cells: r.z.map(zelle), auch: r.auch || [] })));
    return zeilenCache.get(b);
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
  const kette = (k, cells, o) => cells.filter(Boolean).map((c) => (c.ohne ? ohneChip(true) : c.n.map((n) => chip(k, n, Object.assign({ klein: true }, o && { cur: o.cur === n }))).join(''))).join('');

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

  /* ---------- Regeln „So zählt das Buch“ ---------- */
  const REGELN = '#/ansage/regeln';
  function beispiel(bsp) {
    const [id, cells, text] = bsp;
    const k = KAT(id);
    const cs = cells.map(zelle);
    return `<span class="zk-bsp">${kette(k, cs)}<span>${esc(text)}, ${esc(k.name)}</span></span>`;
  }

  const regelBlock = (r, i) => `<div class="zk-regel" id="regel-${r.id}"><span class="zk-nr">${i + 1}</span><div><p><b>${esc(r.titel)}</b>${r.text ? ` ${esc(r.text)}` : ''}</p>${r.bsp ? beispiel(r.bsp) : ''}${r.falle ? `<p class="zk-falle"><b>Achtung:</b> ${esc(r.falle.text)}</p>${beispiel(r.falle.bsp)}` : ''}</div></div>`;
  // alle Regeln (Karte oben in der Kata-Liste)
  function regelnHtml() {
    return `<p class="small">Jede Zahl im Buch ist eine Stellung mit eigenem Bild – meist eine Technik mit Kime. Hier stehen die Regeln, von denen einzelne Kata abweichen – wo, zeigt das rote Schild.</p>
      ${SK.zaehlRegeln.map(regelBlock).join('')}
      <div class="zk-merk"><b>Zahl ist nicht Rhythmus</b>Mehrere Zahlen können in einem Zug laufen (grüner Rand <span class="zk klein link"></span>). Erst die Zahlen merken, dann den Rhythmus.</div>`;
  }
  // eine Regel (Fenster in der Kata)
  function regelHtml(id) {
    const i = SK.zaehlRegeln.findIndex((r) => r.id === id);
    return i < 0 ? '' : `<p class="muted small">So zählt das Buch · Regel ${i + 1} von ${SK.zaehlRegeln.length}</p><div class="zk-regel-eine">${regelBlock(SK.zaehlRegeln[i], i)}</div>`;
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

  /* ---------- Einheit (nur im Quiz) ---------- */
  // Keine Lektion hat einen Lerntext unter „Wissen“: `lernen` führt zu den Regeln im Kata-Trainer.
  SK.zaehlungUnit = function () {
    const unit = {
      id: 'kata-zaehlung',
      title: 'Zählung',
      kind: 'kata',
      desc: 'Die Regeln, nach denen das Buch zählt, und gleiche Folgen in mehreren Kata',
      lessons: [{ id: 'kz-regeln', title: 'So zählt das Buch', lernen: REGELN }]
        .concat(SK.bausteine.map((b) => ({ id: `kz-${b.id}`, title: b.titel, lernen: REGELN }))),
    };
    regelFragen();
    SK.bausteine.forEach(fragen);
    return unit;
  };

  /* ---------- Kata-Trainer ---------- */
  const regelVon = (id) => SK.zaehlRegeln.find((r) => r.id === id);
  // Abweichungen einer Kata: { art: 'zaehlung' | 'mae-geri', n, vor, regel: [Regeln], text, vgl }
  const abwCache = new Map();
  function abweichungen(k) {
    if (abwCache.has(k.id)) return abwCache.get(k.id);
    const out = SK.abweichungen.filter((a) => a.kata === k.id)
      .map((a) => ({ art: 'zaehlung', n: a.n, vor: !!a.vor, regel: [].concat(a.regel).map(regelVon), text: a.text, vgl: a.vgl }));
    const jodan = k.seq.filter((r) => /Mae-geri/.test(r[2]) && hoeheVon(k, r[0]) === 'Jodan').map((r) => r[0]);
    if (jodan.length) out.push({ art: 'mae-geri', n: jodan, regel: [regelVon('mae-geri')], text: 'Mae-geri Jodan', vgl: `Sonst ist der Mae-geri Chudan – Jodan nur in ${jodanKata().join(' und ')}.` });
    abwCache.set(k.id, out);
    return out;
  }

  // Schilder in der Kata-Liste: Zahl der Abweichungen in der Zählung, „Mae-geri Jodan“
  function schilder(k) {
    const a = abweichungen(k);
    const z = a.filter((x) => x.art === 'zaehlung').length;
    return [z ? `${z} ${z === 1 ? 'Abweichung' : 'Abweichungen'}` : null, a.some((x) => x.art === 'mae-geri') ? 'Mae-geri Jodan' : null].filter(Boolean);
  }

  // Karte „Abweichungen“ unter den Knöpfen; die Zahlen sind Knöpfe (data-n), sie springen zur Bewegung
  function karteHtml(k) {
    const a = abweichungen(k);
    const link = (r) => `<a href="${REGELN}" data-regel="${r.id}">${esc(r.titel.replace(/\.$/, ''))} ›</a>`;
    const zeile = (x) => {
      const zahlen = x.n.map((n) => `${x.vor ? '<span class="zk ohne" aria-hidden="true">–</span>' : ''}<button type="button" class="zk" data-n="${n}" aria-label="Zu Bewegung ${n}">${n}</button>`).join('');
      return `<div class="abw-zeile"><span class="abw-n">${zahlen}</span><span class="abw-t">${esc(x.text)}${x.vgl ? `<small>${esc(x.vgl)}</small>` : ''}<small>Regel: ${x.regel.map(link).join(' · ')}</small></span></div>`;
    };
    const teil = (art, titel) => {
      const list = a.filter((x) => x.art === art);
      return list.length ? `<h3>${titel}</h3>${list.map(zeile).join('')}` : '';
    };
    const body = a.length ? teil('zaehlung', 'Zählung') + teil('mae-geri', 'Mae-geri')
      : `<p class="abw-keine">Diese Kata folgt überall den Regeln. <a href="${REGELN}">So zählt das Buch ›</a></p>`;
    return `<h2>Abweichungen</h2>${body}`;
  }

  // Raster: Teile ohne eigene Zahl (Kreis vor der Bewegung, aus „Teil 1“/„zuvor“ im Ablauf) und Abweichungen (roter Punkt)
  const TEIL = /(?:^|; )(?:Teil 1: |zuvor )([^;]+)/;
  function hinweise(k) {
    const out = new Map();
    const an = (n) => (out.get(n) || out.set(n, {}).get(n));
    k.seq.forEach((r) => {
      const m = TEIL.exec(r[4] || '');
      if (m) an(r[0]).teil = m[1].trim();
    });
    abweichungen(k).forEach((x) => x.n.forEach((n) => (an(n).abw = true)));
    return out;
  }

  SK.zaehlung = { REGELN, regelnHtml, regelHtml, hinweise, abweichungen, schilder, karteHtml, zeilen, zelle, naechste, technik, maeGeriListe };
})();
