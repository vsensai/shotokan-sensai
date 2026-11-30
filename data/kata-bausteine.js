/* Kata-Bausteine: Folgen, die in mehreren Kata vorkommen, und wie „Karate-Do Kata Vol. 1“ (Hangetsu: Vol. 2) sie dort zählt.
   Darstellung und Fragen: js/kata-zaehlung.js. validate.html prüft jede Zahl gegen den Ablauf der Kata (seq).

   spalten: die Schritte der Folge – name, note (kleine Zeile), tech (Muster, das zur Technik der Bewegung passen muss),
            hoehe (Höhe aus dem Text zeigen), bild: [Kata, Bewegung, Bild der Momentaufnahme, Blickwinkel] (nur freigegebene
            Kata-Figuren; Blickwinkel in Grad, ohne Angabe schräg von vorn, 70 = von der Seite).
   zeilen:  kata, z (eine Zelle je Spalte), auch (dieselbe Folge noch einmal, um so viele Bewegungen verschoben),
            ausnahme (von Hand; sonst: zählt eine Spalte anders als die Mehrheit).
   Zellen:  Zahl = eigene Zahl; [Zahl, Hinweis] oder { n: [Zahlen], cap } = mit Hinweis bzw. mehrere Zahlen;
            'teil' = keine eigene Zahl, im Buch als „Teil 1“ / „zuvor“ der nächsten Bewegung genannt;
            0 = keine eigene Zahl, im Buch gar nicht eigens genannt; null = kommt in dieser Kata nicht vor. */
(function () {
  'use strict';

  SK.bausteine = [
    {
      id: 'yoko-geri',
      titel: 'Kamae → Yoko-geri + Uraken',
      kurz: 'Yoko-geri',
      spalten: [
        { name: 'Kamae', note: 'Fäuste an der Hüfte, Knie hoch', tech: /Koshi-kamae/, bild: ['heian-yondan', 5] },
        { name: 'Yoko-geri + Uraken', tech: /Uraken.*Yoko-geri-keage/, bild: ['heian-yondan', 6, 'Tritt'] },
        { name: 'danach', tech: /Mae-enpi|Shuto Chudan-uke/, bild: ['heian-yondan', 7] },
      ],
      zeilen: [
        { kata: 'heian-yondan', z: [5, 6, [7, 'Enpi']], auch: [3] },
        { kata: 'kanku-dai', z: [26, 27, [28, 'Enpi']], auch: [3] },
        { kata: 'kanku-dai', z: [10, 11, [12, 'Shuto-uke']], auch: [41] },
        { kata: 'heian-nidan', z: [0, 7, [8, 'Shuto-uke']] },
      ],
      merk: 'Die Kamae hat eine eigene Zahl – nur in Heian Nidan nicht: dort sind Kamae und Tritt zusammen die 7.',
    },
    {
      id: 'mikazuki',
      titel: 'Kake-uke → Mikazuki-geri → Enpi',
      kurz: 'Mikazuki-geri',
      spalten: [
        { name: 'Kake-uke', note: 'langsam', tech: /Kake-uke/, bild: ['heian-godan', 14] },
        { name: 'Mikazuki-geri', note: 'in die Hand', tech: /Mikazuki-geri/, bild: ['heian-godan', 15] },
        { name: 'Enpi', note: 'Kiba-dachi', tech: /Mae-enpi|Chudan-zuki/, bild: ['heian-godan', 16] },
      ],
      zeilen: [
        { kata: 'heian-godan', z: [14, 15, 16] },
        { kata: 'bassai-dai', z: [27, 'teil', 28] },
        { kata: 'hangetsu', z: [null, 39, [40, 'Zuki']] },
      ],
      merk: 'Bassai Dai „verschluckt“ den Mikazuki-geri – Tritt und Enpi sind dort zusammen die 28.',
    },
    {
      id: 'mae-geri',
      titel: 'Kakiwake-uke → Mae-geri → Zuki',
      kurz: 'Mae-geri',
      pill: 'Höhe',
      maeGeri: true,
      spalten: [
        { name: 'Kakiwake-uke', tech: /Kakiwake-uke/, bild: ['heian-yondan', 14] },
        { name: 'Mae-geri', tech: /Mae-geri/, hoehe: true, bild: ['heian-yondan', 15, 'Tritt', 70] },
        { name: 'Zuki', tech: /-zuki/, bild: ['heian-yondan', 16] },
      ],
      zeilen: [
        { kata: 'heian-yondan', z: [14, 15, { n: [16, 17], cap: '2 Zuki' }], auch: [4], ausnahme: true },
        { kata: 'jion', z: [2, 3, { n: [4, 5, 6], cap: '3 Zuki' }], auch: [5] },
      ],
      merk: 'Heian Yondan: hoch treten, zweimal stoßen. Jion: mittel treten, dreimal stoßen.',
    },
    {
      id: 'manji-uke',
      titel: 'Nagashi-uke + Uchikomi ↔ Manji-uke',
      kurz: 'Manji-uke',
      pill: 'Reihenfolge',
      vergleich: [[0, 2], [1]],
      spalten: [
        { name: 'Nagashi-uke + Shuto-uchikomi', note: 'Ashi-zenkutsu', tech: /Nagashi-uke/, bild: ['heian-godan', 21, 'Teil 1'] },
        { name: 'Manji-uke', note: 'Jodan- und Gedan-uke', tech: /Jodan Uchi-uke \+ .*Gedan-uke/, bild: ['heian-godan', 21] },
        { name: 'Nagashi-uke + Shuto-uchikomi', note: 'Ashi-zenkutsu', tech: /Nagashi-uke/, bild: ['heian-godan', 21, 'Teil 1'] },
      ],
      zeilen: [
        { kata: 'heian-godan', z: ['teil', 21, null], auch: [2] },
        { kata: 'bassai-dai', z: ['teil', 25, null] },
        { kata: 'kanku-dai', z: [null, 18, 19], auch: [5], ausnahme: true },
      ],
      merk: 'Heian Godan und Bassai Dai: erst Nagashi-uke ohne eigene Zahl, dann Manji-uke. Kanku Dai umgekehrt: erst Manji-uke, dann Nagashi-uke mit eigener Zahl.',
    },
    {
      id: 'shuto-barai',
      titel: 'Shuto-barai → Jodan-uke + Shuto-uchi → Mae-geri',
      kurz: 'Jodan-uke + Shuto-uchi',
      spalten: [
        { name: 'Shuto-barai', note: 'Gedan, zum Ausholen', tech: /Shuto (Koho )?Gedan-barai/, bild: ['heian-yondan', 11, 'Ausholen'] },
        { name: 'Jodan-uke + Shuto-uchi', tech: /Jodan-uke \+ .*Shuto Jodan Soto-mawashi-uchi/, bild: ['heian-yondan', 11] },
        { name: 'Mae-geri', tech: /Mae-geri/, hoehe: true, bild: ['heian-yondan', 12, 'Tritt', 70] },
        { name: 'danach', tech: /Uraken|Jodan Uchi-uke/, bild: ['heian-yondan', 13] },
      ],
      zeilen: [
        { kata: 'heian-yondan', z: ['teil', 11, 12, [13, 'Uraken']] },
        { kata: 'kanku-dai', z: ['teil', 36, 37, [38, 'Uraken']] },
        { kata: 'kanku-dai', z: ['teil', 16, 17, [18, 'Manji-uke']] },
        { kata: 'kanku-dai', z: [null, 21, 22, [23, 'Manji-uke']] },
      ],
      merk: 'Der Shuto-barai davor hat nie eine eigene Zahl, der Mae-geri danach ist hier immer Jodan.',
    },
  ];

  // Lektion „So zählt das Buch“: Regeln mit je einem Beispiel ([Kata, Zellen wie oben, Hinweis])
  SK.zaehlRegeln = [
    { titel: 'Eine Technik mit Kime = eine Zahl.', text: 'Jeder Zuki einer Folge zählt einzeln.', bsp: ['heian-yondan', [16, 17], 'Ren-zuki'] },
    { titel: 'Gleichzeitig = eine Zahl.', text: 'Yoko-geri + Uraken, Nidan-geri + Uraken, zwei Arme zugleich.', bsp: ['heian-yondan', [6], 'Yoko-geri und Uraken'] },
    { titel: 'Tritt und Landung = zwei Zahlen.', bsp: ['heian-nidan', [17, 18], 'Mae-geri, dann Zuki'] },
    { titel: 'Kamae mit Halt = eine Zahl.', text: 'Fäuste an der Hüfte mit Knie hoch, Blickwechsel, langsame Vorbereitung.', bsp: ['heian-yondan', [5], 'Kamae vor dem Yoko-geri'] },
    { titel: 'Ausholen ohne Halt = keine Zahl.', text: 'Im Buch „Teil 1“ oder „zuvor“ der nächsten Bewegung.', bsp: ['heian-yondan', ['teil', 11], 'Shuto-barai vor dem Jodan-uke'] },
    { titel: 'Mae-geri ist Chudan.', text: 'Die Höhe des Mae-geri steht im Buch bei jeder Bewegung.' },
  ];

  // Ausnahmen von den Regeln (regel: Nummer in SK.zaehlRegeln, baustein: Lektion dazu)
  SK.zaehlAusnahmen = [
    { wo: 'Heian Nidan 7', text: 'Kamae ohne eigene Zahl', regel: 4, baustein: 'yoko-geri' },
    { wo: 'Bassai Dai 28', text: 'Mikazuki-geri ohne eigene Zahl', regel: 3, baustein: 'mikazuki' },
    { wo: 'Heian Godan 21, 23 · Bassai Dai 25', text: 'Nagashi-uke + Uchikomi ohne eigene Zahl – in Kanku Dai mit Zahl (19, 24)', baustein: 'manji-uke' },
    { wo: 'Heian Yondan · Kanku Dai', text: 'Mae-geri Jodan', regel: 6, baustein: 'mae-geri' },
    { wo: 'Tekki Shodan', text: 'Auch reine Blickwechsel (1, 10, 12, 24, 26) und der langsame Kreuzschritt (7, 21) haben eine eigene Zahl' },
  ];
})();
