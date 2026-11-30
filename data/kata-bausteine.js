/* Zählung: Kata-Bausteine, Regeln und Abweichungen – nach „Karate-Do Kata Vol. 1“ (Hangetsu: Vol. 2).
   Darstellung und Fragen: js/kata-zaehlung.js. validate.html prüft jede Zahl gegen den Ablauf der Kata (seq).

   SK.bausteine – Folgen, die in mehreren Kata vorkommen, und wie das Buch sie dort zählt (nur noch für Quizfragen):
   spalten: die Schritte der Folge – name, tech (Muster, das zur Technik der Bewegung passen muss), hoehe (Höhe abfragen).
   zeilen:  kata, z (eine Zelle je Spalte), auch (dieselbe Folge noch einmal, um so viele Bewegungen verschoben).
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
      spalten: [
        { name: 'Kamae', tech: /Koshi-kamae/ },
        { name: 'Yoko-geri + Uraken', tech: /Uraken.*Yoko-geri-keage/ },
        { name: 'danach', tech: /Mae-enpi|Shuto Chudan-uke/ },
      ],
      zeilen: [
        { kata: 'heian-yondan', z: [5, 6, [7, 'Enpi']], auch: [3] },
        { kata: 'kanku-dai', z: [26, 27, [28, 'Enpi']], auch: [3] },
        { kata: 'kanku-dai', z: [10, 11, [12, 'Shuto-uke']], auch: [41] },
        { kata: 'heian-nidan', z: [0, 7, [8, 'Shuto-uke']] },
      ],
    },
    {
      id: 'mikazuki',
      titel: 'Kake-uke → Mikazuki-geri → Enpi',
      spalten: [
        { name: 'Kake-uke', tech: /Kake-uke/ },
        { name: 'Mikazuki-geri', tech: /Mikazuki-geri/ },
        { name: 'Enpi', tech: /Mae-enpi|Chudan-zuki/ },
      ],
      zeilen: [
        { kata: 'heian-godan', z: [14, 15, 16] },
        { kata: 'bassai-dai', z: [27, 'teil', 28] },
        { kata: 'hangetsu', z: [null, 39, [40, 'Zuki']] },
      ],
    },
    {
      id: 'mae-geri',
      titel: 'Kakiwake-uke → Mae-geri → Zuki',
      maeGeri: true,
      spalten: [
        { name: 'Kakiwake-uke', tech: /Kakiwake-uke/ },
        { name: 'Mae-geri', tech: /Mae-geri/, hoehe: true },
        { name: 'Zuki', tech: /-zuki/ },
      ],
      zeilen: [
        { kata: 'heian-yondan', z: [14, 15, { n: [16, 17], cap: '2 Zuki' }], auch: [4] },
        { kata: 'jion', z: [2, 3, { n: [4, 5, 6], cap: '3 Zuki' }], auch: [5] },
      ],
    },
    {
      id: 'tekki-jion',
      titel: 'Abwehr → Uraken mit Unterarm vor der Brust',
      spalten: [
        { name: 'Uraken davor', tech: /Uraken Jodan-uchi/ },
        { name: 'Abwehr', tech: /Uchi-nagashi-uke|Tsuki-uke/ },
        { name: 'Uraken + Suihei-kamae', tech: /Uraken Jodan-uchi \+ .*Suihei-kamae/ },
      ],
      zeilen: [
        { kata: 'tekki-shodan', z: [null, 'teil', 9], auch: [14] },
        { kata: 'jion', z: [35, 36, 37] },
      ],
    },
    {
      id: 'manji-heisoku',
      titel: 'Manji-uke → Füße schließen',
      spalten: [
        { name: 'Nagashi-uke + Shuto-uchikomi', tech: /Nagashi-uke/ },
        { name: 'Manji-uke', tech: /Jodan Uchi-uke \+ .*Gedan-uke/ },
        { name: 'Füße schließen', tech: /Heisoku-dachi/ },
      ],
      zeilen: [
        { kata: 'heian-godan', z: ['teil', [21, 'im Kokutsu-dachi'], [22, 'Oberkörper bleibt']] },
        { kata: 'bassai-dai', z: ['teil', [25, 'endet im Heisoku-dachi'], 'mit'] },
      ],
    },
  ];

  // Lektion „So zählt das Buch“ (Wissen › Kata › Zählung): die Regeln, die in allen Kata gelten, mit je einem Beispiel
  // ([Kata, Zellen wie oben, Hinweis]). Wo eine Kata abweicht, steht in SK.abweichungen (Kata-Trainer, nicht unter Wissen).
  SK.zaehlRegeln = [
    { id: 'kime', titel: 'Eine Technik mit Kime = eine Zahl.', text: 'Jeder Zuki einer Folge zählt einzeln, ebenso eine Abwehr vor dem Gegenangriff.', bsp: ['heian-yondan', [16, 17], 'Ren-zuki'] },
    { id: 'gleich', titel: 'Gleichzeitig = eine Zahl.', text: 'Yoko-geri + Uraken, Nidan-geri + Uraken, zwei Arme zugleich.', bsp: ['heian-yondan', [6], 'Yoko-geri und Uraken'] },
    { id: 'tritt', titel: 'Tritt und Landung = zwei Zahlen.', text: 'Auch beim Mikazuki-geri: Tritt in die Hand, dann Enpi bei der Landung.', bsp: ['heian-nidan', [17, 18], 'Mae-geri, dann Zuki'] },
    { id: 'halt', titel: 'Halt = eine Zahl.', text: 'Auch ohne Technik: Kamae vor dem Tritt (Fäuste an der Hüfte, Knie hoch), Blickwechsel, langsamer Kreuzschritt, langsames Füße-Schließen.', bsp: ['heian-yondan', [5, 6, 7], 'Kamae, Yoko-geri, Enpi bei der Landung'] },
    { id: 'ausholen', titel: 'Ausholen ohne Halt = keine Zahl.', text: 'Im Buch „Teil 1“ oder „zuvor“ der nächsten Bewegung.', bsp: ['heian-yondan', ['teil', 11], 'Shuto-barai vor dem Jodan-uke'],
      falle: { text: 'Dieselbe Technik zählt nur, wenn sie für sich steht: der Sukui-uke in Bassai Dai 6 holt nur zum Soto-uke aus (ohne Zahl), in 38 und 39 ist er die Abwehr selbst (mit Zahl).', bsp: ['bassai-dai', ['teil', 6, 38, 39], 'Sukui-uke'] } },
    { id: 'sprung', titel: 'Beim Sprung zählt die Landung.', text: 'Der Sprung selbst hat keine eigene Zahl.', bsp: ['heian-godan', [19], 'Sprung in den Kosa-dachi mit Kosa-uke'] },
    { id: 'mae-geri', titel: 'Mae-geri ist Chudan.' },
  ];

  /* Abweichungen von den Regeln (Kata-Trainer: Schild in der Kata-Liste, Karte „Abweichungen“, roter Punkt im Raster).
     Höchstens eine je Bewegung. n: Bewegungen; vor: der abweichende Schritt steht ohne eigene Zahl vor der Bewegung;
     regel: Kennung(en) in SK.zaehlRegeln; vgl: wie es eine verwandte Kata nach der Regel zählt.
     Mae-geri Jodan rechnet js/kata-zaehlung.js aus dem Ablauf (seq) dazu. */
  SK.abweichungen = [
    { kata: 'heian-nidan', n: [7], vor: true, regel: 'halt', text: 'Kamae vor dem Yoko-geri ohne eigene Zahl – gehört zur 7', vgl: 'Heian Yondan und Kanku Dai geben ihr eine eigene Zahl.' },
    { kata: 'heian-godan', n: [21, 23], vor: true, regel: 'kime', text: 'Nagashi-uke + Shuto-uchikomi davor ohne eigene Zahl – gehört zum Manji-uke', vgl: 'Kanku Dai gibt ihm eine eigene Zahl (19, 24).' },
    { kata: 'tekki-shodan', n: [9, 23], vor: true, regel: 'kime', text: 'Abwehr davor ohne eigene Zahl – gehört zum Uraken', vgl: 'Jion gibt der Abwehr eine eigene Zahl (36).' },
    { kata: 'bassai-dai', n: [25], regel: ['kime', 'halt'], text: 'Nagashi-uke, Manji-uke und Füße schließen zusammen eine Zahl', vgl: 'Nach den Regeln wären es drei; Heian Godan zählt Manji-uke und Füße schließen getrennt (21, 22).' },
    { kata: 'bassai-dai', n: [28], vor: true, regel: 'tritt', text: 'Mikazuki-geri ohne eigene Zahl – gehört zur 28', vgl: 'Heian Godan und Hangetsu geben ihm eine eigene Zahl (15, 39).' },
  ];
})();
