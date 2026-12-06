/* Router und Ansichten: Wissen, Lexikon, Kompakt-Übersicht, Quiz-Lernpfad, Zufallsmix, Begriffe (Quiz-Reiter), Karteikarten (eigener Bereich), Wiederholung, Prüfungen, Kata-Ansage, Fortschritt, Datenschutz. */
(function () {
  'use strict';
  const { util, store } = SK;
  const { el } = util;
  const app = document.getElementById('app');
  const PASS_LESSON = 0.8;
  const ROUND = 10;
  // Kleines Figur-Zeichen (Oi-zuki im Zenkutsu-dachi) für das Etikett „Figur“ in der Kata-Übersicht
  const FIG_ICO = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9.5" cy="4" r="2.1" fill="currentColor" stroke="none"/><path d="M9.5 7.5 10.5 13M10 8.5h9M10 8.5l-3.5 2.5 1.5 2M10.5 13l4.5 2.5 2 5M10.5 13l-6 7.5"/></svg>';

  // ---------- Aufbau ----------
  const kataUnits = SK.buildKataContent();
  const drillUnit = SK.buildGlossaryContent();
  const units = SK.generalUnits.concat(kataUnits, [drillUnit]);
  const lessonIndex = {};
  units.forEach((u) => u.lessons.forEach((l, i) => (lessonIndex[l.id] = { unit: u, lesson: l, idx: i })));
  const allLessons = units.flatMap((u) => u.lessons);
  // Zusammengelegte Einheiten (`into`: Lektionen stehen unter „Wissen“ und im Quiz vorn in der Ziel-Einheit) – beide
  // Bereiche haben dieselbe Einteilung und dieselben Namen. Nur die Anzeige ändert sich, Lektionen und Fragen-IDs bleiben.
  const zusammen = (list) => {
    const out = list.filter((u) => !u.into).map((u) => Object.assign({}, u, { lessons: u.lessons.slice() }));
    list.filter((u) => u.into).forEach((u) => {
      const t = out.find((x) => x.id === u.into);
      t.lessons = u.lessons.concat(t.lessons);
    });
    return out;
  };
  // Unter „Wissen“ nur Lerninhalte; die Begriffe sind ein Quiz (Reiter „Begriffe“), nachzulesen im Lexikon.
  // Lektionen mit `lernen` haben keinen eigenen Lerntext (nur Fragen im Quiz), ihr Inhalt steht in der genannten Lektion
  // bzw. unter der Adresse (`#/…`).
  const learnUnits = zusammen(SK.generalUnits)
    .concat(kataUnits.map((u) => Object.assign({}, u)))
    .map((u) => Object.assign(u, { lessons: u.lessons.filter((l) => !l.lernen) }))
    .filter((u) => u.lessons.length);
  // Ziel des Lerninhalts einer Lektion: eigene Lektion, die in `lernen` genannte – oder eine Adresse (`#/…`, z. B. die
  // Zählregeln im Kata-Trainer)
  const lernHref = (l) => (l.lernen && l.lernen[0] === '#' ? l.lernen : `#/wissen/${l.lernen || l.id}`);
  const learnUnitOf = {};
  learnUnits.forEach((u) => u.lessons.forEach((l) => (learnUnitOf[l.id] = u)));
  const qByLesson = {};
  SK.questions.forEach((q) => (qByLesson[q.lesson] = qByLesson[q.lesson] || []).push(q));
  const qById = Object.fromEntries(SK.questions.map((q) => [q.id, q]));
  const unitOf = (q) => lessonIndex[q.lesson] && lessonIndex[q.lesson].unit;

  store.load();

  // ---------- Hilfen ----------
  const lessonState = (id) => store.data.lessons[id] || null;
  const passed = (id) => !!(lessonState(id) && lessonState(id).passed);
  // Im Quiz zählen nur Lektionen mit Fragen. Lerntexte, deren Fragen im Quiz woanders stehen, nennen das Ziel in
  // `quiz` (z. B. Körperwaffen → Begriffe); Lektionen und Einheiten können im Quiz anders heißen (`quizTitle`).
  const quizLessons = (u) => u.lessons.filter((l) => (qByLesson[l.id] || []).length);
  const qTitle = (x) => x.quizTitle || x.title;
  const qDesc = (u) => u.quizDesc || u.desc;
  const theorieUnits = zusammen(SK.generalUnits);
  const allQuizUnits = theorieUnits.concat(kataUnits, [drillUnit]);
  const quizUnitOf = (lessonId) => allQuizUnits.find((u) => u.lessons.some((l) => l.id === lessonId));
  function unitProgress(u) {
    const ls = quizLessons(u);
    return { done: ls.filter((l) => passed(l.id)).length, total: ls.length };
  }
  // Höchstens eine Frage je Gruppe (z. B. derselbe Begriff); weitere nur, wenn sonst zu wenige da sind.
  function distinct(list, n) {
    const seen = new Set();
    const first = [];
    const rest = [];
    list.forEach((q) => {
      const g = q.grp || q.id;
      (seen.has(g) ? rest : first).push(q);
      seen.add(g);
    });
    return first.concat(rest).slice(0, n);
  }
  // Runde (Karteikarten, Quiz-Lektionen): zuerst die fälligen, die unsichersten (niedrigstes Fach) vorn – aber höchstens zwei
  // Drittel der Runde, damit immer neue dazukommen (bei 15: 10 fällige, mindestens 5 neue). Sind weniger fällig oder neu,
  // füllen die anderen auf, zuletzt geübte, noch nicht fällige (niedrigstes Fach zuerst). Innerhalb eines Fachs zufällig.
  function pickRound(list, n) {
    const t = util.today();
    const faellig = [];
    const neu = [];
    const spaeter = [];
    util.shuffle(list).forEach((q) => {
      const s = store.data.srs[q.id];
      (!s ? neu : s.due <= t ? faellig : spaeter).push(q);
    });
    const fach = (q) => store.data.srs[q.id].b;
    faellig.sort((a, b) => fach(a) - fach(b));
    spaeter.sort((a, b) => fach(a) - fach(b));
    const max = Math.round((n * 2) / 3);
    return util.shuffle(distinct(faellig.slice(0, max).concat(neu, faellig.slice(max), spaeter), n));
  }
  function setTitle(t) {
    document.title = t ? `${t} – Shotokan SensAI` : 'Shotokan SensAI';
  }
  function setNav(name) {
    document.querySelectorAll('.bottombar a, .topbar [data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === name));
  }
  function finishView() {
    app.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    app.scrollTop = 0;
  }
  // Gleiche Adresse löst kein hashchange aus – dann direkt neu rendern.
  function go(hash) {
    if (location.hash === hash) route();
    else location.hash = hash;
  }

  // ---------- Start ----------
  // Tuschefilter für den Leitspruch und rote Spritzer oben rechts.
  const HERO_DEKO = `<svg class="hero-filter" width="0" height="0">
      <filter id="hero-tusche"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="7" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="5" result="d"/><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.9 1.35" result="m"/><feComposite in="d" in2="m" operator="in"/></filter>
      <filter id="hero-pinsel"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="2"/><feDisplacementMap in="SourceGraphic" scale="2.5"/></filter>
    </svg>
    <svg class="hero-spritzer" viewBox="0 0 120 80"><circle cx="86" cy="30" r="20"/><circle cx="64" cy="20" r="4"/><circle cx="58" cy="44" r="2.5"/><circle cx="108" cy="54" r="3.2"/><circle cx="100" cy="10" r="2"/></svg>`;

  function viewStart() {
    setNav('');
    setTitle('');
    app.innerHTML = '';
    // Kurzer Text fürs Handy (alles ohne Scrollen), ausführlicher ab 1100 px
    const tile = (href, title, kurz, lang) =>
      el('a', { class: 'tile', href }, el('h3', { text: title }), el('p', null, el('span', { class: 'kurz', text: kurz }), el('span', { class: 'lang', text: lang })));
    app.append(
      el(
        'section',
        { class: 'hero' },
        el('div', { class: 'hero-deko', 'aria-hidden': 'true', html: HERO_DEKO }),
        el('h1', null, el('span', { class: 'hero-kanji', lang: 'ja', text: '一期一会' }), el('span', { class: 'hero-romaji', text: 'Ichi-go ichi-e' })),
      ),
      el(
        'div',
        { class: 'tiles' },
        tile('#/lexikon', 'Lexikon', 'Stände, Techniken & Begriffe nachschlagen', 'Alle Stände, Techniken & Begriffe mit Grafik und 3D-Figur – zum Nachschlagen und Suchen'),
        tile('#/wissen', 'Wissen', 'Alle Inhalte zum Durcharbeiten', 'Alle Themen zum Durcharbeiten – von den Grundlagen bis zu den Kata'),
        tile('#/quiz', 'Quiz', 'Begriffe, Kata und Theorie abfragen', 'Begriffe, Kata und Theorie abfragen – mit Zufallsmix und Wiederholung'),
        tile('#/karten', 'Karteikarten', 'Begriffe mit Bild und Namen lernen', 'Begriffe auf Karteikarten lernen – Bild → Name oder Name → Bild, fällige Karten zuerst'),
        tile('#/ansage', 'Kata-Trainer', 'Alle Kata – Embusen und Schrittfolgen', 'Alle Kata mit Embusen und Schrittfolge – Bewegung für Bewegung auf der Bodenkarte'),
        tile('#/exam', 'Prüfungen', 'DJKB-Prüfungsprogramm: Kihon, Kata, Kumite', 'DJKB-Prüfungsprogramm je Gürtel: Kihon, Kata und Kumite')
      ),
      versionLine()
    );
    finishView();
    hint3d();
  }

  // Ohne WebGL 2 keine 3D-Figuren: die Bilder bleiben leer, die Startseite sagt warum.
  // Erst nach dem Zeichnen prüfen, damit der Start schnell bleibt (nicht in index.html, weil abhängig vom Gerät).
  function hint3d() {
    setTimeout(() => {
      const tiles = app.querySelector(':scope > .tiles');
      if (!tiles || !SK.fig3d || SK.fig3d.ok() || app.querySelector(':scope > .hint-3d')) return;
      tiles.after(el('p', { class: 'hint-3d', role: 'note', text: 'Dein Browser kann keine 3D-Grafik (WebGL 2) anzeigen – die Bilder der Techniken bleiben leer. Ein aktueller Browser oder eingeschaltete Hardwarebeschleunigung hilft.' }));
    }, 0);
  }

  function versionLine() {
    return el(
      'p',
      { class: 'version' },
      `Version ${SK.VERSION} · Stand ${SK.VERSION_DATE}, ${SK.VERSION_TIME} Uhr · `,
      el('a', { href: '#/datenschutz', text: 'Datenschutz' })
    );
  }

  // Versionszeile unten auf jedem Bildschirm: Wird #app neu gefüllt, kommt sie (wieder) ans Ende – auch bei Ansichten,
  // die sich selbst neu zeichnen (Quiz, Kata-Trainer).
  new MutationObserver(() => {
    const v = app.querySelector(':scope > .version');
    if (!v) app.append(versionLine());
    else if (app.lastElementChild !== v) app.append(v);
  }).observe(app, { childList: true });

  // ---------- Wissen (früher „Lernen“) ----------
  // Dieselben Einheiten wie im Quiz, je Einheit eine Seite; die Abschnitte heißen wie die Lektionen im Quiz. Die Kata
  // selbst stehen im Kata-Trainer (Liste der Bewegungen mit den Hinweisen des Buches), die Begriffe im Lexikon.
  const unitRead = (u) => u.lessons.every((l) => store.data.read[l.id]);
  function viewWissenList() {
    setNav('wissen');
    setTitle('Wissen');
    app.innerHTML = '';
    app.append(
      el('h1', { text: 'Wissen' }),
      ...learnUnits.map((u) =>
        el(
          'a',
          { class: `area area-${u.kind === 'kata' ? 'kata' : 'theorie'}`, href: `#/wissen/${u.id}` },
          el('h3', { text: u.title }),
          el('p', { text: u.desc }),
          // gelesen: grüner Punkt mit ✓ wie bei bestandenen Lektionen im Quiz
          el(
            'p',
            { class: 'area-meta' },
            unitRead(u) ? el('span', { class: 'wf-gelesen', title: 'gelesen', 'aria-label': 'gelesen', text: '✓' }) : '',
            u.lessons.length === 1 ? '1 Abschnitt' : `${u.lessons.length} Abschnitte`
          ),
          el('span', { class: 'area-go', 'aria-hidden': 'true', text: '›' })
        )
      )
    );
    finishView();
  }

  // id: Einheit (ganze Seite) oder Lektion (Seite ihrer Einheit, zum Abschnitt gescrollt – Link „Wissen“ im Quiz)
  function viewWissen(id) {
    let unit = learnUnits.find((u) => u.id === id);
    let ziel = null;
    if (!unit) {
      const entry = lessonIndex[id];
      if (!entry) return viewNotFound();
      // Lektion ohne eigenen Lerntext (nur im Quiz): ihr Inhalt steht in einer anderen Lektion bzw. unter der Adresse
      if (entry.lesson.lernen) return location.replace(lernHref(entry.lesson));
      unit = learnUnitOf[id];
      if (!unit) return viewNotFound();
      ziel = id;
    }
    setNav('wissen');
    setTitle(unit.title);
    unit.lessons.forEach((l) => (store.data.read[l.id] = 1));
    store.save();
    const pos = learnUnits.indexOf(unit);
    const prev = learnUnits[pos - 1];
    const next = learnUnits[pos + 1];
    const abschnitt = (l) => {
      const sec = el('section', { class: 'learn wf-abschnitt', id: `w-${l.id}` }, el('h2', { text: l.title }));
      sec.insertAdjacentHTML('beforeend', l.learn);
      return sec;
    };
    // Inhalt der Seite (Auswahl-Leiste, bleibt beim Scrollen oben): springt zum Abschnitt, ohne die Adresse zu ändern;
    // der Abschnitt, der gerade oben steht, ist dunkel hervorgehoben.
    const chips = unit.lessons.map((l) =>
      el('button', { type: 'button', 'data-id': l.id, text: l.title, onclick: () => app.querySelector(`#w-${l.id}`).scrollIntoView({ behavior: 'smooth' }) })
    );
    const inhalt = unit.lessons.length > 1 ? el('nav', { class: 'wf-inhalt', 'aria-label': 'Abschnitte' }, chips) : null;
    const markiere = (id) => {
      for (const c of chips) {
        const an = c.dataset.id === id;
        if (an) c.setAttribute('aria-current', 'true');
        else c.removeAttribute('aria-current');
        // gewählten Knopf in der Leiste sichtbar halten (nur waagerecht – die Seite selbst bleibt stehen)
        if (an && inhalt && (c.offsetLeft < inhalt.scrollLeft || c.offsetLeft + c.offsetWidth > inhalt.scrollLeft + inhalt.clientWidth))
          inhalt.scrollTo({ left: c.offsetLeft - 8, behavior: 'smooth' });
      }
    };
    const abschnitte = unit.lessons.map(abschnitt);
    app.innerHTML = '';
    app.append(
      el('nav', { class: 'crumbs' }, el('a', { href: '#/wissen', text: 'Wissen' }), ' › ', el('span', { text: unit.title })),
      el('h1', { text: unit.title }),
      inhalt || '',
      ...abschnitte,
      el(
        'nav',
        { class: 'pager' },
        prev ? el('a', { class: 'btn', href: `#/wissen/${prev.id}`, text: `‹ ${prev.title}` }) : el('span'),
        next ? el('a', { class: 'btn primary', href: `#/wissen/${next.id}`, text: `${next.title} ›` }) : el('span')
      )
    );
    finishView();
    if (inhalt) {
      // Sichtbar im Band unter der Leiste: der erste solche Abschnitt gilt als aktuell
      const sichtbar = new Set();
      const obs = new IntersectionObserver(
        (eintraege) => {
          if (!inhalt.isConnected) return obs.disconnect();
          for (const e of eintraege) (e.isIntersecting ? sichtbar.add(e.target) : sichtbar.delete(e.target));
          const oben = abschnitte.find((a) => sichtbar.has(a));
          if (oben) markiere(oben.id.slice(2));
        },
        { rootMargin: '-130px 0px -55% 0px' }
      );
      abschnitte.forEach((a) => obs.observe(a));
      markiere(ziel || unit.lessons[0].id);
    }
    if (ziel) app.querySelector(`#w-${ziel}`).scrollIntoView();
  }

  // arg: Begriff, mit dem das Lexikon öffnet (z. B. aus der Kata-Ansage). Bekannter Begriff: seine Kategorie
  // aufklappen und hinscrollen, sonst danach suchen.
  // Kategorien zum Aufklappen, immer nur eine offen; zugeklappte bauen keinen Inhalt (weniger Grafiken beim Scrollen).
  // Bei der Suche eine flache Trefferliste über alle Kategorien.
  function viewLexikon(arg) {
    setNav('lexikon');
    setTitle('Lexikon');
    app.innerHTML = '';
    const search = el('input', { type: 'search', class: 'search', enterkeyhint: 'search', placeholder: 'Suchen, z. B. „Kokutsu“ oder „Ferse“', 'aria-label': 'Lexikon durchsuchen' });
    // Bindestriche, Leerzeichen, Groß-/Kleinschreibung und Umlaute ignorieren: „mae geri“ findet „Mae-geri“.
    const norm = (s) => s.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    const index = SK.glossary.map((e) => {
      const words = norm(`${e.t} ${SK.glossaryAlt(e)} ${e.erst ? e.erst.buch : ''} ${e.de} ${e.zusatz || ''}`);
      return { e, words };
    });
    // Eingabe ohne Leerzeichen („maegeri“) auch über Wortgrenzen finden – aber nur, wenn der Treffer an einem
    // Wortanfang beginnt oder an einem Wortende aufhört: „kosa“ soll nicht in „yo(ko sa)shi“ landen.
    const spans = (words, q) => {
      const re = new RegExp(q.split('').join(' ?'), 'y');
      for (let i = 0; i < words.length; i++) {
        re.lastIndex = i;
        const m = re.exec(words);
        if (m && (i === 0 || words[i - 1] === ' ' || re.lastIndex === words.length || words[re.lastIndex] === ' ')) return true;
      }
      return false;
    };
    // Mehrspaltiges Raster: Beschreibung auf zwei Zeilen kürzen (lex-reihe) und Karten mit gekürzter Beschreibung
    // markieren (lex-lang) – dann zeigt „i“ im Bild den ganzen Text. Einspaltig (Handy) bleibt alles sichtbar.
    function lexMessen(root) {
      root.querySelectorAll('.lex-grid').forEach((g) => {
        g.classList.toggle('lex-reihe', getComputedStyle(g).gridTemplateColumns.split(' ').length > 1);
        g.querySelectorAll('.lex-mit-bild > p.lex-de').forEach((p) => p.parentElement.classList.toggle('lex-lang', p.scrollHeight > p.clientHeight + 1));
      });
    }
    let messenT = 0;
    const nachMessen = () => {
      if (!app.contains(catList)) return window.removeEventListener('resize', nachMessen);
      clearTimeout(messenT);
      messenT = setTimeout(() => lexMessen(app), 150);
    };
    window.addEventListener('resize', nachMessen);
    const cats = SK.glossaryCats.map((c) => {
      const items = SK.glossary.filter((e) => e.cat === c.id);
      const body = el('div', { class: 'lex-cat-body' });
      // „Stände (Dachi)“ → deutscher Name groß, japanischer klein darunter
      const [, de, jp] = c.title.match(/^(.*?)\s*(?:\((.*)\))?$/);
      const det = el(
        'details',
        { class: 'lex-cat', name: 'lexikon', 'data-cat': c.id },
        el(
          'summary',
          {},
          el('span', { class: 'lex-cat-t' }, el('span', { class: 'lex-cat-de', text: de }), jp ? el('span', { class: 'lex-cat-jp', lang: 'ja-Latn', text: jp }) : ''),
          el('span', { class: 'lex-cat-n', text: String(items.length) })
        ),
        body
      );
      det.addEventListener('toggle', () => {
        if (!det.open) {
          body.innerHTML = '';
          return;
        }
        // Ältere Browser kennen details[name] nicht: die anderen selbst zuklappen
        cats.forEach((o) => o.det !== det && o.det.open && (o.det.open = false));
        if (!body.firstChild) body.innerHTML = SK.glossaryHtml(items);
        lexMessen(body);
        // Schließt sich eine Kategorie weiter oben, rutscht der Inhalt – die geöffnete an den Anfang holen
        requestAnimationFrame(() => {
          if (det.getBoundingClientRect().top < 0 || det.dataset.jump) det.scrollIntoView({ block: 'start' });
        });
      });
      return { c, det, items };
    });
    const catList = el('div', { class: 'lex-cats' }, cats.map((x) => x.det));
    const results = el('div', { hidden: true });
    const count = el('p', { class: 'muted small', hidden: true });
    let lastQuery = null;
    function filter() {
      const tokens = norm(search.value).split(' ').filter(Boolean);
      const q = tokens.join(' ');
      if (q === lastQuery) return;
      lastQuery = q;
      catList.hidden = !!tokens.length;
      results.hidden = count.hidden = !tokens.length;
      if (!tokens.length) {
        results.innerHTML = '';
        return;
      }
      const hits = index.filter((x) => spans(x.words, tokens.join('')) || tokens.every((t) => x.words.includes(t))).map((x) => x.e);
      count.textContent = hits.length === 1 ? '1 Eintrag' : `${hits.length} Einträge`;
      results.innerHTML = hits.length ? SK.glossaryHtml(hits) : '';
      lexMessen(results);
    }
    search.addEventListener('input', filter);
    // Handy-Tastaturen melden die Lupe zuverlässig nur als Formular-Submit, nicht als keydown.
    const form = el('form', { role: 'search', action: '#' }, search);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      filter();
      search.blur();
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      if (!count.hidden) count.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    // Link aus einer Karte (z. B. eine Stelle aus „Kommt vor in …“): vorher die Karte in die Adresse schreiben,
    // damit „Zurück“ wieder bei ihr landet statt bei zugeklappten Kategorien.
    const remember = (ev) => {
      const a = ev.target.closest('.lex-card a[href^="#/"]');
      // Name der Karte aus data-t: der Titel enthält bei manchen Karten noch den Zweitnamen in Klammern
      const card = a && a.closest('.lex-card');
      if (card) history.replaceState(history.state, '', `#/lexikon/${encodeURIComponent(card.dataset.t.split(' / ')[0])}`);
    };
    catList.addEventListener('click', remember);
    results.addEventListener('click', remember);
    // „i“ neben dem Namen: Erklärung über das Bild legen bzw. wieder schließen (auch per Tipp auf die Erklärung);
    // ein Knopf des Bildes (Fußbild, Bewegung) schließt sie, weil sich das Bild dann ändert.
    const erklaerung = (ev) => {
      const card = ev.target.closest('.lex-mit-bild');
      if (!card || !ev.target.closest('.lex-mehr, .lex-img')) return;
      const img = card.querySelector(':scope > .lex-img');
      const btn = card.querySelector('.lex-kopf > .lex-mehr');
      const over = img.querySelector(':scope > .lex-over');
      const auf = ev.target.closest('.lex-mehr, .lex-over') ? over.hidden : false;
      if (!auf && over.hidden) return;
      if (auf) {
        const bild = img.querySelector('.f3d-stage, .gfx-view:not([hidden]), svg');
        over.style.height = `${(bild || img).offsetHeight}px`;
      }
      over.hidden = !auf;
      btn.setAttribute('aria-expanded', String(auf));
      btn.textContent = auf ? '✕' : 'i';
    };
    catList.addEventListener('click', erklaerung);
    results.addEventListener('click', erklaerung);
    app.append(
      el('h1', { text: 'Lexikon' }),
      el('p', { class: 'small' }, el('a', { href: '#/kompakt', text: 'Kompakt-Übersicht (Spickzettel je Gürtel, druckbar) ›' })),
      form,
      count,
      results,
      catList
    );
    finishView();
    if (!arg) return;
    const key = norm(arg);
    // Kategorie (#/lexikon/stand, aus dem Quiz-Reiter „Begriffe“): nur aufklappen. Vor den Begriffen prüfen –
    // die Kategorie „uke“ hat denselben Namen wie der Begriff „Uke“.
    const kat = cats.find((x) => x.c.id === arg);
    const target = !kat && cats.find((x) => x.items.some((e) => e.t.split(' / ').some((n) => norm(n) === key)));
    if (kat) {
      kat.det.dataset.jump = '1';
      kat.det.open = true;
      kat.det.addEventListener('toggle', () => delete kat.det.dataset.jump, { once: true });
      return;
    }
    if (!target) {
      search.value = arg;
      filter();
      return;
    }
    target.det.dataset.jump = '1';
    target.det.open = true;
    // toggle feuert asynchron: danach zur Karte scrollen und sie kurz hervorheben
    target.det.addEventListener('toggle', () => requestAnimationFrame(() => {
      delete target.det.dataset.jump;
      const card = [...target.det.querySelectorAll('.lex-card')].find((c) => c.dataset.t.split(' / ').some((n) => norm(n) === key));
      if (!card) return;
      card.scrollIntoView({ block: 'center' });
      card.classList.add('lex-hit');
    }), { once: true });
  }

  // ---------- Kompakt-Übersicht (Spickzettel) ----------
  // Ab welchem Grad ein Begriff im Prüfungsprogramm (Kihon, Kumite, Kata, Theorie) vorkommt
  let termGradeCache = null;
  function termGrades() {
    if (termGradeCache) return termGradeCache;
    const words = (t) => ` ${t.toLowerCase().replace(/empi/g, 'enpi').replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()} `;
    const abbr = (t) => t.replace(/\bZk\b/g, 'Zenkutsu-dachi').replace(/\bKk\b/g, 'Kokutsu-dachi').replace(/\bKb\b/g, 'Kiba-dachi');
    const map = {};
    SK.grades.forEach((g) => {
      const txt = words(abbr(JSON.stringify([g.kihon, g.kumite, g.kataProg, g.theory])));
      SK.glossary.forEach((e) => {
        if (map[e.t]) return;
        const names = e.t.split(/\s*\/\s*|\s*\(|\)/).map((n) => n.trim()).filter((n) => n.length > 2);
        if (names.some((n) => txt.includes(words(n)))) map[e.t] = g.id;
      });
    });
    termGradeCache = map;
    return map;
  }
  function viewKompakt(arg) {
    setNav('lexikon');
    setTitle('Kompakt-Übersicht');
    app.innerHTML = '';
    const tg = termGrades();
    const gradeName = (id) => (SK.grades.find((g) => g.id === id) || {}).name;
    const sel = el('select', { class: 'kompakt-sel', 'aria-label': 'Gürtel wählen' },
      el('option', { value: '', text: 'Alle Einträge' }),
      SK.grades.map((g) => el('option', { value: g.id, text: `bis ${g.name} (${g.belt})` })));
    if (arg && SK.gradeIndex(arg) >= 0) sel.value = arg;
    const body = el('div');
    function render() {
      const lim = sel.value ? SK.gradeIndex(sel.value) : Infinity;
      const ok = (e) => !sel.value || (tg[e.t] && SK.gradeIndex(tg[e.t]) <= lim);
      const parts = SK.glossaryCats.map((c) => {
        const items = SK.glossary.filter((e) => e.cat === c.id && ok(e));
        if (!items.length) return '';
        const cards = items.map((e) => {
          const g = tg[e.t];
          // 3D-Figur, wo es eine gibt (ohne WebGL leer); Stände als Fußbild
          const pic = !e.img ? '' : SK.fig3d && SK.fig3d.known(e.img.key) && !/^st:/.test(e.img.key) ? SK.fig3d.html(e.img.key, { tools: false }) : SK.gfx.plainSvg(e.img);
          return `<article class="k-card">${pic ? `<div class="k-img">${pic}</div>` : ''}<h4>${util.esc(e.t)}</h4><p>${util.esc(e.de)}</p>${g ? `<span class="badge">ab ${util.esc(gradeName(g))}</span>` : ''}</article>`;
        });
        return `<section class="k-sec"><h2>${util.esc(c.title)} <span class="muted small">(${items.length})</span></h2><div class="k-grid">${cards.join('')}</div></section>`;
      });
      const n = parts.filter(Boolean).length;
      body.innerHTML = n ? parts.join('') : '<p class="muted">Für diesen Gürtel gibt es noch keine Einträge.</p>';
      if (location.hash !== `#/kompakt${sel.value ? `/${sel.value}` : ''}`) history.replaceState(null, '', `#/kompakt${sel.value ? `/${sel.value}` : ''}`);
    }
    sel.addEventListener('change', render);
    app.append(
      el('nav', { class: 'crumbs no-print' }, el('a', { href: '#/lexikon', text: 'Lexikon' }), ' › ', el('span', { text: 'Kompakt-Übersicht' })),
      el('h1', { text: 'Kompakt-Übersicht' }),
      el('p', { class: 'muted small no-print', text: 'Alle Stände, Techniken und Begriffe auf einen Blick – eine Karte je Eintrag. Mit Gürtel-Auswahl siehst du nur, was im DJKB-Prüfungsprogramm bis zu diesem Gürtel vorkommt („ab …“ = erstes Auftreten).' }),
      el('div', { class: 'kompakt-tools no-print' }, sel, el('button', { type: 'button', class: 'btn', text: 'Drucken', onclick: () => window.print() })),
      body
    );
    render();
    finishView();
  }

  // ---------- Quiz ----------
  // Zwei Stufen: #/quiz zeigt „Alle Bereiche“ (Wiederholen, Zufallsmix über alles) und die drei Bereiche;
  // #/quiz/<bereich> zeigt Wiederholen und Gemischt nur für diesen Bereich und darunter seine Lektionen.
  // Begriffe = Lexikon (eine Zeile je Kategorie), Kata, Theorie = alles andere. Die Karteikarten haben einen eigenen Bereich (#/karten).
  const QUIZ_TABS = [
    { id: 'begriffe', title: 'Begriffe', desc: 'Stände, Techniken, Kommandos', scope: 'begriffe' },
    { id: 'kata', title: 'Kata', desc: 'Alle Kata aus dem JKA-Buch, Hangetsu aus Band 2', scope: 'kata' },
    { id: 'theorie', title: 'Theorie', desc: 'Dojo, Geschichte, Stände, Kihon, Kumite', scope: 'allgemein' },
  ];
  const quizTabOf = (u) => (u.kind === 'drill' ? 'begriffe' : u.kind === 'kata' ? 'kata' : 'theorie');
  const areaOf = (q) => unitOf(q) && quizTabOf(unitOf(q));
  const areaUnits = (id) => (id === 'begriffe' ? [drillUnit] : id === 'kata' ? kataUnits : theorieUnits);
  const areaLessons = (id) => areaUnits(id).flatMap(quizLessons);
  const pill = (n, cls) => el('b', { class: `pill${cls ? ` ${cls}` : ''}`, text: String(n) });

  function viewQuizList(areaId) {
    if (areaId) return viewQuizArea(QUIZ_TABS.find((t) => t.id === areaId));
    setNav('quiz');
    setTitle('Quiz');
    app.innerHTML = '';
    const due = SK.srs.due().map((id) => qById[id]);
    app.append(
      el('h1', { text: 'Quiz' }),
      el(
        'section',
        { class: 'card quiz-scope' },
        el('h2', { text: 'Alle Bereiche' }),
        el(
          'div',
          { class: 'actions' },
          el('a', { class: 'btn', href: '#/review' }, 'Wiederholen', due.length ? pill(`${due.length} fällig`, 'due') : pill('0')),
          el('a', { class: 'btn', href: '#/zufall' }, 'Zufallsmix')
        )
      ),
      el('p', { class: 'quiz-label', text: 'Bereich wählen' }),
      ...QUIZ_TABS.map((t) => {
        const ls = areaLessons(t.id);
        const done = ls.filter((l) => passed(l.id)).length;
        const n = due.filter((q) => areaOf(q) === t.id).length;
        const bar = el('span', { class: 'area-bar' }, el('i'));
        bar.firstChild.style.width = `${ls.length ? (done / ls.length) * 100 : 0}%`;
        return el(
          'a',
          { class: `area area-${t.id}`, href: `#/quiz/${t.id}` },
          el('h3', {}, t.title, n ? el('span', { class: 'area-due', text: `${n} fällig` }) : ''),
          el('p', { text: t.desc }),
          bar,
          el('p', { class: 'area-meta', text: `${done} von ${ls.length} ${t.id === 'begriffe' ? 'Kategorien' : 'Lektionen'} bestanden` }),
          el('span', { class: 'area-go', 'aria-hidden': 'true', text: '›' })
        );
      })
    );
    finishView();
  }

  function viewQuizArea(t) {
    if (!t) return viewNotFound();
    setNav('quiz');
    setTitle(`Quiz: ${t.title}`);
    app.innerHTML = '';
    const pool = SK.questions.filter((q) => areaOf(q) === t.id);
    const fresh = pool.filter((q) => !store.data.asked[q.id]);
    const due = SK.srs.due().map((id) => qById[id]).filter((q) => areaOf(q) === t.id);
    const back = `#/quiz/${t.id}`;
    const run = (qs, title, mode) =>
      SK.runQuiz(app, qs, { mode, title, onExit: () => go(back), onFinish: (results) => showResult({ results, again: back, back }) });
    const actions = el(
      'div',
      { class: 'actions' },
      el('button', { type: 'button', class: 'btn', disabled: !due.length, onclick: () => run(due.slice(0, 15), `Wiederholen · ${t.title}`, 'review') }, 'Wiederholen', due.length ? pill(`${due.length} fällig`, 'due') : pill('0')),
      fresh.length
        ? el('button', { type: 'button', class: 'btn', onclick: () => run(distinct(util.shuffle(fresh), 10), `Gemischt · ${t.title}`, 'review') }, 'Gemischt', pill(`${fresh.length} neu`))
        : el('a', { class: 'btn', href: `#/zufall/${t.scope}`, title: 'Alle Fragen gestellt – im Zufallsmix zurücksetzen' }, 'Gemischt', pill('alle gestellt'))
    );
    app.append(
      el('nav', { class: 'crumbs' }, el('a', { href: '#/quiz', text: 'Quiz' }), ' › ', el('span', { text: t.title })),
      el('h1', { text: t.title }),
      el('section', { class: 'card quiz-scope' }, el('h2', {}, t.title, el('span', { text: `${pool.length} Fragen` })), actions),
      el('p', {
        class: 'muted small',
        text: t.id === 'begriffe'
          ? 'Zeile antippen startet das Quiz der Kategorie. Karteikarten findest du unten unter „Karten“.'
          : `${t.id === 'kata' ? 'Ausschließlich aus „Karate-Do Kata Vol. 1“ (JKA), Hangetsu aus „Karate-Do Kata Vol. 2“. ' : ''}Alle Lektionen sind frei wählbar. Ab 80 % richtigen Antworten gilt eine Lektion als bestanden (✓).`,
      }),
      ...(t.id === 'begriffe' ? [begriffeListe()] : areaUnits(t.id).map((u) => unitCard(u)))
    );
    finishView();
  }

  // Begriffe: eine Zeile je Lexikon-Kategorie – antippen startet das Quiz.
  function begriffeListe() {
    const path = el('ol', { class: 'path' });
    drillUnit.lessons.forEach((l, i) => {
      const st = lessonState(l.id);
      const n = SK.glossary.filter((e) => `gl-${e.cat}` === l.id).length;
      path.append(
        el(
          'li',
          {},
          el(
            'a',
            { class: `node ${passed(l.id) ? 'done' : 'open'}`, href: `#/quiz/${l.id}` },
            el('span', { class: 'dot', text: passed(l.id) ? '✓' : String(i + 1) }),
            el('span', { class: 'node-title', text: l.title }),
            el('span', { class: 'node-meta', text: st ? `${Math.round(st.best * 100)} %` : `${n} Begriffe` })
          )
        )
      );
    });
    return el('div', { class: 'unit drill' }, path);
  }

  function unitCard(u) {
    const p = unitProgress(u);
    const card = el('details', { class: `unit ${u.kind}` });
    const head = el('summary', { class: 'unit-head' }, el('div', {}, el('h3', { text: qTitle(u) }), el('p', { class: 'muted small', text: qDesc(u) })), el('div', { class: 'ring', text: `${p.done}/${p.total}` }));
    const bar = el('div', { class: 'progress thin' }, el('div', { class: 'progress-bar' }));
    bar.firstChild.style.width = `${(p.done / p.total) * 100}%`;
    const path = el('ol', { class: 'path' });
    quizLessons(u).forEach((l, i) => {
      const st = lessonState(l.id);
      const n = (qByLesson[l.id] || []).length;
      path.append(
        el(
          'li',
          {},
          el(
            'a',
            { class: `node ${passed(l.id) ? 'done' : 'open'}`, href: `#/quiz/${l.id}` },
            el('span', { class: 'dot', text: passed(l.id) ? '✓' : String(i + 1) }),
            el('span', { class: 'node-title', text: qTitle(l) }),
            el('span', { class: 'node-meta', text: st ? `${Math.round(st.best * 100)} %` : `${n} Fragen` })
          ),
          el('a', { class: 'node-learn', href: lernHref(l), text: 'Wissen', title: 'Lerninhalt öffnen' })
        )
      );
    });
    card.append(head, bar, path);
    return card;
  }

  function viewQuiz(id) {
    const entry = lessonIndex[id];
    if (!entry) return viewNotFound();
    // Alte Adresse einer Lektion, deren Fragen jetzt woanders stehen
    if (!(qByLesson[id] || []).length) return location.replace(entry.lesson.quiz ? `#/quiz/${entry.lesson.quiz}` : `#/quiz/${quizTabOf(entry.unit)}`);
    setNav('quiz');
    setTitle(`Quiz: ${qTitle(entry.lesson)}`);
    const back = `#/quiz/${quizTabOf(entry.unit)}`;
    const pool = qByLesson[id] || [];
    // Begriffe: höchstens so viele Fragen wie Begriffe, damit kein Begriff doppelt kommt.
    const n = entry.unit.kind === 'drill' ? Math.min(15, new Set(pool.map((q) => q.grp || q.id)).size) : ROUND;
    const qs = pickRound(pool, n);
    SK.runQuiz(app, qs, {
      mode: 'lesson',
      title: `${qTitle(quizUnitOf(id))} · ${qTitle(entry.lesson)}`,
      onExit: () => go(back),
      onFinish: (results) => {
        const ratio = results.filter((r) => r.ok).length / results.length;
        const prev = lessonState(id) || { best: 0, passed: false, runs: 0 };
        store.data.lessons[id] = { best: Math.max(prev.best, ratio), passed: prev.passed || ratio >= PASS_LESSON, runs: prev.runs + 1 };
        store.save();
        const ls = quizLessons(quizUnitOf(id));
        const next = ratio >= PASS_LESSON && entry.unit.kind !== 'drill' ? ls[ls.indexOf(entry.lesson) + 1] : null;
        showResult({ results, pass: ratio >= PASS_LESSON, again: `#/quiz/${id}`, back, next: next ? { href: `#/quiz/${next.id}`, title: qTitle(next) } : null });
      },
    });
  }

  // ---------- Zufallsmix ----------
  // Ein Thema, dessen Einheit wie ein Bereich heißt (Einheit „begriffe“ = „Grundlagen“, Bereich „begriffe“ = Lexikon),
  // bekommt die Adresse `thema-<id>` – sonst führte die Auswahl in den Bereich.
  function scopes() {
    const bereiche = [
      { id: 'alle', title: 'Alle Fragen', test: () => true },
      { id: 'allgemein', title: 'Theorie', test: (q) => unitOf(q).kind === 'general' },
      { id: 'kata', title: 'Kata (alle Kata)', test: (q) => unitOf(q).kind === 'kata' },
      { id: 'begriffe', title: 'Begriffe', test: (q) => unitOf(q).kind === 'drill' },
    ];
    const belegt = new Set(bereiche.map((s) => s.id));
    // Die Begriffe sind schon ein Bereich – kein zweites „Thema: Begriffe“ mit denselben Fragen
    return bereiche.concat(
      allQuizUnits.filter((u) => u !== drillUnit).map((u) => ({ id: belegt.has(u.id) ? `thema-${u.id}` : u.id, title: `Thema: ${qTitle(u)}`, test: (q) => u.lessons.some((l) => l.id === q.lesson) }))
    );
  }

  function viewZufall(scopeId) {
    setNav('quiz');
    setTitle('Zufallsmix');
    const all = scopes();
    const scope = all.find((s) => s.id === scopeId) || all[0];
    const pool = SK.questions.filter((q) => unitOf(q) && scope.test(q));
    const fresh = pool.filter((q) => !store.data.asked[q.id]);
    app.innerHTML = '';
    const select = el('select', { class: 'search', 'aria-label': 'Bereich wählen' }, all.map((s) => el('option', { value: s.id, text: s.title })));
    select.value = scope.id;
    select.addEventListener('change', () => (location.hash = `#/zufall/${select.value}`));
    const start = (n) => {
      const qs = distinct(util.shuffle(fresh), n);
      SK.runQuiz(app, qs, {
        mode: 'review',
        title: `Zufallsmix · ${scope.title}`,
        onExit: () => go(`#/zufall/${scope.id}`),
        onFinish: (results) => {
          showResult({ results, again: `#/zufall/${scope.id}`, back: '#/quiz' });
        },
      });
    };
    const bar = el('div', { class: 'progress' }, el('div', { class: 'progress-bar' }));
    bar.firstChild.style.width = `${pool.length ? ((pool.length - fresh.length) / pool.length) * 100 : 0}%`;
    app.append(
      el('nav', { class: 'crumbs' }, el('a', { href: '#/quiz', text: 'Quiz' }), ' › ', el('span', { text: 'Zufallsmix' })),
      el('h1', { text: 'Zufallsmix' }),
      el('p', { class: 'muted', text: 'Zufällige Fragen aus dem gewählten Bereich – es kommen nur Fragen, die dir noch nie gestellt wurden. Ist alles durch, setzt du den Pool zurück und beginnst von vorne.' }),
      select,
      el('section', { class: 'card' }, el('p', {}, el('b', { text: `${fresh.length}` }), ` von ${pool.length} Fragen noch nicht gestellt`), bar),
      fresh.length
        ? el('div', { class: 'actions' }, [10, 20, 50].filter((n, i) => i === 0 || fresh.length > [10, 20, 50][i - 1]).map((n) => el('button', { class: 'btn', text: `${Math.min(n, fresh.length)} Fragen`, onclick: () => start(n) })))
        : el('p', { text: 'Alle Fragen dieses Bereichs wurden bereits gestellt.' }),
      el(
        'div',
        { class: 'actions' },
        el('button', {
          class: 'btn danger',
          text: 'Pool zurücksetzen',
          disabled: fresh.length === pool.length,
          onclick: () => {
            if (!confirm(`Für „${scope.title}“ wieder alle ${pool.length} Fragen als ungestellt markieren? (Lernfortschritt und Wiederholung bleiben erhalten.)`)) return;
            pool.forEach((q) => delete store.data.asked[q.id]);
            store.save();
            viewZufall(scope.id);
          },
        })
      )
    );
    finishView();
  }

  // ---------- Karteikarten ----------
  // Eine Karte mit zwei Seiten, „Umdrehen“ dreht sie wirklich um (und wieder zurück). Zwei Richtungen:
  //   Bild → Name: vorn das Bild bzw. die Bewegung aus dem Lexikon mit einer Kurzbeschreibung (SK.glossaryKurz, ohne
  //                Namen – Bilder allein sind nicht immer eindeutig), hinten Name, Bedeutung und die Stellen in den Kata.
  //                Zählt im Karteikasten der Bildfrage (gl-…-c).
  //   Name → Bild: vorn nur der Name, hinten Bild, Bedeutung und Stellen. Zählt bei „Was ist …?“ (gl-…-a).
  // Nach dem ersten Umdrehen selbst einschätzen. Jede Karte zählt beim ersten Mal; nicht gewusste Karten kommen in derselben
  // Runde noch einmal, bis sie sitzen (zählt dann nicht erneut). Trefferquote und „gestellt“ (Zufallsmix) bleiben
  // unberührt – die misst nur das Quiz. Bild → Name gibt es nur für Begriffe mit Bild (ohne WebGL 2 nur die mit SVG-Bild:
  // Fußbilder, Körperwaffen, Fußbewegungen); Name → Bild nimmt alle Begriffe.
  // Eigener Bereich (Fußleiste „Karten“): #/karten ist die Übersicht, #/karten/alle bzw. #/karten/<Kategorie> eine Runde.
  // Der Karteikasten ist derselbe wie im Quiz – was hier gewusst ist, ist auch dort nicht mehr fällig.
  const KARTEN_RUNDE = 15;
  const KARTEN_RICHTUNG = { bild: 'Bild → Name', name: 'Name → Bild' };
  const kartenRichtung = () => ((store.data.settings || {}).karten === 'name' ? 'name' : 'bild');
  const kartenFrage = (e, dir) => qById[`${SK.glossaryId(e)}-${dir === 'name' ? 'a' : 'c'}`];
  const kartenBegriffe = (catId, dir) =>
    SK.glossary.filter((e) => (!catId || e.cat === catId) && kartenFrage(e, dir)
      && (dir === 'name' || (e.img && (SK.fig3d.ok() || !SK.fig3d.known(e.img.key) || /^st:/.test(e.img.key)))));
  const setKartenRichtung = (d) => {
    store.data.settings = Object.assign({}, store.data.settings, { karten: d });
    store.save();
  };
  // Stand im Karteikasten: geübt = schon einmal beantwortet, fällig = heute wieder dran
  function kartenStand(entries, dir) {
    const heute = util.today();
    let faellig = 0;
    let geuebt = 0;
    entries.forEach((e) => {
      const v = store.data.srs[kartenFrage(e, dir).id];
      if (!v) return;
      geuebt++;
      if (v.due <= heute) faellig++;
    });
    return { faellig, geuebt };
  }

  function viewKartenListe() {
    if (SK.quizCleanup) SK.quizCleanup();
    setNav('karten');
    setTitle('Karteikarten');
    app.innerHTML = '';
    const dir = kartenRichtung();
    const alle = kartenBegriffe(null, dir);
    const gesamt = kartenStand(alle, dir);
    const tabs = el(
      'div',
      { class: 'tabs', role: 'tablist', 'aria-label': 'Richtung' },
      Object.entries(KARTEN_RICHTUNG).map(([d, title]) =>
        el('button', {
          type: 'button',
          class: 'tab',
          role: 'tab',
          text: title,
          'aria-selected': String(d === dir),
          onclick: () => {
            if (d === dir) return;
            setKartenRichtung(d);
            viewKartenListe();
          },
        })
      )
    );
    const start = alle.length
      ? el('a', { class: 'btn primary', href: '#/karten/alle' }, 'Karten üben', gesamt.faellig ? pill(`${gesamt.faellig} fällig`, 'due') : '')
      : el('p', { class: 'muted', text: 'Dein Browser kann keine Bilder der Begriffe zeigen – übe mit dem Namen vorn.' });
    app.append(
      el('h1', { text: 'Karteikarten' }),
      tabs,
      el('section', { class: 'card quiz-scope' }, el('h2', {}, 'Alle Begriffe', el('span', { text: `${alle.length} Begriffe` })), el('div', { class: 'actions' }, start)),
      el('p', { class: 'muted small', text: `${KARTEN_RUNDE} Karten je Runde: zuerst die fälligen, dazu immer ein paar neue. Kategorie antippen übt nur deren Begriffe. Was du hier weißt, ist auch im Quiz nicht mehr fällig.` }),
      ...SK.glossaryCats.map((c) => {
        const entries = kartenBegriffe(c.id, dir);
        if (!entries.length) return '';
        const s = kartenStand(entries, dir);
        const bar = el('span', { class: 'area-bar' }, el('i'));
        bar.firstChild.style.width = `${(s.geuebt / entries.length) * 100}%`;
        return el(
          'a',
          { class: 'area area-begriffe', href: `#/karten/${c.id}` },
          el('h3', {}, c.title, s.faellig ? el('span', { class: 'area-due', text: `${s.faellig} fällig` }) : ''),
          bar,
          el('p', { class: 'area-meta', text: `${s.geuebt} von ${entries.length} Begriffen geübt` }),
          el('span', { class: 'area-go', 'aria-hidden': 'true', text: '›' })
        );
      })
    );
    finishView();
  }

  function viewKarten(catId) {
    const cat = SK.glossaryCats.find((c) => c.id === catId);
    if (catId && !cat) return viewNotFound();
    setNav('karten');
    setTitle(`Karteikarten${cat ? `: ${cat.title}` : ''}`);
    const back = '#/karten';
    const dir = kartenRichtung();
    const entries = kartenBegriffe(cat && cat.id, dir);
    const setDir = (d) => {
      setKartenRichtung(d);
      viewKarten(catId);
    };
    if (!entries.length) {
      if (SK.quizCleanup) SK.quizCleanup();
      app.innerHTML = '';
      app.append(
        el('h1', { text: 'Karteikarten' }),
        el('p', { text: 'Für diese Auswahl gibt es keine Bilder, die dein Browser anzeigen kann.' }),
        el('div', { class: 'actions' }, el('button', { class: 'btn primary', type: 'button', text: 'Mit dem Namen vorn üben', onclick: () => setDir('name') }), el('a', { class: 'btn', href: back, text: 'Zurück' }))
      );
      return finishView();
    }
    const byQ = new Map(entries.map((e) => [kartenFrage(e, dir).id, e]));
    // Auswahl wie im Quiz: fällige zuerst, dazu immer ein paar neue
    const round = pickRound(entries.map((e) => kartenFrage(e, dir)), KARTEN_RUNDE).map((q) => byQ.get(q.id));
    const queue = round.slice();
    const first = new Map(); // Begriff → beim ersten Mal gewusst?
    let seen = false; // Rückseite der aktuellen Karte schon gesehen: Einschätzen möglich
    let turn = () => {};

    let passen = () => {};
    const onResize = () => passen();
    function cleanup() {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      if (SK.quizCleanup === cleanup) SK.quizCleanup = null;
    }
    function onKey(ev) {
      if (/INPUT|SELECT|TEXTAREA/.test(ev.target.tagName) || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      // geöffnete Großansicht einer Figur hat ihre eigene Bedienung
      if (document.querySelector('dialog[open]')) return;
      if ((ev.key === ' ' || ev.key === 'Enter') && ev.target.tagName !== 'BUTTON' && ev.target.tagName !== 'A' && ev.target.tagName !== 'SUMMARY') {
        ev.preventDefault();
        turn();
      } else if (seen && (ev.key === '1' || ev.key === 'ArrowLeft')) answer(false);
      else if (seen && (ev.key === '2' || ev.key === 'ArrowRight')) answer(true);
    }
    if (SK.quizCleanup) SK.quizCleanup();
    SK.quizCleanup = cleanup;
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);

    function answer(ok) {
      const e = queue.shift();
      if (!first.has(e)) {
        first.set(e, ok);
        SK.srs.record(kartenFrage(e, dir).id, ok);
        store.save();
      }
      if (!ok) queue.push(e);
      if (queue.length) return render();
      cleanup();
      const results = round.map((x) => ({ q: kartenFrage(x, dir), ok: first.get(x) }));
      const known = results.filter((r) => r.ok).length;
      showResult({ results, again: `#/karten/${cat ? cat.id : 'alle'}`, back, heading: known === results.length ? 'Alle gewusst – stark!' : `${known} von ${results.length} auf Anhieb gewusst` });
    }
    function render() {
      const e = queue[0];
      seen = false;
      const done = round.length - new Set(queue).size;
      app.innerHTML = '';
      const progress = el('div', { class: 'progress' }, el('div', { class: 'progress-bar' }));
      progress.firstChild.style.width = `${(done / round.length) * 100}%`;
      const head = el(
        'div',
        { class: 'quiz-head' },
        el('button', { class: 'icon-btn', 'aria-label': 'Beenden', text: '✕', onclick: () => { cleanup(); go(back); } }),
        progress,
        el('span', { class: 'quiz-count', text: `${done}/${round.length}` })
      );
      const eCat = SK.glossaryCats.find((c) => c.id === e.cat);
      const title = el('div', { class: 'quiz-title', text: `Karteikarten · ${cat ? cat.title : 'Alle Begriffe'}${first.has(e) ? ' · noch einmal' : ''}` });
      // Richtung wechseln: beginnt eine neue Runde in der anderen Richtung (bleibt gespeichert)
      const wechsel = el('button', {
        type: 'button',
        class: 'gfx-btn kk-richtung',
        text: KARTEN_RICHTUNG[dir],
        title: 'Richtung wechseln',
        'aria-label': `Richtung: ${KARTEN_RICHTUNG[dir].replace('→', 'nach')} – wechseln`,
        onclick: () => setDir(dir === 'bild' ? 'name' : 'bild'),
      });
      const bild = () => el('div', { class: 'kk-bild lex-img', html: SK.glossaryBildHtml(e) });
      const text = () => el('article', { class: 'lex-card kk-loesung', html: SK.glossaryTextHtml(e) });
      // Beide Seiten liegen übereinander (die Karte ist so hoch wie die höhere), sichtbar ist immer nur eine
      const vorn = dir === 'bild'
        ? el('div', { class: 'kk-seite kk-vorn' }, el('h2', { class: 'quiz-q kk-frage', text: eCat.ask }), bild(), el('p', { class: 'kk-hinweis muted', text: SK.glossaryKurz(e) }))
        : el('div', { class: 'kk-seite kk-vorn' }, el('p', { class: 'kk-frage muted', text: 'Wie sieht das aus, was bedeutet es?' }), el('div', { class: 'kk-wort', lang: 'ja-Latn', text: e.t }), e.kana ? el('div', { class: 'kk-sag', html: SK.glossarySagHtml(e) }) : '');
      const hinten = dir === 'bild'
        ? el('div', { class: 'kk-seite kk-hinten kk-weg' }, text())
        : el('div', { class: 'kk-seite kk-hinten kk-weg' }, e.img ? bild() : '', text());
      const karte = el('div', { class: 'quiz-card kk-karte', 'data-seite': 'vorn' }, vorn, hinten);
      const footer = el('div', { class: 'quiz-footer kk-footer' }, el('button', { class: 'btn primary kk-um', type: 'button', text: 'Umdrehen', onclick: () => turn() }));
      // Antippen der Karte dreht sie um – außer auf Bild, Knöpfen und Links
      let gewischt = false; // gerade gewischt: das folgende „click“ nicht als Antippen werten
      karte.addEventListener('click', (ev) => {
        if (gewischt) {
          gewischt = false;
          return;
        }
        if (!ev.target.closest('button, a, summary, details, .f3d, .gfx-box, svg')) turn();
      });
      let busy = false;
      let again = false; // während der Drehung noch einmal angetippt: danach gleich weiterdrehen
      const still = () => !karte.animate || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
      const zeige = (back) => {
        vorn.classList.toggle('kk-weg', back);
        hinten.classList.toggle('kk-weg', !back);
      };
      const dreh = (w) => `perspective(1000px) rotateY(${w}deg)`;
      // Seite festlegen; beim ersten Blick auf die Rückseite kommt das Einschätzen
      const umgedreht = () => {
        const toBack = karte.dataset.seite === 'vorn';
        karte.dataset.seite = toBack ? 'hinten' : 'vorn';
        if (toBack && !seen) {
          // erstes Umdrehen: jetzt einschätzen; „Umdrehen“ bleibt als kleiner Knopf ↺ in derselben Reihe, um die andere Seite noch einmal zu sehen
          seen = true;
          karte.classList.add('kk-wertbar');
          footer.innerHTML = '';
          footer.append(
            el('button', { class: 'btn kk-nein', type: 'button', text: 'Nicht gewusst', onclick: () => answer(false) }),
            el('button', { class: 'btn kk-ja', type: 'button', text: 'Gewusst', onclick: () => answer(true) }),
            el('button', { class: 'gfx-btn kk-um', type: 'button', text: '↺', title: 'Umdrehen', 'aria-label': 'Umdrehen', onclick: () => turn() }),
            el('p', { class: 'kk-wisch muted', text: 'Wischen: ↑ gewusst · ↓ nicht gewusst · ↔ umdrehen' })
          );
          footer.querySelector('.kk-ja').focus({ preventScroll: true });
        }
        return toBack;
      };
      const fertig = () => {
        busy = false;
        if (again && karte.isConnected) {
          again = false;
          turn();
        }
      };
      // richtung: +1 dreht nach rechts (wie Wischen nach rechts), −1 nach links
      turn = (richtung = 1) => {
        if (busy) {
          again = !again;
          return;
        }
        const toBack = umgedreht();
        // Drehung in zwei Hälften: bis zur Kante, Seite wechseln, weiter. In Ruhe liegt keine Drehung auf der Karte
        // (Schrift bleibt scharf, die Figur bedienbar). Ohne Animation (Einstellung „weniger Bewegung“) sofort wechseln.
        if (still()) return zeige(toBack);
        busy = true;
        const half = (from, to, easing, then) => {
          const a = karte.animate([{ transform: dreh(from) }, { transform: dreh(to) }], { duration: 170, easing });
          a.onfinish = a.oncancel = then;
        };
        half(0, 90 * richtung, 'ease-in', () => {
          zeige(toBack);
          half(-90 * richtung, 0, 'ease-out', fertig);
        });
      };
      // Wischen (Handy): waagerecht ziehen dreht die Karte mit dem Finger, nach links wie nach rechts. Loslassen nach gut
      // einer Vierteldrehung (oder schnellem Wischen) dreht sie ganz um, sonst federt sie zurück. Senkrecht scrollt die
      // Seite; auf der 3D-Figur dreht Ziehen weiter die Figur.
      // Nach dem ersten Umdrehen auch senkrecht: nach oben = gewusst, nach unten = nicht gewusst (auch auf der Figur).
      // Die Karte scrollt dann nicht mehr mit dem Finger (touch-action none an .kk-wertbar), Kopf und Knöpfe schon.
      let zug = null;
      karte.addEventListener('pointerdown', (ev) => {
        if (busy || zug || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
        gewischt = false;
        if (ev.target.closest('button, a, input, select')) return;
        zug = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, t: ev.timeStamp, an: false, w: 0, back: karte.dataset.seite !== 'vorn', figur: !!ev.target.closest('.f3d-stage') };
      });
      karte.addEventListener('pointermove', (ev) => {
        if (!zug || ev.pointerId !== zug.id) return;
        const dx = ev.clientX - zug.x;
        const dy = ev.clientY - zug.y;
        if (!zug.an) {
          if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
            if (!seen) { zug = null; return; }
            zug.wertung = true;
          } else if (Math.abs(dx) < 10) return;
          else if (zug.figur) { zug = null; return; }
          zug.an = true;
          gewischt = true;
          try { karte.setPointerCapture(ev.pointerId); } catch (e) { /* egal */ }
        }
        if (zug.wertung) {
          zug.dy = dy;
          zug.v = dy / Math.max(1, ev.timeStamp - zug.t);
          karte.style.transform = `translateY(${dy}px)`;
          karte.dataset.wertung = dy < -30 ? 'ja' : dy > 30 ? 'nein' : '';
          return;
        }
        // ganze Kartenbreite = halbe Drehung
        const w = Math.max(-180, Math.min(180, (dx / Math.max(200, karte.offsetWidth)) * 180));
        zug.w = w;
        zug.v = dx / Math.max(1, ev.timeStamp - zug.t);
        const ueber = Math.abs(w) > 90;
        zeige(ueber ? !zug.back : zug.back);
        karte.style.transform = dreh(ueber ? w - 180 * Math.sign(w) : w);
      });
      const loslassen = (ev) => {
        if (!zug || ev.pointerId !== zug.id) return;
        const z = zug;
        zug = null;
        if (!z.an) return;
        if (z.wertung) return werten(z, ev.type === 'pointerup');
        const ganz = ev.type === 'pointerup' && (Math.abs(z.w) > 50 || (Math.abs(z.w) > 15 && Math.abs(z.v) > 0.5 && Math.sign(z.v) === Math.sign(z.w)));
        const s = Math.sign(z.w) || 1;
        // von der jetzigen Lage aus weiterdrehen (umgedreht) oder zurück (Ausgangsseite)
        const von = Math.abs(z.w) > 90 ? z.w - 180 * s : z.w;
        karte.style.transform = '';
        const ende = () => {
          busy = false;
        };
        if (ganz) {
          umgedreht();
          if (Math.abs(z.w) <= 90 && !still()) {
            busy = true;
            const a = karte.animate([{ transform: dreh(von) }, { transform: dreh(90 * s) }], { duration: 120 * (1 - Math.abs(von) / 90) + 20, easing: 'ease-in' });
            a.onfinish = a.oncancel = () => {
              zeige(!z.back);
              const b = karte.animate([{ transform: dreh(-90 * s) }, { transform: dreh(0) }], { duration: 170, easing: 'ease-out' });
              b.onfinish = b.oncancel = fertig;
            };
            return;
          }
          zeige(!z.back);
          if (still()) return;
          busy = true;
          const a = karte.animate([{ transform: dreh(von) }, { transform: dreh(0) }], { duration: 170, easing: 'ease-out' });
          a.onfinish = a.oncancel = fertig;
          return;
        }
        // zurückfedern auf die Ausgangsseite
        if (Math.abs(z.w) > 90 && !still()) {
          busy = true;
          const a = karte.animate([{ transform: dreh(von) }, { transform: dreh(-90 * s) }], { duration: 120, easing: 'ease-in' });
          a.onfinish = a.oncancel = () => {
            zeige(z.back);
            const b = karte.animate([{ transform: dreh(90 * s) }, { transform: dreh(0) }], { duration: 170, easing: 'ease-out' });
            b.onfinish = b.oncancel = ende;
          };
          return;
        }
        zeige(z.back);
        if (still()) return;
        busy = true;
        const a = karte.animate([{ transform: dreh(von) }, { transform: dreh(0) }], { duration: 170, easing: 'ease-out' });
        a.onfinish = a.oncancel = ende;
      };
      // Senkrechtes Wischen loslassen: weit (oder schnell) genug → Karte fliegt hinaus und zählt, sonst zurück
      const werten = (z, up) => {
        const dy = z.dy || 0;
        const ok = up && (dy < -80 || (dy < -30 && z.v < -0.5));
        const nein = up && (dy > 80 || (dy > 30 && z.v > 0.5));
        delete karte.dataset.wertung;
        if (!ok && !nein) {
          karte.style.transform = '';
          if (still()) return;
          busy = true;
          const a = karte.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 170, easing: 'ease-out' });
          a.onfinish = a.oncancel = () => { busy = false; };
          return;
        }
        karte.dataset.wertung = ok ? 'ja' : 'nein';
        if (still()) return answer(ok);
        busy = true;
        const ziel = (ok ? -1 : 1) * window.innerHeight;
        const a = karte.animate([{ transform: `translateY(${dy}px)`, opacity: 1 }, { transform: `translateY(${ziel}px)`, opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' });
        a.onfinish = a.oncancel = () => { if (karte.isConnected) answer(ok); };
      };
      karte.addEventListener('pointerup', loslassen);
      karte.addEventListener('pointercancel', loslassen);
      app.append(head, el('section', { class: 'kk' }, el('div', { class: 'kk-kopf' }, title, wechsel), karte), footer);
      footer.querySelector('.kk-um').focus({ preventScroll: true });
      window.scrollTo(0, 0);
      // Handy: alles ohne Scrollen auf einen Bildschirm – zu großes Bild verkleinern, übrigen Platz bekommt die Karte.
      // Gemessen wird mit der Zeile „Wischen …“, die erst nach dem Umdrehen kommt; davor steht sie unsichtbar als Platzhalter.
      const platz = el('p', { class: 'kk-wisch muted kk-platz', 'aria-hidden': 'true', text: '·' });
      footer.append(platz);
      passen = () => {
        const bilder = [...karte.querySelectorAll('.kk-bild')];
        const svgs = bilder.map((b) => b.querySelector('svg:not(button svg)')).filter(Boolean);
        bilder.forEach((b) => { b.style.maxWidth = ''; });
        svgs.forEach((g) => { g.style.maxHeight = ''; });
        karte.style.minHeight = '';
        if (!karte.isConnected || innerWidth > 700) return;
        const bar = document.querySelector('.bottombar');
        const unten = () => footer.getBoundingClientRect().bottom + 8;
        const grenze = bar && bar.getClientRects().length ? bar.getBoundingClientRect().top : innerHeight;
        // zweimal: ein Bild kann auch an seiner Höhengrenze hängen (gezeichnete Bilder), dann greift erst der zweite Schritt
        for (let i = 0; i < 2; i++) {
          const zuviel = unten() - grenze;
          if (zuviel <= 0) break;
          bilder.forEach((b) => {
            const w = b.offsetWidth;
            const h = b.offsetHeight;
            if (w && h) b.style.maxWidth = `${Math.max(192, w - zuviel * (w / h))}px`;
          });
          svgs.forEach((g) => {
            const h = g.getBoundingClientRect().height;
            if (h) g.style.maxHeight = `${Math.max(120, h - zuviel)}px`;
          });
        }
        const frei = grenze - unten();
        if (frei > 0) karte.style.minHeight = `${karte.offsetHeight + frei}px`;
      };
      passen();
    }
    render();
  }

  function showResult({ results, pass, again, back, next, extra, heading }) {
    app.innerHTML = '';
    const wrong = results.filter((r) => !r.ok);
    const ratio = (results.length - wrong.length) / results.length;
    if (pass === undefined) pass = ratio >= PASS_LESSON;
    const link = (cls, href, text) =>
      el('a', {
        class: cls,
        href,
        text,
        onclick: (e) => {
          e.preventDefault();
          go(href);
        },
      });
    app.append(
      el(
        'section',
        { class: `result ${pass ? 'pass' : 'fail'}` },
        el('div', { class: 'score', text: `${Math.round(ratio * 100)} %` }),
        el('h2', { text: heading || (pass ? 'Bestanden – stark!' : 'Noch nicht bestanden – weiter üben!') }),
        heading ? '' : el('p', { text: `${results.length - wrong.length} von ${results.length} richtig` }),
        extra || '',
        el(
          'div',
          { class: 'actions' },
          next ? link('btn primary', next.href, `Nächste Lektion: ${next.title}`) : '',
          link(`btn ${next ? '' : 'primary'}`, again, 'Nochmal'),
          link('btn', back, 'Zurück')
        )
      )
    );
    if (wrong.length) {
      const list = el('ol', { class: 'review-list' });
      wrong.forEach((r) =>
        list.append(
          el(
            'li',
            {},
            el('p', { class: 'q', text: r.q.q }),
            r.q.img ? el('img', { class: 'quiz-img small-img', src: r.q.img, alt: '' }) : r.q.gfx && SK.fig3d.known(r.q.gfx) ? el('div', { class: 'quiz-f3d small-img', html: SK.fig3d.html(r.q.gfx, { plain: true, tools: false }) }) : '',
            el('p', {}, el('span', { class: 'muted', text: 'Richtig: ' }), SK.quizUtil.correctText(r.q)),
            r.q.explain ? el('p', { class: 'small', text: r.q.explain }) : '',
            el('p', { class: 'src', text: `Quelle: ${r.q.src}` })
          )
        )
      );
      app.append(el('section', { class: 'card' }, el('h3', { text: 'Diese Fragen landen in deiner Wiederholung:' }), list));
    }
    finishView();
  }

  // ---------- Wiederholung ----------
  function viewReview() {
    setNav('quiz');
    setTitle('Wiederholen');
    const due = SK.srs.due();
    app.innerHTML = '';
    const seen = Object.keys(store.data.srs).filter((id) => qById[id]);
    const boxes = [1, 2, 3, 4, 5].map((b) => seen.filter((id) => store.data.srs[id].b === b).length);
    app.append(
      el('nav', { class: 'crumbs' }, el('a', { href: '#/quiz', text: 'Quiz' }), ' › ', el('span', { text: 'Wiederholen' })),
      el('h1', { text: 'Wiederholen' }),
      el('p', { class: 'muted', text: 'Karteikasten-Prinzip: Falsch beantwortete Fragen kommen in Fach 1 und sind sofort wieder fällig. Richtige Antworten wandern ein Fach weiter (1, 2, 4, 8, 16 Tage).' }),
      el('div', { class: 'boxes' }, boxes.map((n, i) => el('div', { class: 'box' }, el('b', { text: String(n) }), el('span', { text: `Fach ${i + 1}` }))))
    );
    const start = (ids, title) =>
      SK.runQuiz(app, ids.map((id) => qById[id]), {
        mode: 'review',
        title,
        onExit: () => go('#/review'),
        onFinish: (results) => {
          showResult({ results, again: '#/review', back: '#/quiz' });
        },
      });
    const actions = el('div', { class: 'actions' });
    if (due.length) actions.append(el('button', { class: 'btn primary', text: `${Math.min(15, due.length)} fällige Fragen üben`, onclick: () => start(due.slice(0, 15), 'Wiederholung') }));
    else actions.append(el('p', { text: 'Heute ist nichts fällig – gut gemacht!' }));
    if (seen.length >= 5) actions.append(el('button', { class: 'btn', text: 'Gemischtes Training (10 gesehene Fragen)', onclick: () => start(util.shuffle(distinct(util.shuffle(seen), 10)), 'Gemischtes Training') }));
    app.append(actions);
    finishView();
  }

  // ---------- Prüfungen ----------
  const examPages = () => SK.grades.concat([SK.higherDan]);
  const EXAM_TABS = [
    { id: 'kihon', title: 'Kihon' },
    { id: 'kata', title: 'Kata' },
    { id: 'kumite', title: 'Kumite' },
    { id: 'theorie', title: 'Theorie' },
  ];
  let examTab = 'kihon';

  function viewExamList() {
    setNav('exam');
    setTitle('Prüfungen');
    app.innerHTML = '';
    const list = el('div', { class: 'grade-list' });
    examPages().forEach((g) => {
      const kata = g.kataProg.short || g.kataProg.items[0];
      list.append(
        el(
          'a',
          { class: 'grade', href: `#/exam/${g.id}` },
          el('span', { class: `belt ${g.cls}` }),
          el('span', {}, el('span', { class: 'grade-name', text: g.name }), el('span', { class: 'grade-sub muted small', text: `${g.belt} · ${kata} · ${[g.kumite].concat(g.kumite.dazu || []).map((k) => k.form).join(' + ')}` }))
        )
      );
    });
    app.append(
      el('h1', { text: 'Prüfungen' }),
      el('p', { class: 'muted small', text: 'DJKB-Prüfungsordnung, Stand 2026' }),
      list,
      el('p', { class: 'muted small', text: 'Angaben ohne Gewähr – maßgeblich ist die jeweils gültige DJKB-Prüfungsordnung.' })
    );
    finishView();
  }

  // Liste aus Zeilen: erste Zeile = Übung, weitere Zeilen = Fortsetzung
  function progList(items) {
    return el(
      'ol',
      { class: 'prog' },
      items.map((lines) => el('li', {}, el('div', { class: 'prog-main', text: lines[0] }), lines.slice(1).map((t) => el('div', { class: 'prog-sub', text: t }))))
    );
  }
  function plainList(items, cls) {
    return el(
      'ul',
      { class: cls || 'prog-plain' },
      items.map((it) => (typeof it === 'string' ? el('li', { text: it }) : el('li', {}, el('div', { class: 'prog-main', text: it.t }), el('ul', { class: 'prog-var' }, it.v.map((t) => el('li', { text: t }))))))
    );
  }
  function focusBox(title, lines) {
    return lines && lines.length ? el('details', { class: 'prog-focus' }, el('summary', { text: title }), el('ul', {}, lines.map((t) => el('li', { text: t })))) : '';
  }

  function examPanel(g, tab) {
    const stufe = SK.examStufe(g);
    if (tab === 'kihon') {
      const k = g.kihon;
      return [
        k.reps ? el('p', { class: 'prog-reps', text: k.reps }) : '',
        progList(k.items),
        k.ref ? el('p', {}, 'Reihen siehe: ', k.ref.flatMap((id, i) => [i ? ' · ' : '', el('a', { href: `#/exam/${id}`, text: SK.grades[SK.gradeIndex(id)].name })])) : '',
        k.note ? el('p', { class: 'muted small', text: k.note }) : '',
        focusBox('Hinweise zur Ausführung', SK.examHints),
        stufe ? focusBox(`Schwerpunkte ${stufe.name}`, stufe.kihon) : '',
      ];
    }
    if (tab === 'kata') {
      const k = g.kataProg;
      const links = (g.kata || []).map((id) => SK.kata[id]).filter((x) => x && x.ansage);
      return [
        plainList(k.items),
        k.focus ? el('p', {}, el('b', { text: 'Besondere Schwerpunkte: ' }), k.focus) : '',
        k.note ? el('p', { class: 'muted', text: k.note }) : '',
        links.length
          ? el('div', { class: 'prog-links' }, el('span', { class: 'muted small', text: 'Im Kata-Trainer (aus „Karate-Do Kata“, JKA):' }), el('div', { class: 'actions' }, links.map((x) => el('a', { class: 'btn', href: `#/ansage/${x.id}`, text: x.name }))))
          : '',
      ];
    }
    if (tab === 'kumite') {
      // Eine Kumite-Form je Block; der 7. Kyu hat zwei (Gohon- und Kihon-Ippon-Kumite, `dazu`)
      const forms = [g.kumite].concat(g.kumite.dazu || []);
      const jiyu = forms.some((k) => k.form === 'Jiyu-Ippon-Kumite');
      return [
        forms.map((k) => [
          el('h3', { text: k.form }),
          k.text ? k.text.map((t) => el('p', { text: t })) : '',
          k.angriff ? [el('h4', { text: `Angriff (Kogeki)${k.angriffVon ? ` – ${k.angriffVon}` : ''}` }), plainList(k.angriff)] : '',
          k.abwehr ? [el('h4', { text: 'Abwehr (Uke)' }), plainList(k.abwehr)] : '',
          k.ablauf ? [el('h4', { text: 'Ablauf' }), plainList(k.ablauf)] : '',
          k.hinweis ? el('p', { class: 'muted', text: k.hinweis }) : '',
        ]),
        stufe ? focusBox(`Schwerpunkte ${stufe.name}`, stufe.kumite) : '',
        jiyu ? focusBox('Jiyu-Ippon-Kumite – worauf es ankommt', SK.examJiyuIppon) : '',
      ];
    }
    return [plainList(g.theory)];
  }

  function viewExamGrade(id) {
    const pages = examPages();
    const pos = pages.findIndex((x) => x.id === id);
    const g = pages[pos];
    if (!g) return viewNotFound();
    setNav('exam');
    setTitle(`Prüfung ${g.name}`);
    app.innerHTML = '';
    const tabs = EXAM_TABS.filter((t) => t.id !== 'theorie' || g.theory);
    if (!tabs.some((t) => t.id === examTab)) examTab = 'kihon';
    const panel = el('section', { class: 'card program', role: 'tabpanel' });
    const bar = el(
      'div',
      { class: 'tabs', role: 'tablist' },
      tabs.map((t) =>
        el('button', {
          class: 'tab',
          role: 'tab',
          text: t.title,
          'data-tab': t.id,
          onclick: () => {
            examTab = t.id;
            show();
          },
        })
      )
    );
    function show() {
      bar.querySelectorAll('.tab').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === examTab)));
      panel.innerHTML = '';
      panel.append(...[examPanel(g, examTab)].flat(Infinity).filter(Boolean));
    }
    show();
    const prev = pages[pos - 1];
    const next = pages[pos + 1];
    app.append(
      el('nav', { class: 'crumbs' }, el('a', { href: '#/exam', text: 'Prüfungen' }), ' › ', el('span', { text: g.name })),
      el('h1', {}, el('span', { class: `belt big ${g.cls}` }), ` ${g.name}`),
      el('p', { class: 'muted', text: g.belt }),
      bar,
      panel,
      el('p', { class: 'src', text: `Quelle: ${SK.sources.po}` }),
      el(
        'nav',
        { class: 'pager' },
        prev ? el('a', { class: 'btn', href: `#/exam/${prev.id}`, text: `‹ ${prev.name}` }) : el('span'),
        next ? el('a', { class: 'btn', href: `#/exam/${next.id}`, text: `${next.name} ›` }) : el('span')
      )
    );
    finishView();
  }

  // ---------- Fortschritt ----------
  function viewStats() {
    setNav('stats');
    setTitle('Fortschritt');
    const d = store.data;
    app.innerHTML = '';
    const done = allLessons.filter((l) => passed(l.id)).length;
    const read = learnUnits.filter(unitRead).length;
    const asked = Object.keys(d.asked).filter((id) => qById[id]).length;
    const statGrid = el(
      'div',
      { class: 'stat-grid' },
      [
        ['Wissen gelesen', `${read}/${learnUnits.length}`],
        ['Quiz-Lektionen bestanden', `${done}/${allLessons.length}`],
        ['Fragen gestellt', `${asked}/${SK.questions.length}`],
        ['Trefferquote', d.answered ? `${Math.round((d.correct / d.answered) * 100)} %` : '–'],
      ].map(([k, v]) => el('div', { class: 'stat-card' }, el('b', { text: String(v) }), el('span', { text: k })))
    );
    const unitList = el('ul', { class: 'unit-progress' });
    allQuizUnits.forEach((u) => {
      const p = unitProgress(u);
      const bar = el('div', { class: 'progress thin' }, el('div', { class: 'progress-bar' }));
      bar.firstChild.style.width = `${(p.done / p.total) * 100}%`;
      unitList.append(el('li', {}, el('span', { text: `${qTitle(u)} (${p.done}/${p.total})` }), bar));
    });

    const fileInput = el('input', { type: 'file', accept: 'application/json,.json', class: 'visually-hidden', id: 'importFile' });
    fileInput.addEventListener('change', () => {
      const f = fileInput.files[0];
      if (!f) return;
      if (f.size > 5 * 1024 * 1024) return alert('Datei ist zu groß.');
      f.text().then((t) => {
        try {
          store.importJson(t);
          alert('Fortschritt importiert.');
          viewStats();
        } catch (e) {
          alert(`Import fehlgeschlagen: ${e.message}`);
        }
      });
    });

    app.append(
      el('h1', { text: 'Dein Fortschritt' }),
      statGrid,
      el('section', { class: 'card' }, el('h3', { text: 'Quiz-Themen' }), unitList),
      el(
        'section',
        { class: 'card' },
        el('h3', { text: 'Einstellungen & Sicherung' }),
        el('p', { class: 'muted small', text: 'Der Fortschritt wird nur lokal in diesem Browser gespeichert. Mit Export/Import kannst du ihn auf ein anderes Gerät übertragen.' }),
        el(
          'div',
          { class: 'actions' },
          el('button', {
            class: 'btn',
            text: 'Exportieren',
            onclick: () => {
              const blob = new Blob([store.exportJson()], { type: 'application/json' });
              const a = el('a', { href: URL.createObjectURL(blob), download: `shotokan-sensai-${util.today()}.json` });
              document.body.append(a);
              a.click();
              setTimeout(() => {
                URL.revokeObjectURL(a.href);
                a.remove();
              }, 0);
            },
          }),
          el('label', { class: 'btn', for: 'importFile', text: 'Importieren' }),
          fileInput,
          el('button', {
            class: 'btn danger',
            text: 'Alles zurücksetzen',
            onclick: () => {
              if (confirm('Gesamten Fortschritt unwiderruflich löschen?')) {
                store.reset();
                viewStats();
              }
            },
          })
        )
      ),
      ...(SK.fig3d.ok()
        ? [el(
          'section',
          { class: 'card' },
          el('h3', { text: '3D-Figuren: Bildqualität' }),
          el('p', { class: 'muted small', text: 'Gilt für Bewegungen im Lexikon und im Kata-Trainer. Standbilder werden immer scharf gerechnet.' }),
          el('div', { class: 'q-choice', role: 'radiogroup', 'aria-label': 'Bildqualität' },
            ...[
              ['auto', 'Automatisch', 'misst, wie schnell dieses Gerät rechnet, und wählt die schärfste Auflösung, die noch flüssig läuft (merkt sich das für den nächsten Besuch)'],
              ['fluessig', 'Flüssig', 'geringere Auflösung in Bewegung, für schwache Geräte'],
              ['scharf', 'Scharf', 'immer volle Auflösung – kann auf schwachen Geräten ruckeln'],
            ].map(([v, name, hint]) => el(
              'label',
              { class: 'pe-switch' },
              el('input', { type: 'radio', name: 'fig-quality', value: v, checked: SK.figQuality.mode() === v, onchange: () => SK.figQuality.set(v) }),
              el('span', {}, name, el('span', { class: 'muted small q-hint', text: ` – ${hint}` }))
            )))
        )]
        : []),
      ...(SK.poseEditor && SK.fig3d.ok()
        ? [el(
          'section',
          { class: 'card' },
          el('h3', { text: 'Bearbeiten-Modus' }),
          el('p', { class: 'muted small', text: 'Für Korrekturen an den 3D-Figuren. Im Lexikon erscheint in der Großansicht einer Figur „✎ Bearbeiten“: Dort lassen sich jedes Bild einer Bewegung (Hände, Füße, Ellbogen, Knie, Körper), Zeitpunkte und Übergänge einstellen, abspielen und als Text kopieren. Im Kata-Trainer erscheint in der Ansicht „Figur“ beim Anhalten „✎“: Es öffnet die gezeigte Bewegung der Kata im Editor. Außerdem zeigt der Kata-Trainer dann Kata, an denen gerade gebaut wird (Etikett „Figur · Vorschau“).' }),
          el(
            'label',
            { class: 'pe-switch' },
            el('input', {
              type: 'checkbox',
              checked: SK.poseEditor.enabled(),
              onchange: (ev) => SK.poseEditor.setEnabled(ev.target.checked),
            }),
            ' Bearbeiten-Modus einschalten'
          )
        )]
        : []),
      el(
        'section',
        { class: 'card' },
        el('h3', { text: 'Quellen' }),
        el('ul', {}, Object.values(SK.sources).map((s) => el('li', { text: s }))),
        el('p', { class: 'muted small', text: 'Kata-Fragen sind sinngemäße deutsche Zusammenfassungen aus „Karate-Do Kata Vol. 1“ (JKA Shihan-kai, 2003) und – nur für Hangetsu – „Karate-Do Kata Vol. 2“ (2008) mit Angabe der gedruckten Buchseiten. Prüfungsangaben ohne Gewähr – maßgeblich ist die jeweils gültige DJKB-Prüfungsordnung.' })
      ),
      versionLine()
    );
    finishView();
  }

  // ---------- Datenschutz ----------
  function viewDatenschutz() {
    setNav('');
    setTitle('Datenschutz');
    app.innerHTML = '';
    const link = (href, text) => el('a', { href, text, target: '_blank', rel: 'noopener noreferrer' });
    app.append(
      el('h1', { text: 'Datenschutz' }),
      el(
        'section',
        { class: 'card' },
        el('h3', { text: 'Privates Projekt' }),
        el('p', { text: 'Diese Seite ist ein privates, nicht kommerzielles Lernprojekt. Es werden keine Cookies, keine Besucherstatistik und keine Inhalte von fremden Servern verwendet.' })
      ),
      el(
        'section',
        { class: 'card' },
        el('h3', { text: 'Hosting' }),
        el('p', {}, 'Die Seite wird über GitHub Pages (GitHub Inc., USA) bereitgestellt. Beim Aufruf verarbeitet GitHub technisch notwendige Daten wie die IP-Adresse, um die Seite auszuliefern und abzusichern. Details: ', link('https://docs.github.com/de/site-policy/privacy-policies/github-general-privacy-statement', 'Datenschutzerklärung von GitHub'), '.')
      ),
      el(
        'section',
        { class: 'card' },
        el('h3', { text: 'Lernfortschritt' }),
        el('p', { text: 'Dein Fortschritt wird ausschließlich lokal in deinem Browser (localStorage) gespeichert und nicht übertragen. Du kannst ihn jederzeit unter „Profil“ (Symbol oben rechts) → „Alles zurücksetzen“ löschen.' })
      ),
      versionLine()
    );
    finishView();
  }

  // Auswahl für die Kata-Ansage (eigener Eintrag in der unteren Leiste)
  // Schild „2 Sonderfälle“: wo die Kata von den Regeln abweicht, Mae-geri Jodan eingeschlossen (js/kata-zaehlung.js)
  function abwTags(k) {
    const t = SK.zaehlung ? SK.zaehlung.schilder(k) : [];
    return t.length ? el('span', { class: 'abw-tags' }, t.map((x) => el('span', { class: 'abw-tag', text: x }))) : null;
  }

  // regeln: Adresse #/ansage/regeln – die Regeln der Zählung aufgeklappt zeigen (Link aus Quiz und Kata)
  function viewAnsageList(regeln) {
    setNav('ansage');
    setTitle('Kata-Trainer');
    app.innerHTML = '';
    const list = el('div', { class: 'grade-list' });
    SK.ansageKata().forEach((id) => {
      const k = SK.kata[id];
      const g = SK.grades.find((x) => x.kata.includes(id));
      // Etikett „Figur“: Kata läuft auch als animierte Figur (freigegeben in js/kata-figur.js, nur mit WebGL 2)
      const fig = !!(SK.kataFigur && SK.kataFigur.can(k));
      list.append(
        el(
          'a',
          { class: 'grade', href: `#/ansage/${id}` },
          el('span', { class: g ? `belt ${g.cls}` : '' }),
          el(
            'span',
            {},
            el('span', { class: 'grade-name', text: k.name }),
            fig ? el('span', { class: 'fig-tag', title: SK.kataFigur.vorschau(k) ? 'Vorschau: Figur noch nicht freigegeben (Bearbeiten-Modus)' : 'Mit animierter Figur', html: `${FIG_ICO}Figur${SK.kataFigur.vorschau(k) ? ' · Vorschau' : ''}` }) : null,
            el('span', { class: 'grade-sub muted small', text: `${k.moves} Bewegungen · Kiai bei ${k.kiai.join(' und ')}${g ? ` · Prüfung ${g.name}` : ''}` }),
            abwTags(k)
          )
        )
      );
    });
    // Regeln der Zählung (js/kata-zaehlung.js): aufklappbar über der Liste, Auf-/Zuklappen bleibt gespeichert
    const rg = SK.zaehlung ? el('details', { class: 'regel-fold' }, el('summary', { text: 'So zählt das Buch – Regeln der Zählung' }), el('div', { html: SK.zaehlung.regelnHtml() })) : null;
    if (rg) {
      rg.open = regeln || !!SK.ansageFold.load().regeln;
      rg.addEventListener('toggle', () => SK.ansageFold.save('regeln', rg.open));
    }
    app.append(el('h1', { text: 'Kata-Trainer' }), rg, list);
    finishView();
  }

  // n: Bewegung, bei der der Trainer öffnet (#/ansage/heian-nidan/7, Link „Kommt vor in …“ im Lexikon), oder „liste“:
  // die Liste aller Bewegungen aufgeklappt zeigen (Link „Wissen“ der Kata-Lektionen im Quiz)
  function viewAnsage(id, n) {
    const k = SK.kata[id];
    if (!k || !k.ansage) return viewNotFound();
    setNav('ansage');
    setTitle(k.name);
    SK.viewAnsage(app, k, Number(n) >= 1 && Number(n) <= k.moves ? Number(n) : 0, { liste: n === 'liste' });
    finishView();
  }

  function viewNotFound() {
    app.innerHTML = '';
    app.append(el('h1', { text: 'Seite nicht gefunden' }), el('a', { class: 'btn', href: '#/', text: 'Zur Startseite' }));
    finishView();
  }

  // ---------- Router ----------
  function route() {
    if (SK.quizCleanup) SK.quizCleanup();
    if (SK.ansageCleanup) SK.ansageCleanup();
    const [view, arg, arg2] = (location.hash.replace(/^#\/?/, '') || '').split('/').map(decodeURIComponent);
    // Vollbild gibt es nur beim Kata-Zählen; beim Wechsel zur nächsten Kata bleibt es
    if (document.fullscreenElement && !(view === 'ansage' && arg)) document.exitFullscreen().catch(() => {});
    if (!view) return viewStart();
    if (view === 'wissen') return arg ? viewWissen(arg) : viewWissenList();
    if (view === 'lesson') return viewWissen(arg);
    if (view === 'lexikon') return viewLexikon(arg);
    if (view === 'kompakt') return viewKompakt(arg);
    if (view === 'quiz') return !arg || QUIZ_TABS.some((t) => t.id === arg) ? viewQuizList(arg) : viewQuiz(arg);
    if (view === 'zufall') return viewZufall(arg);
    // Früherer Begriffe-Trainer (Lesezeichen): jetzt Reiter „Begriffe“ im Quiz
    if (view === 'begriffe') return location.replace('#/quiz/begriffe');
    if (view === 'karten') return !arg ? viewKartenListe() : viewKarten(arg === 'alle' ? '' : arg);
    if (view === 'review') return viewReview();
    if (view === 'exam') return arg ? viewExamGrade(arg) : viewExamList();
    if (view === 'stats') return viewStats();
    if (view === 'datenschutz') return viewDatenschutz();
    if (view === 'ansage') return arg && arg !== 'regeln' ? viewAnsage(arg, arg2) : viewAnsageList(arg === 'regeln');
    return viewNotFound();
  }
  window.addEventListener('hashchange', route);
  // Grafik-Knöpfe in Lektionen und Lexikon: 3D-Figur ↔ Fußbild, Standbild ↔ Animation
  document.addEventListener('click', (ev) => {
    // Aussprache eines Begriffs (Lexikon-Karte, Karteikarte)
    const sag = ev.target.closest('.lex-sag');
    if (sag) {
      if (SK.stimme) SK.stimme.sag(sag.dataset.kana);
      return;
    }
    // Antippen der Fußbewegung hält sie an bzw. lässt sie weiterlaufen
    const anim = ev.target.closest('.gfx-anim');
    const svg = anim && anim.querySelector('svg');
    if (svg && svg.pauseAnimations) {
      // schon zu Ende: von vorn abspielen
      const dur = Math.max(0, ...[...svg.querySelectorAll('[dur]')].map((x) => parseFloat(x.getAttribute('dur')) || 0));
      if (!svg.animationsPaused() && svg.getCurrentTime() >= dur) { svg.setCurrentTime(0); return; }
      const pause = !svg.animationsPaused();
      if (pause) svg.pauseAnimations();
      else svg.unpauseAnimations();
      anim.classList.toggle('gfx-paused', pause);
      return;
    }
    const btn = ev.target.closest('.gfx-box .gfx-btn');
    // 3D-Knöpfe (data-act="f3d-…") bedient js/figur-app.js
    if (!btn || !['side', 'anim'].includes(btn.dataset.act)) return;
    const box = btn.closest('.gfx-box');
    const views = box.querySelectorAll(':scope > .gfx-view');
    const on = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', String(on));
    if (btn.dataset.act === 'side') {
      views[0].hidden = on;
      views[1].hidden = !on;
      btn.textContent = on ? '3D-Figur' : btn.dataset.label;
    } else if (btn.dataset.act === 'anim') {
      const anim = box.querySelector(':scope > .gfx-anim');
      anim.innerHTML = on ? SK.gfx.animSvg(box.dataset.gfx) : '';
      anim.classList.remove('gfx-paused');
      anim.hidden = !on;
      views[0].hidden = on;
      btn.textContent = on ? '■ Standbild' : '▶ Bewegung';
    }
  });
  route();

  // Lexikon-Figuren im Hintergrund vorrechnen, sobald die erste Seite steht und der Browser Ruhe hat –
  // dann sind sie beim Aufklappen einer Kategorie schon fertig. Nur bei 3D-Figuren (WebGL); die Figuren rechnet
  // js/figur-app.js nachrangig: was gerade auf dem Bildschirm gebraucht wird, kommt immer zuerst.
  function prefetchLexikon() {
    if (!SK.fig3d || !SK.fig3d.ok()) return;
    // Breite der Bühne messen, wie sie im Lexikon sein wird (gleiche Größe = gleiches Bild im Zwischenspeicher)
    const stage = el('div', { class: 'f3d-stage' });
    const probe = el('div', { class: 'lex-probe', 'aria-hidden': 'true' }, el('div', { class: 'lex-grid' }, el('article', { class: 'lex-card' }, el('div', { class: 'lex-img' }, el('div', { class: 'gfx-box' }, el('div', { class: 'f3d' }, stage))))));
    app.append(probe);
    const width = stage.clientWidth;
    probe.remove();
    if (!width) return;
    SK.glossaryCats.forEach((c) => SK.glossary.forEach((e) => e.cat === c.id && e.img && SK.fig3d.prefetch(e.img.key, width)));
  }
  window.addEventListener('load', () => setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(prefetchLexikon, { timeout: 3000 }) : prefetchLexikon()), 600), { once: true });

  // Offline-Speicher (sw.js, v1.41.0) ist abgeschaltet: früher installierten wieder entfernen.
  if ('serviceWorker' in navigator && navigator.serviceWorker.getRegistrations) {
    navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister())).catch(() => {});
    if (window.caches) caches.delete('sk-app').catch(() => {});
  }

  // ---------- Neue Version erkennen ----------
  // Ohne Neuladen bliebe eine offene App (Handy-Tab, Startbildschirm) tagelang auf der alten Version.
  // version.json (schreibt tools/version.js) wird ohne Zwischenspeicher abgefragt: beim Start, beim Zurückkehren
  // in die App und alle 15 Minuten. Die Leiste „Version … ist da – Neu laden ✕“ erscheint nur, wenn die letzte Version
  // mit Hinweis („hinweis“) neuer ist als die geladene – angekündigt wird nur auf Wunsch des Nutzers (tools/version.js
  // --hinweis), alle anderen Updates gehen still raus, auch im Bearbeiten-Modus.
  // Die App lädt nie von selbst neu (Wunsch des Nutzers); ✕ schließt die Leiste, bis ein noch neuerer Hinweis kommt.
  (function neueVersion() {
    if (location.protocol === 'file:' || !window.fetch) return;
    const ALLE = 15 * 60000;
    const KEY = 'sk-version-weg';
    const zahl = (v) => String(v).split('.').reduce((s, x) => s * 1000 + (+x || 0), 0);
    let zuletzt = 0;
    let leiste = null;
    let weg = '';
    try {
      weg = sessionStorage.getItem(KEY) || '';
    } catch (e) {}
    function schliessen(v) {
      weg = v;
      try {
        sessionStorage.setItem(KEY, v);
      } catch (e) {}
      if (leiste) leiste.remove();
      leiste = null;
    }
    function zeigen(v, ziel) {
      if (weg && zahl(ziel) <= zahl(weg)) return;
      if (leiste) {
        leiste.dataset.v = ziel;
        leiste.querySelector('.nv-text').textContent = `Version ${v} ist da`;
        return;
      }
      leiste = el(
        'div',
        { class: 'neue-version', role: 'status', 'data-v': ziel },
        el('span', { class: 'nv-info' }, el('span', { class: 'pill due', text: 'Neu' }), ' ', el('span', { class: 'nv-text', text: `Version ${v} ist da` })),
        el('span', { class: 'nv-knoepfe' },
          el('button', { class: 'btn', type: 'button', text: 'Neu laden', onclick: () => location.reload() }),
          el('button', { class: 'icon-btn nv-x', type: 'button', 'aria-label': 'Schließen, ohne neu zu laden', title: 'Schließen, ohne neu zu laden', text: '✕', onclick: () => schliessen(leiste.dataset.v) })
        )
      );
      document.body.append(leiste);
    }
    function pruefen() {
      zuletzt = Date.now();
      fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          const v = d && d.version;
          const ziel = d && d.hinweis;
          if (v && ziel && zahl(ziel) > zahl(SK.VERSION)) zeigen(v, ziel);
        })
        .catch(() => {});
    }
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && Date.now() - zuletzt > 60000) pruefen();
    });
    setInterval(() => !document.hidden && Date.now() - zuletzt >= ALLE && pruefen(), 60000);
    setTimeout(pruefen, 3000);
  })();

  SK.debug = { units, lessonIndex, qByLesson };
})();
