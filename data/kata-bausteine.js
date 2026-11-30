/* Kata-Bausteine: Folgen, die in mehreren Kata vorkommen, und wie „Karate-Do Kata Vol. 1“ (Hangetsu: Vol. 2) sie dort zählt.
   Darstellung und Fragen: js/kata-zaehlung.js. validate.html prüft jede Zahl gegen den Ablauf der Kata (seq).

   spalten: die Schritte der Folge – name, note (kleine Zeile), tech (Muster, das zur Technik der Bewegung passen muss),
            hoehe (Höhe aus dem Text zeigen), bild: [Kata, Bewegung, Bild der Momentaufnahme, Blickwinkel] (nur freigegebene
            Kata-Figuren; Blickwinkel in Grad, ohne Angabe schräg von vorn, 70 = von der Seite).
   zeilen:  kata, z (eine Zelle je Spalte), auch (dieselbe Folge noch einmal, um so viele Bewegungen verschoben),
            ausnahme (von Hand; sonst: zählt eine Spalte anders als die Mehrheit).
   Zellen:  Zahl = eigene Zahl; [Zahl, Hinweis] oder { n: [Zahlen], cap } = mit Hinweis bzw. mehrere Zahlen;
            'teil' = keine eigene Zahl, im Buch als „Teil 1“ / „zuvor“ der nächsten Bewegung genannt;
            0 = keine eigene Zahl, gehört zur nächsten Zahl (im Buch nicht eigens genannt);
            'mit' = keine eigene Zahl, gehört zur vorigen Zahl (Stand bzw. Technik der vorigen Bewegung);
            null = kommt in dieser Kata nicht vor. */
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
      id: 'tekki-jion',
      titel: 'Abwehr → Uraken mit Unterarm vor der Brust',
      kurz: 'Tekki Shodan 9 und Jion 36',
      spalten: [
        { name: 'Uraken davor', tech: /Uraken Jodan-uchi/ },
        { name: 'Abwehr', note: 'Tekki: Haiwan-Nagashi-uke + Gedan-uke; Jion: Tsuki-uke', tech: /Uchi-nagashi-uke|Tsuki-uke/, bild: ['tekki-shodan', 9, 'Zwischenbild 4'] },
        { name: 'Uraken + Suihei-kamae', note: 'Unterarm waagerecht vor der Brust', tech: /Uraken Jodan-uchi \+ .*Suihei-kamae/, bild: ['tekki-shodan', 9] },
      ],
      zeilen: [
        { kata: 'tekki-shodan', z: [null, 'teil', 9], auch: [14], ausnahme: true },
        { kata: 'jion', z: [35, 36, 37] },
      ],
      merk: 'Tekki Shodan: Abwehr und Uraken sind zusammen eine Zahl (9, 23). Jion: die Abwehr hat eine eigene Zahl (36), der Uraken die nächste (37) – und davor steht noch ein einzelner Uraken (35). Das Buch nennt Jion 36 eine Variante von Tekki Shodan 23.',
    },
    {
      id: 'manji-heisoku',
      titel: 'Manji-uke → Füße schließen',
      kurz: 'Manji-uke und Heisoku-dachi',
      pill: 'Zählung',
      spalten: [
        { name: 'Nagashi-uke + Shuto-uchikomi', note: 'Ashi-zenkutsu, „Teil 1“', tech: /Nagashi-uke/, bild: ['heian-godan', 21, 'Teil 1'] },
        { name: 'Manji-uke', note: 'Jodan- und Gedan-uke', tech: /Jodan Uchi-uke \+ .*Gedan-uke/, bild: ['heian-godan', 21] },
        { name: 'Füße schließen', note: 'Heisoku-dachi, langsam', tech: /Heisoku-dachi/, bild: ['heian-godan', 22] },
      ],
      zeilen: [
        { kata: 'heian-godan', z: ['teil', [21, 'im Kokutsu-dachi'], [22, 'Oberkörper bleibt']] },
        { kata: 'bassai-dai', z: ['teil', [25, 'endet im Heisoku-dachi'], 'mit'] },
      ],
      merk: 'Heian Godan: Manji-uke im Kokutsu-dachi (21), dann langsam die Füße schließen mit eigener Zahl (22). Bassai Dai: der Manji-uke endet langsam gleich im Heisoku-dachi – alles ist die 25.',
    },
  ];

  // Lektion „So zählt das Buch“: Regeln mit je einem Beispiel ([Kata, Zellen wie oben, Hinweis])
  SK.zaehlRegeln = [
    { titel: 'Eine Technik mit Kime = eine Zahl.', text: 'Jeder Zuki einer Folge zählt einzeln.', bsp: ['heian-yondan', [16, 17], 'Ren-zuki'] },
    { titel: 'Gleichzeitig = eine Zahl.', text: 'Yoko-geri + Uraken, Nidan-geri + Uraken, zwei Arme zugleich.', bsp: ['heian-yondan', [6], 'Yoko-geri und Uraken'] },
    { titel: 'Tritt und Landung = zwei Zahlen.', bsp: ['heian-nidan', [17, 18], 'Mae-geri, dann Zuki'] },
    { titel: 'Kamae mit Halt = eine Zahl.', text: 'Fäuste an der Hüfte mit Knie hoch, Blickwechsel, langsame Vorbereitung.', bsp: ['heian-yondan', [5], 'Kamae vor dem Yoko-geri'] },
    { titel: 'Ausholen ohne Halt = keine Zahl.', text: 'Im Buch „Teil 1“ oder „zuvor“ der nächsten Bewegung.', bsp: ['heian-yondan', ['teil', 11], 'Shuto-barai vor dem Jodan-uke'],
      falle: { text: 'Dieselbe Technik zählt nur, wenn sie für sich steht: der Sukui-uke in Bassai Dai 6 holt nur zum Soto-uke aus (ohne Zahl), in 38 und 39 ist er die Abwehr selbst (mit Zahl).', bsp: ['bassai-dai', ['teil', 6, 38, 39], 'Sukui-uke'] } },
    { titel: 'Mae-geri ist Chudan.', text: 'Die Höhe des Mae-geri steht im Buch bei jeder Bewegung.' },
  ];

  // Ausnahmen von den Regeln (regel: Nummer in SK.zaehlRegeln, baustein: Lektion dazu)
  SK.zaehlAusnahmen = [
    { wo: 'Heian Nidan 7', text: 'Kamae ohne eigene Zahl', regel: 4, baustein: 'yoko-geri' },
    { wo: 'Bassai Dai 28', text: 'Mikazuki-geri ohne eigene Zahl', regel: 3, baustein: 'mikazuki' },
    { wo: 'Heian Godan 21, 23 · Bassai Dai 25', text: 'Nagashi-uke + Uchikomi ohne eigene Zahl – in Kanku Dai mit Zahl (19, 24)' },
    { wo: 'Tekki Shodan 9, 23', text: 'Abwehr („Teil 1“) und Uraken zusammen eine Zahl – in Jion zwei (36, 37)', regel: 1, baustein: 'tekki-jion' },
    { wo: 'Bassai Dai 25', text: 'Manji-uke und Füße schließen zusammen eine Zahl – in Heian Godan zwei (21, 22)', baustein: 'manji-heisoku' },
    { wo: 'Heian Yondan · Kanku Dai', text: 'Mae-geri Jodan', regel: 6, baustein: 'mae-geri' },
    { wo: 'Tekki Shodan', text: 'Auch ein reiner Blickwechsel hat eine eigene Zahl (1, 10, 12, 24, 26)' },
    { wo: 'Tekki Shodan 7, 21 · Hangetsu 27, 33', text: 'Der langsame Kreuzschritt hat eine eigene Zahl' },
  ];
})();
