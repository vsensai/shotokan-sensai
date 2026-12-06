/* Allgemeine Lerneinheiten (Etikette, Geschichte, Grundlagen, Stände, Kihon, Kumite).
   Quellen: DJKB-Prüfungsordnung (Stand 2026), allgemeines Shotokan-Wissen. */
(function () {
  'use strict';
  const G = SK.gfx;
  const grid = (...figs) => `<div class="gfx-grid">${figs.join('')}</div>`;
  // Grafik erst bei Bedarf: mit 3D-Figur gibt es keine SVG (G.byKey liefert dann '')
  const fig = (kind) => (key, caption, note) => G.figure(() => G.byKey(`${kind}:${key}`), caption, note, `${kind}:${key}`);
  const T = fig('tc');

  // Unter „Wissen“ eine Seite je Einheit, die Abschnitte heißen wie die Lektionen im Quiz (eine Lektion = ein Abschnitt,
  // Lerntexte in den festen Formen von SK.lernForm). Lektionen ohne Fragen (te-konzepte) sind nur Abschnitte unter Wissen.
  const F = SK.lernForm;
  SK.generalUnits = [
    {
      // Steht unter „Wissen“ und im Quiz vorn in „Dojo & Geschichte“ (`into`)
      id: 'etikette', title: 'Dojo & Etikette', kind: 'general', desc: 'Gruß, Kommandos, Dojo-Kun', into: 'geschichte',
      lessons: [
        // Früher eigene Lektion „Im Dojo“ – steht jetzt im Abschnitt „Etikette & Dojo-Kun“
        { id: 'et-dojo', title: 'Im Dojo', quiz: 'et-dojokun', minGrade: '9kyu', lernen: 'et-dojokun' },
        {
          id: 'et-dojokun', title: 'Etikette & Dojo-Kun', minGrade: '9kyu',
          learn: () => `
            ${F.merke('Karate beginnt und endet mit Respekt (Rei).')}
            <p><b>Dojo</b> bedeutet „Ort des Weges“. Laut DJKB-Prüfungsordnung muss man schon zum 9. Kyu die Etikette des An- und Abgrüßens beherrschen.</p>
            <h4>Angrüßen im Sitzen</h4>
            ${F.ablauf([
              ['Seiza', 'Alle knien sich in den Fersensitz.'],
              ['Mokuso', 'Augen schließen und sammeln – „Mokuso yame“ beendet die Meditation.'],
              ['Shomen ni rei', 'Gruß nach vorne zur Stirnseite des Dojo.'],
              ['Sensei ni rei', 'Gruß an den Lehrer.'],
              ['Kiritsu', 'Aufstehen.'],
            ])}
            <p class="muted small">Die genaue Abfolge kann je nach Dojo leicht abweichen; manche grüßen zusätzlich untereinander (Otagai ni rei).</p>
            <h4>Im Stehen und während des Trainings</h4>
            <p>Im Stehen grüßt man meist aus <b>Musubi-dachi</b>. Eine Übung läuft meist so:</p>
            ${F.kette([
              ['Yoi', 'bereit'],
              ['Hajime', 'beginnen'],
              ['Yame', 'aufhören'],
              ['Naore', 'zurück in die Ausgangsstellung'],
            ])}
            <h4>Dojo-Kun</h4>
            <p>Die fünf Leitsätze des Shotokan-Karate. Jeder beginnt mit <b>„Hitotsu“</b> („eins“ / „erstens“) – das zeigt, dass alle gleich wichtig sind.</p>
            ${F.leitsaetze([
              ['Hitotsu! Jinkaku kansei ni tsutomuru koto', 'Nach Vollendung des Charakters streben.'],
              ['Hitotsu! Makoto no michi o mamoru koto', 'Den Weg der Aufrichtigkeit/Wahrhaftigkeit bewahren.'],
              ['Hitotsu! Doryoku no seishin o yashinau koto', 'Den Geist des Bemühens (Ausdauer) pflegen.'],
              ['Hitotsu! Reigi o omonzuru koto', 'Etikette und Höflichkeit achten.'],
              ['Hitotsu! Kekki no yu o imashimuru koto', 'Sich vor unkontrolliertem Draufgängertum hüten (Selbstbeherrschung).'],
            ])}`,
        },
      ],
    },
    {
      id: 'geschichte', title: 'Dojo & Geschichte', kind: 'general', desc: 'Etikette, Dojo-Kun, Funakoshi, JKA, Niju-Kun',
      lessons: [
        {
          id: 'ge-funakoshi', title: 'Gichin Funakoshi', minGrade: '9kyu',
          learn: () => `
            <p><b>Gichin Funakoshi</b> (1868–1957) stammt aus <b>Shuri auf Okinawa</b> und gilt als Vater des modernen Karate. Seine Lehrer waren u. a. <b>Anko Azato</b> und <b>Anko Itosu</b>.</p>
            ${F.leiste([
              ['1868', 'Geboren', 'in Shuri auf Okinawa'],
              ['1922', 'Karate in Tokio', 'Funakoshi stellt Karate auf dem japanischen Festland vor.'],
              ['1925', 'Buch <i>Rentan Goshin Karate-Jutsu</i>', 'ein weiteres seiner Bücher ist <i>Karate-Do Kyohan</i>'],
              ['1930er', 'Karate = „leere Hand“', 'Das Schriftzeichen „Kara“ wird von „China“ (唐) zu „leer“ (空) geändert.'],
              ['1957', 'Gestorben', ''],
            ])}
            <h4>Namen</h4>
            ${F.merkmale([
              ['Shoto', '„Pinienrauschen“ – Funakoshis Künstlername'],
              ['Shotokan', '„Haus des Shoto“ – der Name seines Dojo in Tokio'],
              ['Karate', '„leere Hand“'],
              ['Karate-Do', '„Weg der leeren Hand“'],
            ])}`,
        },
        {
          id: 'ge-jka', title: 'JKA & DJKB', minGrade: '8kyu',
          learn: () => `
            ${F.merkmale([
              ['JKA', '<b>Japan Karate Association</b>, gegründet 1949. Das JKA-Kata-Buch nennt Funakoshi ihren „Grand Master“. Ihr offizielles Kata-Lehrbuch ist <i>Karate-Do Kata</i> (Shihan-kai).'],
              ['Masatoshi Nakayama', '(1913–1987) langjähriger Chefausbilder der JKA, Autor von <i>Best Karate</i> und <i>Dynamic Karate</i>. Unter ihm entstand das JKA-Instruktorenprogramm.'],
              ['DJKB', '<b>Deutscher JKA-Karate Bund</b> – Fachverband für traditionelles japanisches Shotokan-Karate und offizielle Vertretung der JKA in Deutschland.'],
              ['Hideo Ochi', 'Chefausbilder des DJKB; hat die DJKB-Prüfungsordnung unterzeichnet.'],
            ])}`,
        },
        {
          id: 'ge-nijukun', title: 'Niju-Kun (20 Regeln)', minGrade: '6kyu',
          learn: () => `
            <p>Die <b>Shoto Niju-Kun</b> sind Funakoshis 20 Leitsätze:</p>
            ${F.leitsaetze([
              ['Karate beginnt mit Rei und endet mit Rei.'],
              ['Karate ni sente nashi', 'Im Karate gibt es keinen ersten Angriff.'],
              ['Karate ist ein Helfer der Gerechtigkeit.'],
              ['Erkenne zuerst dich selbst, dann den anderen.'],
              ['Die Kunst des Geistes kommt vor der Kunst der Technik.'],
              ['Befreie deinen Geist.'],
              ['Unheil entsteht durch Nachlässigkeit.'],
              ['Denke nicht, dass Karate nur im Dojo stattfindet.'],
              ['Karate üben heißt, ein Leben lang zu arbeiten.'],
              ['Verbinde dein alltägliches Leben mit Karate – dann findest du den Geist.'],
              ['Karate ist wie heißes Wasser: Ohne ständige Wärme kühlt es ab.'],
              ['Denke nicht ans Gewinnen, sondern daran, nicht zu verlieren.'],
              ['Wandle dich abhängig vom Gegner.'],
              ['Der Kampf hängt vom Umgang mit Treffen und Nicht-Treffen ab.'],
              ['Stelle dir die Hände und Füße des Gegners wie Schwerter vor.'],
              ['Wenn du das Tor verlässt, warten Millionen Feinde.'],
              ['<b>Kamae</b> ist für Anfänger, später steht man in <b>Shizentai</b>.'],
              ['Übe die Kata korrekt – im echten Kampf ist es anders.'],
              ['Vergiss nicht: Stärke und Schwäche der Kraft, Dehnen und Zusammenziehen des Körpers, Langsamkeit und Schnelligkeit der Technik.'],
              ['Denke immer nach und versuche ständig Neues.'],
            ], [
              [1, 'Haltung'],
              [4, 'Geist'],
              [8, 'Karate im Leben'],
              [12, 'Im Kampf'],
              [17, 'Technik und Üben'],
            ])}`,
        },
      ],
    },
    {
      id: 'begriffe', title: 'Grundlagen', kind: 'general', desc: 'Zählen, Richtungen, Grade, Grundprinzipien', quizDesc: 'Zählen, Richtungen, Grade',
      lessons: [
        {
          id: 'te-zahlen', title: 'Zählen & Richtungen', minGrade: '9kyu',
          learn: () => `
            <h4>Zählen</h4>
            <table class="moves"><tbody>
              <tr><td>1</td><td>Ichi</td><td>6</td><td>Roku</td></tr>
              <tr><td>2</td><td>Ni</td><td>7</td><td>Shichi (Nana)</td></tr>
              <tr><td>3</td><td>San</td><td>8</td><td>Hachi</td></tr>
              <tr><td>4</td><td>Shi (Yon)</td><td>9</td><td>Ku (Kyu)</td></tr>
              <tr><td>5</td><td>Go</td><td>10</td><td>Ju</td></tr>
            </tbody></table>
            <h4>Richtungen</h4>
            ${F.merkmale([
              ['Hidari · Migi', 'links · rechts'],
              ['Mae · Ushiro · Yoko', 'vorne · hinten · seitlich'],
            ])}
            <h4>Stufen</h4>
            ${F.merkmale([
              ['Jodan', 'obere Stufe (Gesicht)'],
              ['Chudan', 'mittlere Stufe (Brust/Rumpf)'],
              ['Gedan', 'untere Stufe (Unterbauch)'],
            ])}
            ${grid(G.figure(null, 'Die drei Stufen', 'Jodan = Gesicht, Chudan = Brust, Gedan = Unterbauch (Definition im JKA-Kata-Buch)', 'fig:levels'))}
            <h4>Grade und Kata-Namen</h4>
            ${F.vergleich(['Kyu', 'Dan'], [
              ['', 'Schülergrad', 'Meistergrad'],
              ['Zählung', 'abwärts bis 1. Kyu', 'Shodan = 1. Dan, Nidan = 2. Dan, Sandan = 3. Dan'],
            ])}
            <p>In Kata-Namen heißen <b>Shodan, Nidan, Sandan, Yondan, Godan</b> die 1. bis 5. Stufe.</p>`,
        },
        {
          id: 'te-konzepte', title: 'Grundprinzipien', minGrade: '7kyu',
          learn: () => `
            ${F.merke('Eine Technik ist nie nur Arm oder Bein, sondern immer der ganze Körper.')}
            ${F.karten([
              ['Stand als Fundament', 'Wie ein Haus auf seinem Fundament steht jede Technik auf dem Stand. Ein wackliger oder unfertiger Stand macht auch die beste Arm- oder Beintechnik wirkungslos.'],
              ['Kraft aus dem Boden', 'Bei einer Handtechnik drückt der hintere Fuß aktiv gegen den Boden. Diese Kraft läuft über das Bein zur Körpermitte, die Hüfte verstärkt sie, Rumpf und zurückziehender Arm (Hikite) leiten sie zum Ziel.'],
              ['Fußtechniken', 'Sie wirken auf andere Distanzen und in anderen Rhythmen als Handtechniken und erweitern so die Möglichkeiten im Kampf – auch sie brauchen den Einsatz des ganzen Körpers.'],
              ['Abwehr und Konter', 'Sie gehören zusammen: Eine Abwehr soll den Angriff schnell vom Ziel ablenken; folgt kein schneller Konter, ist sie unvollständig – außer man verzichtet bewusst aus taktischen Gründen darauf. Treffender ist daher „Verteidigungstechnik“.'],
              ['Fußarbeit', 'Sie entscheidet über die Distanz: Eine Abwehr kann scheitern, weil sie nicht durch Gleitschritt oder Körperdrehung unterstützt wurde, oder der Konter wird schwach, weil der Abstand zu kurz oder zu lang ist (siehe <a href="#/wissen/da-ashi">Kihon: Fußbewegungen</a>).'],
            ])}`,
        },
      ],
    },
    {
      // Steht unter „Wissen“ und im Quiz vorn in „Kihon“ (`into`)
      id: 'dachi', title: 'Dachi – Stände', kind: 'general', desc: 'Namen, Einsatz und Fußarbeit', into: 'kihon',
      lessons: [
        {
          id: 'da-kampf', title: 'Stände', minGrade: '9kyu',
          learn: () => `
            <h4>Hidari und Migi im Namen</h4>
            <p>Im JKA-Kata-Buch heißen die Stände nach verschiedenen Beinen:</p>
            ${F.vergleich(['Zenkutsu-dachi', 'Kokutsu-dachi'], [
              ['benannt nach', 'dem <b>vorderen</b> Bein', 'dem <b>hinteren</b> (belasteten) Bein'],
              ['Beispiel', 'Hidari Zenkutsu-dachi = linkes Bein vorne', '„Migi Kokutsu-dachi, Hidari Shuto-uke“ = rechtes Bein hinten, linkes vorne'],
            ])}`,
        },
        {
          id: 'da-ashi', title: 'Fußbewegungen (Ashi-sabaki)', minGrade: '8kyu',
          learn: () => `
            ${F.merke('Gute Beweglichkeit auf dem Boden ist nicht selbstverständlich und muss eigens geübt werden.')}
            <p>Selbst Fortgeschrittene schätzen die Distanz oft falsch ein.</p>
            ${F.vergleich(['Ayumi-ashi', 'Suri-ashi', 'Yori-ashi'], [
              ['', 'normaler Schritt', 'Gleitschritt', 'Gleitschritt in einem Zug'],
              ['Beine', 'wechseln: der hintere Fuß wird zum vorderen', 'wechseln nicht – vorne bleibt vorne', 'wechseln nicht'],
              ['Ablauf', 'ein Schritt', 'zwei Schritte nacheinander, der Stand wird zwischendurch länger', 'der ganze Körper gleitet in einem Zug, der Stand bleibt immer gleich lang'],
            ])}`,
        },
      ],
    },
    {
      id: 'kihon', title: 'Kihon', kind: 'general', desc: 'Stände, Fußarbeit, Hand- und Fußtechniken',
      lessons: [
        {
          id: 'ki-tsuki', title: 'Hand: Tsuki, Uke, Uchi', minGrade: '9kyu',
          learn: () => `
            <h4>Tsuki – Fauststöße</h4>
            ${F.vergleich(['Oi-zuki', 'Gyaku-zuki'], [
              ['Hand', 'auf der Seite des vorderen Beins', 'der Gegenseite'],
              ['Kraft', 'meist mit Schritt – so erreicht man das Ziel aus großer Entfernung', 'aus der Hüftdrehung'],
            ])}
            <h4>Uke – Abwehren mit Gegenrichtung</h4>
            ${F.vergleich(['Soto-uke', 'Uchi-uke'], [
              ['Richtung', 'von außen nach innen', 'von innen nach außen'],
              ['schützt', 'Chudan', 'Chudan'],
            ])}
            ${F.merkmale([
              ['Shuto-uke', 'wehrt wie Uchi-uke nach außen ab, meist in Kokutsu-dachi'],
              ['Gedan-nagashi-uke', 'läuft in Gegenrichtung zum Gedan-barai'],
            ])}
            <h4>Uchi – Schläge</h4>
            <p>Schläge holen ihre Kraft aus dem Schnappen des Ellbogens.</p>`,
        },
        {
          id: 'ki-geri', title: 'Fuß: Geri', minGrade: '8kyu',
          learn: () => `
            <h4>Welcher Fußteil trifft</h4>
            ${F.merkmale([
              ['Mae-geri', 'Fußballen'],
              ['Mawashi-geri', 'Fußballen'],
              ['Yoko-geri', 'Fußkante'],
              ['Ushiro-geri', 'Ferse'],
              ['Mae-geri-kekomi', 'Ferse oder Fußballen'],
              ['Kniestoß', 'das Knie – Fuß und Zehen sind zum Schienbein angezogen'],
            ])}`,
        },
      ],
    },
    {
      id: 'kumite', title: 'Kumite', kind: 'general', desc: 'Partnerformen und Prinzipien',
      lessons: [
        {
          id: 'ku-formen', title: 'Kumite-Formen', minGrade: '9kyu',
          learn: () => `
            <p>Die Formen in der Reihenfolge der DJKB-Prüfungen:</p>
            ${F.leiste([
              ['9.–7. Kyu', 'Gohon-Kumite', 'Fünfschritt-Kumite: 5 Angriffe fortlaufend, 5 Abwehren, dann Gegenangriff mit Kiai.'],
              ['7.–6. Kyu', 'Kihon-Ippon-Kumite', 'Einschritt-Grundkumite: ein angesagter Angriff, Abwehr und Konter (zum 5. und 4. Kyu nach Ermessen des Prüfers).'],
              ['5. Kyu – 1. Dan', 'Jiyu-Ippon-Kumite', 'Freies Einschritt-Kumite aus Chudan-Kamae; ab dem 2. Kyu mindestens 3 verschiedene Konter.'],
              ['1. Kyu', 'Okuri-Jiyu-Ippon-Kumite', 'Theorie: Jiyu-Ippon-Kumite mit Folgeangriff.'],
              ['ab 2. Dan', 'Jiyu-Kumite', 'Freier Kampf (alternativ Jiyu-Ippon je nach Alter).'],
              ['2. Dan', 'Happo-Kumite', 'Theorie: Kumite in acht Richtungen.'],
            ])}
            ${F.merkmale([['Kaeshi-Ippon-Kumite', 'Einschritt-Kumite mit Gegenangriff des Verteidigers und erneuter Abwehr.']])}
            ${grid(T('gohon-kumite', 'Gohon-Kumite'), T('kihon-ippon-kumite', 'Kihon-Ippon-Kumite'))}`,
        },
        {
          id: 'ku-prinzipien', title: 'Prinzipien im Kumite', minGrade: '6kyu',
          learn: () => `
            <p>Aus den Vorbemerkungen der DJKB-Prüfungsordnung:</p>
            ${F.leiste([
              ['9.–7. Kyu', 'Stufe I', 'Kihon in einfachen Vorwärts- und Rückwärtsbewegungen – der Anfänger konzentriert sich vor allem auf die richtige Stellung. Im Kumite zielgenau und mit korrekter Distanz – der Abwehrende blockt dicht vor seinem Körper kraftvoll.'],
              ['6.–4. Kyu', 'Stufe II', 'Hüftdrehung in der Abwehr und kraftvoller Konter; Abwehr und Konter aus der gleichen Stellung. Zum 6. Kyu Kihon-Ippon-, zum 5. und 4. Kyu Jiyu-Ippon-Kumite.'],
              ['3. Kyu – Dan', 'Stufe III', 'Konter aus einer <i>anderen</i> Stellung als die Abwehr – der Stellungswechsel verstärkt den Konter (Gewichtsverlagerung und Hüftdrehung).'],
            ])}
            ${F.karten([
              ['Kihon-Ippon-Kumite', 'Der Angreifer greift so an, als gäbe es nur eine Chance; der Verteidiger steht zunächst ruhig in <b>Shizentai</b> – das schult die psychische Stabilität.'],
              ['Jiyu-Ippon-Kumite', 'Es schult Distanz, Timing, schnelle Entscheidungen und das Überwinden eigener Unsicherheiten. Der Abwehrende darf den Abstand nicht vergrößern, sondern blockt bzw. weicht auf kurzer Distanz aus und kontert kraftvoll.'],
            ])}`,
        },
      ],
    },
  ];
  SK.generalUnits.forEach(SK.lazyLearn);
})();
