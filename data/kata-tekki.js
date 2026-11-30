/* Kata-Daten Tekki Shodan. Einzige Quelle: Karate-Do Kata Vol. 1 (JKA). */
(function () {
  'use strict';
  const P = (n) => SK.bookSrc(n);

  SK.kata['tekki-shodan'] = {
    id: 'tekki-shodan', name: 'Tekki Shodan', moves: 29, kiai: [15, 29], firstPage: 66,
    // Kata-Ansage: Bodenkarte nach der Fußskizze im Buch (vermessen mit tools/kata-pdf/embusen.py).
    // f = [linker Fuß, rechter Fuß] mit [x, y, Zehenrichtung (0 = vorne, im Uhrzeigersinn), Gewicht]; body = Körperrichtung,
    // look = Blick, falls zur Seite; turn = Drehung in Grad (negativ = links herum); h = Fußarbeit.
    ansage: {
      kana: 'てっき しょだん',
      page: 77,
      lines: [[-1, 0, 1, 0]],
      rei: { f: [[-0.06, 0, 330, 0.5], [0.04, 0, 30, 0.5]], body: 0, h: 'Verbeugung, Fersen zusammen' },
      yoi: { f: [[-0.09, 0.02, 0, 0.5], [0.03, 0.02, 0, 0.5]], body: 0, h: 'Füße geschlossen (Heisoku-dachi)' },
      moves: [
        { f: [[0.17, 0.02, 0, 0.1], [0.03, 0.02, 9, 0.9]], body: 0, look: 90, h: 'Blick nach rechts, linker Fuß kreuzt vor dem rechten nach rechts' },
        { f: [[0.11, 0.03, 359, 0.5], [0.82, 0.02, 4, 0.5]], body: 0, look: 90, h: 'Rechter Fuß stampft nach rechts (Fumikomi) – Kiba-dachi' },
        { f: [[0.21, 0.02, 356, 0.5], [0.82, 0.03, 4, 0.5]], body: 0, look: 90, h: 'Stand bleibt' },
        { f: [[0.21, 0.03, 356, 0.5], [0.7, 0.03, 8, 0.5]], body: 0, look: 270, h: 'Stand bleibt, Blick nach links' },
        { f: [[0.16, 0.02, 353, 0.5], [0.82, 0.03, 5, 0.5]], body: 0, look: 270, h: 'Stand bleibt' },
        { f: [[0.14, 0.03, 351, 0.5], [0.8, 0.03, 7, 0.5]], body: 0, look: 270, h: 'Stand bleibt' },
        { f: [[0.08, 0.04, 5, 0.9], [-0.06, 0.04, 355, 0.1]], body: 0, look: 270, h: 'Langsam: rechter Fuß kreuzt vor dem linken nach links' },
        { f: [[-0.73, 0.02, 354, 0.5], [0.01, 0.03, 2, 0.5]], body: 0, h: 'Linker Fuß stampft nach links (Fumikomi) – Kiba-dachi, Blick nach vorne' },
        { f: [[-0.78, 0.02, 357, 0.5], [0.03, 0.03, 6, 0.5]], body: 0, h: 'Stand bleibt' },
        { f: [[-0.73, 0.01, 354, 0.5], [0.04, 0.01, 6, 0.5]], body: 0, look: 270, h: 'Stand bleibt, Blick nach links' },
        { f: [[-0.75, 0.02, 357, 0.5], [-0.03, 0.01, 8, 0.5]], body: 0, look: 270, via: [0, -0.5, 0.06, 60], h: 'Linker Fuß hebt nach innen hoch (Namigaeshi) und setzt wieder ab' },
        { f: [[-0.78, 0.01, 353, 0.5], [-0.03, 0.03, 4, 0.5]], body: 0, look: 90, h: 'Stand bleibt, Blick nach rechts' },
        { f: [[-0.71, 0.02, 352, 0.5], [0.03, 0.02, 3, 0.5]], body: 0, look: 90, via: [1, -0.22, 0.06, 300], h: 'Rechter Fuß hebt nach innen hoch (Namigaeshi) und setzt wieder ab' },
        { f: [[-0.69, 0.02, 352, 0.5], [0.07, 0.03, 7, 0.5]], body: 0, look: 270, h: 'Stand bleibt, Blick nach links' },
        { f: [[-0.71, 0.03, 354, 0.5], [0.05, 0.03, 5, 0.5]], body: 0, look: 270, h: 'Stand bleibt – Kiai' },
        { f: [[-0.71, 0.02, 355, 0.5], [0.03, 0.03, 3, 0.5]], body: 0, look: 270, h: 'Langsam: Stand bleibt' },
        { f: [[-0.61, 0.03, 351, 0.5], [0.13, 0.04, 4, 0.5]], body: 0, look: 270, h: 'Stand bleibt' },
        { f: [[-0.59, 0.03, 353, 0.5], [0.16, 0.04, 7, 0.5]], body: 0, look: 90, h: 'Stand bleibt, Blick nach rechts' },
        { f: [[-0.62, 0.03, 355, 0.5], [0.13, 0.03, 6, 0.5]], body: 0, look: 90, h: 'Stand bleibt' },
        { f: [[-0.63, 0.02, 352, 0.5], [0.11, 0.03, 2, 0.5]], body: 0, look: 90, h: 'Stand bleibt' },
        { f: [[0.05, 0.04, 5, 0.1], [-0.07, 0.04, 355, 0.9]], body: 0, look: 90, h: 'Langsam: linker Fuß kreuzt vor dem rechten nach rechts' },
        { f: [[0.14, 0.02, 353, 0.5], [0.88, 0.02, 5, 0.5]], body: 0, h: 'Rechter Fuß stampft nach rechts (Fumikomi) – Kiba-dachi, Blick nach vorne' },
        { f: [[0.19, 0.02, 352, 0.5], [0.89, 0.03, 4, 0.5]], body: 0, h: 'Stand bleibt' },
        { f: [[0.24, 0.02, 353, 0.5], [0.9, 0.03, 8, 0.5]], body: 0, look: 90, h: 'Stand bleibt, Blick nach rechts' },
        { f: [[0.14, 0.02, 355, 0.5], [0.87, 0.03, 7, 0.5]], body: 0, look: 90, via: [1, 0.62, 0.06, 300], h: 'Rechter Fuß hebt nach innen hoch (Namigaeshi) und setzt wieder ab' },
        { f: [[0.16, 0.02, 352, 0.5], [0.88, 0.02, 6, 0.5]], body: 0, look: 270, h: 'Stand bleibt, Blick nach links' },
        { f: [[0.21, 0.02, 356, 0.5], [0.93, 0.01, 7, 0.5]], body: 0, look: 270, via: [0, 0.41, 0.06, 60], h: 'Linker Fuß hebt nach innen hoch (Namigaeshi) und setzt wieder ab' },
        { f: [[0.22, 0.01, 353, 0.5], [0.93, 0.01, 5, 0.5]], body: 0, look: 90, h: 'Stand bleibt, Blick nach rechts' },
        { f: [[0.11, 0.01, 354, 0.5], [0.92, 0, 6, 0.5]], body: 0, look: 90, h: 'Stand bleibt – Kiai' },
      ],
      // Naore und Ende: Die Skizze zeichnet sie am Start, der linke Fuß bleibt aber laut Text stehen – wie nach dem ersten
      // Kreuzschritt endet die Kata etwas rechts vom Start, dort auch die Verbeugung (sonst sprängen beide Füße zum Rei).
      naore: { f: [[0.16, 0.03, 357, 0.5], [0.27, 0.02, 6, 0.5]], body: 0, h: 'Linker Fuß bleibt, rechter Fuß zieht neben den linken zurück' },
      end: { f: [[0.16, -0.01, 330, 0.5], [0.27, -0.01, 30, 0.5]], body: 0, h: 'Verbeugung, Ende der Kata' },
    },
    yoi: 'Heisoku-dachi, linke Handfläche auf dem Rücken der rechten Hand vor dem Unterbauch',
    naore: 'Der linke Fuß bleibt, der rechte Fuß geht neben den linken zurück in die Yoi-Position.',
    continuous: [],
    slow: [7, 16, 21],
    seq: [
      [1, 'Hidari Ashi-mae Kosa', 'Kao Migi-muki (Blick nach rechts)', 66, 'linker Fuß kreuzt vor dem rechten'],
      [2, 'Kiba-dachi', 'Migi Tekubi Migi Sokumen Chudan Kake-uke', 67, 'Migi Ashi Fumikomi'],
      [3, 'Kiba-dachi', 'Migi Sokumen Hidari Mae-enpi (Usho Hidari Hiji-ate)', 67],
      [4, 'Kiba-dachi', 'Kao Hidari-muki Ryoken Migi Koshi-kamae', 67],
      [5, 'Kiba-dachi', 'Hidari Sokumen Hidari Gedan-barai', 68],
      [6, 'Kiba-dachi', 'Uken Kagi-zuki', 68],
      [7, 'Migi Ashi-mae Kosa', 'Rechter Fuß kreuzt langsam vor dem linken', 68],
      [8, 'Kiba-dachi', 'Migi Chudan Uchi-uke', 69, 'Hidari Ashi Fumikomi, Kao Shomen-muki'],
      [9, 'Kiba-dachi', 'Hidari Uraken Jodan-uchi + Migi Zenwan Mune-mae Suihei-kamae', 69, 'Teil 1: Hidari Haiwan Jodan Uchi-nagashi-uke + Migi Gedan-uke'],
      [10, 'Kiba-dachi', 'Kao Hidari-muki (Blick nach links)', 70],
      [11, 'Kiba-dachi', 'Hidari Zenwan Hidari Sokumen Chudan-uke', 70, 'Hidari Ashi Namigaeshi'],
      [12, 'Kiba-dachi', 'Kao Migi-muki (Blick nach rechts)', 70],
      [13, 'Kiba-dachi', 'Hidari Zenwan Migi Sokumen Chudan-uke', 71, 'Migi Ashi Namigaeshi'],
      [14, 'Kiba-dachi', 'Kao Hidari-muki Ryoken Migi Koshi-kamae', 71],
      [15, 'Kiba-dachi', 'Saken Hidari Sokumen Chudan-zuki + Uken Kagi-zuki', 72],
      [16, 'Kiba-dachi', 'Hidari Tekubi Hidari Sokumen Chudan Kake-uke', 72],
      [17, 'Kiba-dachi', 'Hidari Sokumen Migi Mae-enpi (Sasho Migi Hiji-ate)', 73],
      [18, 'Kiba-dachi', 'Kao Migi-muki Ryoken Hidari Koshi-kamae', 73],
      [19, 'Kiba-dachi', 'Migi Sokumen Migi Gedan-barai', 73],
      [20, 'Kiba-dachi', 'Saken Kagi-zuki', 74],
      [21, 'Hidari Ashi-mae Kosa', 'Linker Fuß kreuzt langsam vor dem rechten', 74],
      [22, 'Kiba-dachi', 'Hidari Chudan Uchi-uke', 74, 'Migi Ashi Fumikomi, Kao Shomen-muki'],
      [23, 'Kiba-dachi', 'Migi Uraken Jodan-uchi + Hidari Zenwan Mune-mae Suihei-kamae', 75, 'Teil 1: Migi Haiwan Jodan Uchi-nagashi-uke + Hidari Gedan-uke'],
      [24, 'Kiba-dachi', 'Kao Migi-muki (Blick nach rechts)', 75],
      [25, 'Kiba-dachi', 'Migi Zenwan Migi Sokumen Chudan-uke', 75, 'Migi Ashi Namigaeshi'],
      [26, 'Kiba-dachi', 'Kao Hidari-muki (Blick nach links)', 76],
      [27, 'Kiba-dachi', 'Migi Zenwan Hidari Sokumen Chudan-uke', 76, 'Hidari Ashi Namigaeshi'],
      [28, 'Kiba-dachi', 'Kao Migi-muki Ryoken Hidari Koshi-kamae', 76],
      [29, 'Kiba-dachi', 'Uken Migi Sokumen Chudan-zuki + Saken Kagi-zuki', 76],
    ],
    // Hinweise des Buches je Bewegung – nur aus „Karate-Do Kata“ der JKA (Band 1, Hangetsu Band 2): Anmerkungen (Note, Point,
    // Meaning/Reference Point) und Angaben des Fließtextes, in eigenen Worten; was das Buch nach Kyohan, Best Karate oder
    // Funakoshi zitiert, steht mit dieser Quelle. [Bewegung(en), Text] – 'kata' gilt für die ganze Kata (📖 und Liste im Trainer).
    buch: [
      ['kata', 'Tekki hieß früher <b>Naihanchi</b>. Die Kata ist durch ihren Stand geprägt: die Oberschenkelinnenseiten spannen wie beim Reiten, beide Füße drücken von der Außenkante der Sohle nach innen – daher der Name Tekki (nach Karate-Do Kyohan).'],
      [1, 'Der Oberkörper bleibt, der Blick geht nach rechts; die Hüfte absenken und den linken Fuß sanft über den rechten kreuzen, alle Zehen auf einer Linie.'],
      [2, 'Hände und Füße gemeinsam, groß und kräftig. Mit dem Gefühl, einen Angriff von rechts mit dem Handgelenk abzuhaken (nach Karate-Do Kyohan). Variante: mit dem Handrücken (<b>Haishu</b> – offene Hand, vier gestreckte Finger, gebeugter Daumen) auf den Solarplexus schlagen.'],
      [[3, 17], 'Mit großer Kraft schlagen: die Handfläche trifft den Ellbogen mit dem Gefühl, den Gegner zu greifen und heranzuziehen.'],
      [[4, 14, 18, 28], 'Fäuste und Blick scharf wechseln.'],
      [[5, 19], 'Der andere Ellbogen ist gespannt; mit dem Unterarm abwehren und zugleich schlagen. Die Faust beginnt die Gedan-Abwehr vor der Gegenschulter (nach Karate-Do Kyohan).'],
      [[6, 20], '<b>Kagi-zuki</b>: die Faust mit einer Drehung scharf hochziehen; Armunterseite, Ellbogen und Handgelenke fest. Der Unterarm liegt vor dem Solarplexus, parallel zur Brust und etwa zwei Fäuste entfernt – wie im Mizunagare-no-kamae.'],
      [[7, 21], 'Langsam und verstohlen.'],
      [[8, 22], 'Blick, Abwehr und Stampfen gleichzeitig.'],
      [9, 'Mit dem Gefühl, die Faust des Gegners zu drücken, festzuhalten und heranzuziehen, während der linke Faustrücken <b>Jinchu</b> trifft (nach Karate-Do Kyohan).'],
      [23, 'Die rechte Faust, die Jinchu trifft, bleibt gerade (nach Karate-Do Kyohan).'],
      [[10, 12, 24, 26], 'Den Kopf scharf drehen.'],
      [[11, 13, 25, 27], '<b>Namigaeshi</b>: den Fuß federnd hoch zum Unterbauch ziehen, bis die Sohle nach oben zeigt – mit dem Gefühl, einen tretenden Fuß mit der Sohle wegzufegen.'],
      [11, 'Mit der Sohle den tretenden Fuß fegen, dann auf den Fuß des Gegners stampfen und zugleich die Faust mit dem linken Handgelenk abwehren (nach Karate-Do Kyohan).'],
      [13, 'Den Tritt von rechts wegfegen, dann auf den Fuß des Gegners stampfen und zugleich einen Chudan-Angriff mit der linken Hand abwehren (nach Karate-Do Kyohan).'],
      [15, 'Einer der Doppelfauststöße (Morote-zuki): die linke Faust drängt einen Angriff nach außen und trifft zugleich Chudan, die rechte schützt die Brust und ist schlagbereit. Tatsächlich kann der Oberkörper weiter nach links drehen, um mit der rechten Faust Chudan anzugreifen (nach Karate-Do Kyohan).'],
      [16, 'Mit dem Gefühl, einen Angriff von links mit dem Handgelenk abzuhaken (nach Karate-Do Kyohan). Nach Funakoshis Unterricht wurde früher so abgewehrt: die rechte Faust zur Hüfte, die linke Hand am gestreckten Arm öffnen und den Unterarm mit lockerem Ellbogen langsam nach außen drehen.'],
    ],
    facts(L) {
      L.mc('Tekki Shodan, Bewegung 1: Wie wird der linke Fuß gekreuzt?', ['Sanft über den rechten Fuß, alle Zehen auf einer Linie', 'Hinter dem rechten Fuß mit Sprung', 'Mit Stampfen', 'Weit nach vorne'], '', P(66));
      L.mc('Tekki Shodan, Bewegung 2: Welche Alternative nennt der Point?', ['Schlag mit dem Handrücken (Haishu) auf den Solarplexus', 'Fauststoß Jodan', 'Fußfeger', 'Kopfstoß'], '', P(67));
      L.mc('Was ist HAISHU laut Buch?', ['Der Rücken der offenen Hand mit vier gestreckten Fingern und gebeugtem Daumen', 'Der Handballen', 'Die Handkante', 'Die Faustrückseite'], '', P(67));
      L.mc('Tekki Shodan, Bewegung 3 (Mae-enpi mit Hiji-ate): Mit welcher Intensität wird geschlagen?', ['Mit großer Kraft', 'Langsam und weich', 'Nur angedeutet', 'Mit Pause'], '', P(67));
      L.mc('Tekki Shodan, Kagi-zuki (Bewegung 6): Wie weit ist der Unterarm von der Brust entfernt?', ['Etwa zwei Fäuste', 'Eine Armlänge', 'Er liegt an', 'Etwa vier Fäuste'], 'Die Position entspricht Mizunagare-no-kamae.', P(68));
      L.mc('Tekki Shodan, Bewegung 7: Wie wird der rechte Fuß gekreuzt?', ['Langsam und verstohlen', 'Schnell mit Kiai', 'Mit Sprung', 'Mit Stampfen'], '', P(68));
      L.mc('Tekki Shodan, Bewegung 8: Was soll zusammen ausgeführt werden?', ['Blicken, Blocken und Stampfen', 'Nur Blocken und Kiai', 'Atmen und Schlagen', 'Springen und Drehen'], '', P(69));
      L.mc('Tekki Shodan, Bewegung 9: Worauf zielt der Uraken?', ['Jinchu (Bereich über der Oberlippe)', 'Den Solarplexus', 'Die Schläfe', 'Das Knie'], '', P(69));
      L.mc('Was beschreibt NAMIGAESHI in Tekki Shodan?', ['Fuß federnd bis vor den Unterbauch heben, Sohle nach oben – fegender Block gegen einen Tritt', 'Ein Stampfer auf den Fuß des Gegners', 'Ein Sprung', 'Ein Mae-geri Jodan'], '', P(70));
      L.mc('Wie sollen die Blickwechsel (Kao Hidari-muki / Kao Migi-muki) in Tekki Shodan ausgeführt werden?', ['Scharf – der Kopf dreht mit einem Ruck', 'Langsam', 'Mit geschlossenen Augen', 'Mit Kiai'], 'Das Buch: Fäuste und Blick scharf wechseln, den Kopf scharf drehen.', P(70));
      L.mc('Wie hieß Tekki früher?', ['Naihanchi', 'Pin An', 'Wanshu', 'Kushanku'], '', P(77));
      L.mc('Wofür ist Tekki laut Karate-Do Kyohan besonders charakteristisch?', ['Für den Stand – Innenseite der Oberschenkel anspannen wie beim Reiten auf einem Pferd', 'Für viele Sprünge', 'Für viele Fußtritte', 'Für langsame Atembewegungen'], '', P(77));
      L.mc('In welchem Stand wird fast die gesamte Tekki Shodan ausgeführt?', ['Kiba-dachi', 'Zenkutsu-dachi', 'Kokutsu-dachi', 'Neko-ashi-dachi'], '', P(67));
    },
  };
})();
