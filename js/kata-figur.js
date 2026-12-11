/* Kata als 3D-Figur: die ganze Kata als durchgehende Bewegung (Ansicht „Figur“ im Kata-Trainer; Prüfwerkzeug tools/kata-figur.js).
   Baut aus zwei vorhandenen Quellen einen durchgehenden Ablauf der ganzen Kata:
   – Bodenkarte der Kata-Ansage (SK.ansagePoses): Platz, Richtung und Gewicht beider Füße je Bewegung, Körperrichtung, Drehung
   – Technik-Abläufe des Lexikons (SK.fig3dDefs): Ausholen und Endstellung von Armen, Hüfte und Oberkörper
   Dazwischen wird gerechnet: Der Fuß, der den Platz wechselt, gleitet am Standfuß vorbei; die Hüfte wandert auf gleicher
   Höhe mit; Fußrichtungen und Knie drehen mit dem Körper (immer in der Drehrichtung der Kata); der Kopf dreht voraus.
   Fußtritte (TRITT) kommen ganz aus dem Ablauf des Lexikons, an den Standfuß der Bodenkarte gelegt; danach bleibt das
   Knie angezogen, bis die nächste Bewegung den Fuß absetzt. Stände, die die Skizze länger zeichnet, als die Beine der
   Figur reichen, werden gekürzt (MAXLEN). Abläufe, die nur die Kata braucht, stehen in SK.fig3dKata (figur-posen.js).
   Aus den Daten der Kata kommen außerdem: langsame Bewegungen (slow), Stampfen mit hohem Knie (Hinweis „Fumikomi“ in seq),
   Gleiten beider Füße (Fußarbeit „Yori-ashi“ in ansage), der Sprungschritt und der Sprung („Sprung…“, „Tobikomi“), der
   Kreuzschritt zur Seite (Stand „… Ashi-mae Kosa“: der Fuß kreuzt vorn, die Hüfte bleibt tief), das Namigaeshi (Hinweis
   „Namigaeshi“ mit Zwischenschritt via) und die Yoi-Haltung der Kata (YOI). Steht die
   Figur auf einem Bein (Ashi-dachi) und die nächste Bewegung tritt, ist das Bild das angezogene Knie dieses Tritts.
   Ergebnis: pose(t) für jeden Zeitpunkt (Sekunden), im Takt der Kata-Ansage (SK.ansageTimeline).
   Welt wie in figur3d.js: x = links (bei Blick nach vorne), y = oben, z = vorne; Karte: x rechts, y vorne, Winkel im Uhrzeigersinn. */
(function () {
  'use strict';
  const E = window.Figur3D;
  if (!E || !SK.fig3dPose || !SK.ansageTimeline) return;
  const { M, mirror, S, H } = SK.fig3dPose;
  const D = SK.fig3dDefs;
  const RAD = Math.PI / 180;

  const SCALE = 2; // Meter je Karteneinheit: damit sind die Stände der Karte etwa so lang wie die der Figur
  const FOOT_MID = 0.055; // die Fußmitte (Karte) liegt so weit vor dem Knöchel (Figur)
  const LEG = 0.88 * 0.99; // so weit reicht ein Bein von der Hüfte zum Knöchel
  const HIP = 0.09; // Hüftgelenk seitlich neben der Beckenmitte
  const PASS = 0.15; // Abstand der Fußmitten, wenn ein Fuß am Standfuß vorbeigleitet
  const UM = 0.24; // … wenn er um den Standfuß herum geht, der über die Ferse dreht (Abstand der Fußmitte vom Knöchel)
  // Fuß, der nach einem Tritt gleich absetzt (absetzen): bis zu diesem Anteil seines Weges ist er unten, dann gleitet er
  // so hoch über dem Boden (Knöchel) mit gesenkten Zehen (Grad) auf dem Fußballen in den Stand
  const AB_U = 0.3;
  const AB_Y = 0.02;
  const AB_PITCH = 15;
  const LIFT = 0.025; // so hoch hebt der gleitende Fuß ab (Suri-ashi: fast gar nicht)
  // Langsame Bewegung, in der nur ein Fuß den Platz wechselt (heranziehen, hinausgleiten, Kreuzschritt): Mit dem Abheben
  // um LIFT über die ganze lange Dauer schwebte der Fuß knapp über dem Boden, die Hüfte hing zwischen den Füßen und der
  // Standfuß drehte die ganze Zeit unter dem Gewicht – das sah aus wie auf einem Laufband. Stattdessen: erst geht das
  // Gewicht aufs Standbein (so weit das gleitende Bein reicht), dann gleitet der Fuß mit der Sohle am Boden, die Hüfte
  // bleibt über dem Standbein (richtet sich mit dem Heranziehen auf bzw. sinkt vorher in den tieferen Stand); der
  // Standfuß dreht erst zum Schluss ein – außer in einer Wendung (über GL_WENDE Grad), dort dreht er mit dem Körper.
  // Nicht bei Bewegungen mit Knie hoch in der Fußarbeit (GLEITEN_NICHT, Bassai Dai 25)
  const GLEITEN_NICHT = /knie hoch/i;
  const GL_WENDE = 45;
  const GL_RUECKT = 0.15;
  const GL_FUSS = [0.15, 0.88]; // Anteile der Dauer: so lange gleitet der Fuß
  const GL_GEWICHT = 0.4; // bis hier geht das Gewicht hinüber
  const KR_KNIE = [0, 0.3, 0.8, 0.75]; // Kreuzschritt aus dem Kiba-dachi: das ziehende
  // Bein bleibt im Knie wie im Stand bis [1], dann führt sein Knie (KR_INNEN: so weit nach innen) bis [2], danach Kniestellung des Kreuzschritts;
  // das Standbein ab [3]. KR_HEBEN: so weit hebt sich der kreuzende Fuß (Meter), ab KR_HEBEN_AB seines Weges
  const KR_INNEN = 0.45;
  const KR_HEBEN = 0.04;
  const KR_HEBEN_AB = 0.3;
  const GL_DREH = 0.8; // ab hier dreht der Standfuß ein und die Hüfte geht in die Mitte des Standes
  // erst setzen (ERST_SETZEN): Zuerst dreht der Standfuß samt Knie bis ERST_VOR[0] schon um den Anteil ERST_VOR[1] der
  // Wendung ein, dann gleitet der Fuß (ERST_U[0] bis ERST_U[1]) und setzt auf, ab ERST_U[2] dreht alles in den Stand
  const ERST_U = [0.2, 0.6, 0.6];
  const ERST_VOR = [0.22, 0.35];
  const erstDreh = (seg, u) => ERST_VOR[1] * smooth(ramp(0, ERST_VOR[0], u)) + (1 - ERST_VOR[1]) * smooth(ramp(seg.erst, 1, u));
  const GL_SINKEN = 0.75; // in einen tieferen Stand: bis hier ist die Hüfte unten (etwas vor dem gleitenden Fuß)
  const GL_REICHT = 0.88; // so weit (Anteil der Reichweite) streckt sich das gleitende Bein dabei höchstens
  const GL_RUND = 0.05; // beim Aufrichten (aufrichten): so weit um diese Grenze herum abgerundet (Meter)
  // Kamera dabei: KAM_VORAUS so weit schaut ihre Glättung voraus (3 × 0,22 s, center()); KAM_ZURUECK: so lange holt sie
  // nach dem Gleiten auf, wenn keine Bewegung mehr folgt
  const KAM_VORAUS = 0.66;
  const KAM_ZURUECK = 0.7;
  // Springt die Zeit (Durchschalten, Abspielen ab einer anderen Stelle: über KAM_SPRUNG Sekunden des Ablaufs), gleitet die
  // Kamera in KAM_WEICH Sekunden an die neue Stelle
  const KAM_SPRUNG = 0.25;
  const KAM_WEICH = 0.45;
  const ST_KNIE = 0.36; // Stampfschritt aus dem Stand (Bassai Dai 1): bis hier kommt das Knie hoch,
  const ST_AUF = 0.72; // hier setzt der Fuß auf,
  const ST_HOCH = 0.42; // so hoch kommt der Fuß (Meter)
  const HOCH = 0.38; // so hoch kommt der Fuß beim Stampfen (Fumikomi): Knie hoch, dann fällt er hart auf seinen Platz
  // Fumikomi mit dem Knie vor dem Körper (kniehoch, Heian Sandan 12, 14, 16): Anteile des Schritts – bis KV_A kommt das
  // Knie vor dem Körper hoch; schon ab KV_V, noch während es steigt, geht der Fuß nach vorn und stampft dann schnell und
  // kraftvoll auf seinen Platz. Kein Halten oben: das Hochziehen geht fließend ins Stampfen über
  const KV_A = 0.46;
  const KV_V = 0.34;
  const KV_Y = 0.42; // so hoch kommt der Fuß dabei (Meter) – das Knie steht dann über Hüfthöhe
  const KV_VOR = 0.32; // so weit vor dem Standbein (in Schrittrichtung) steht er dabei
  const KV_WEICH = 0.05; // weiche Grenze der Hüfthöhe, wo ein Bein nicht mehr reicht (Meter)
  const AUF_WEICH = 0.015; // beim Aufrichten (aufrichten): so weit um die Grenze herum abgerundet (Meter)
  const KV_DREH = 0.63; // erst ab hier (Anteil) dreht alles in den Stand
  const kvHoch = (u) => (u < KV_A ? smooth(u / KV_A) : 1 - ((u - KV_A) / (1 - KV_A)) ** 3);
  const kvAuf = (u) => (u < KV_A ? smooth(u / KV_A) : 1);
  // nach vorn: weich anlaufen, dann schnell; hinunter wird er immer schneller (kvHoch)
  const kvVor = (u) => (u < KV_V ? 0 : smooth((u - KV_V) / (1 - KV_V)));
  const SLOW = 0.6; // langsame Bewegung: Anteil der Zeit bis zur nächsten Ansage, den sie dauert
  // sinken: bis SINKEN_U sind Arme und Hüftdrehung fertig; die Hüfte sinkt schon ab SINKEN_AB – die letzten Zentimeter der
  // Arme und der Drehung gehen fließend ins Absinken über, ohne Halt dazwischen
  const SINKEN_U = 0.95;
  const SINKEN_AB = 0.72;
  const YORI = 0.45; // Dauer eines Yori-ashi (Sekunden): kurz und schnell
  const SAMMELN_BREMS = 0.4; // ab diesem Anteil des Weges zum Ausholen wird der Arm bis zum Stillstand langsamer (sammeln)
  const SAMMELN_MIN = 0.5; // kürzeste Bewegung (Sekunden), in der sammeln noch anhält (TECH)
  const STRIKE = 0.17; // Sekunden für den Schlag bzw. Block am Ende einer Bewegung
  // Dauer einer gewöhnlichen Bewegung (Sekunden): Grundwert und Zuschlag je Grad Drehung – kurz, damit sie explosiv wirkt
  const STEP = [0.48, 0.0012];
  const LEAD = 75; // so weit dreht der Kopf dem Körper voraus (Grad)
  const BOW = 30; // Verbeugung (Grad)
  const ANLAUF = 0.12; // Anteil eines Tritts, in dem die Arme aus der Ruhe auf ihr Tempo kommen
  const BODY = [0.2, 0.19]; // Rumpf vor der Brustmitte: halbe Breite und Tiefe, in die keine Hand eintaucht (Meter)
  const LEVEL = 0.035; // so weit darf die Hüfte dabei von der Höhe des Standes abweichen (Meter)
  const STRAIGHT = 0.9; // ab dieser Streckung gilt ein Bein im Stand der Figur als gestrecktes Bein (Zenkutsu-dachi hinten)
  // Zenkutsu-dachi: das hintere Bein ist fast durchgedrückt (nie ganz). Ist der Stand der Karte kürzer als der der Figur,
  // schiebt sich die Hüfte dafür nach vorne – aber nur so weit, dass das vordere Hüftgelenk noch FRONT Meter hinter dem
  // vorderen Knöchel bleibt (das Knie soll nicht über die Zehen hinaus)
  const REAR = 0.98;
  const FRONT = 0.26;
  // Kokutsu-dachi (kokutsu): die Hüfte darf in einem langen Stand höchstens KK_VOR nach vorn rücken und höchstens KK_TIEF
  // tiefer stehen als im Stand der Figur (Meter); mit frontaler Hüfte soll das vordere Bein noch reichen (KK_REICHT:
  // Abstand Hüftgelenk–Knöchel)
  // Längster Kokutsu-dachi (Meter zwischen den Fußmitten, etwa der Stand der Figur): Die Karte zeichnet ihn bis 1,25 m lang –
  // dann reichte das vordere Bein nur, wenn die Hüfte nach vorn rückte, und das Gewicht stünde nicht mehr hinten
  const KKMAX = 1.05;
  const KK_VOR = 0.15;
  const KK_TIEF = 0.04;
  const KK_REICHT = 0.88 * 0.99;
  const RISE = 0.06; // so viel höher darf die Hüfte dafür in einem sehr kurzen Stand stehen (Meter)
  // Zenkutsu-dachi: das vordere Knie steht über dem Fußballen, knapp hinter der Zehenspitze – das Kniegelenk KNIE_VOR Meter
  // vor dem Knöchel (die Zehenspitze liegt gut 0,19 m davor). Vorher stand das Schienbein senkrecht, in langen Ständen
  // kippte es sogar nach hinten. Dafür rückt die Hüfte vor und sinkt, höchstens um KNIE_TIEF (sonst wird der Stand zu
  // tief; lange Stände kürzt ZKMAX). Von vorne gesehen steht das Knie über der Fußachse, höchstens KNIE_AUSSEN Grad aus
  // der Fußrichtung gedreht – vorher kippte es um 5 bis 23 cm nach innen
  const KNIE_VOR = 0.1;
  const KNIE_TIEF = 0.08;
  const KNIE_AUSSEN = 40;
  const ZKMAX = 1.02; // längster Zenkutsu-dachi (Meter zwischen den Fußmitten)
  // Längster Stand der Figur (Meter zwischen den Fußmitten). Die Fußskizzen zeichnen einzelne Stände deutlich länger, als die
  // Beine der Figur reichen (Heian Nidan 1–6, 15, 25: 1,3 bis 1,5 m) – die Hüfte sänke dort bis auf Kniehöhe. Heian Shodan
  // bleibt mit höchstens 1,24 m darunter und damit unverändert.
  const MAXLEN = 1.25;
  const RENOJI = 0.55; // längster Renoji-dachi (Meter zwischen den Fußmitten)
  // Kürzester Zenkutsu-dachi: die Skizze zeichnet einzelne sehr kurz (Heian Godan 8–11: 0,81 m). Betrifft außerdem leicht
  // Heian Nidan 11, Sandan 10 und Yondan 20–21 (je Fuß höchstens 3 cm)
  const MINZK = 0.95;
  // Tekki: Der Kiba-dachi ist das Kennzeichen der Kata, die Skizze zeichnet ihn aber 1,3 bis 1,5 m breit (die Beine der Figur
  // stünden fast gestreckt). Für diese Kata gilt deshalb eine eigene größte Breite; die Heian-Kata behalten MAXLEN.
  // (Bassai Dai 26–31: Skizze 1,22 bis 1,28 m, hier so breit wie in Heian Godan)
  // (Kanku Dai 55–61: Skizze 1,1 bis 1,2 m; der breite Hachiji-dachi 62 steht auf denselben Plätzen)
  const KIBA = { 'tekki-shodan': 1.0, 'bassai-dai': 1.1, 'kanku-dai': 1.1 };
  // Weitere größte Standbreiten je Kata (Meter zwischen den Fußmitten). Bassai Dai: Die Skizze zeichnet den Hizakutsu 38/39
  // gut 1,5 m breit (die Hüfte sänke bis unter Kniehöhe) – er bekommt die Breite des Standes der Figur; und der
  // Heisoku-dachi (22, 25, 34, 36) steht mit geschlossenen Füßen statt 20 cm auseinander
  // Zenkutsu-dachi 2/3 (Skizze 1,27 m): mit der Hüfte im Gyaku-hanmi (3) reichte das hintere Bein nicht, die Hüfte sackte ab
  // Hachiji-dachi 8–13 (Skizze 0,9 m): laut Buch nur etwas breiter als üblich – 0,7 m (der Hizakutsu 11, 13 auf denselben
  // Plätzen damit auch)
  // Geprüft wird „Stand #Nummer“ – so gilt ein Eintrag auch nur für einzelne Bewegungen. Dritter Eintrag 'neu': nur der Fuß
  // rückt, der in dieser Bewegung ankommt (sonst beide Plätze je zur Hälfte); 'L' bzw. 'R': nur dieser Fuß rückt.
  // Bassai Dai Hachiji-dachi: nur der rechte Fuß rückt – der linke bleibt bis 14 stehen, und der Kokutsu-dachi 14 stünde
  // sonst gekreuzt (vorderer Fuß neben der Zehenseite des hinteren, das Knie knickte nach innen).
  // Kanku Dai: Yoi, 1 und 2 stehen im selben Hachiji-dachi (Skizze 0,9 m breit) – er bekommt die Breite der Figur. Aus ihm
  // gleitet der linke Fuß in den Kokutsu-dachi 3 (so lang wie die übrigen: LAENGE 1,05 m; vorher 0,8 m, weil laut Karte 4 bis 9 auf
  // denselben Plätzen stehen – das war dem Nutzer zu kurz); in 5 zieht der linke Fuß in den „etwas breiteren“ Hachiji-dachi
  // (0,8 m) heran, auf dessen Plätzen 6 bis 9 stehen (PLATZ_NEU). Der tiefe Kokutsu-dachi 44 entsteht aus
  // dem langen Stand des Ude-tate: der linke Fuß rückt heran
  // Heian Sandan 2, 5, 11: Die Karte stellt die Füße im Heisoku-dachi 20 cm auseinander, und weil die langen
  // Kokutsu-dachi 1, 4, 7 gekürzt werden, wandert der stehende Fuß mit – in 2 stand der rechte Fuß 15 cm vor dem linken,
  // in 5 der linke 10 cm vor dem rechten und die Beine steckten ineinander. 'neben': der ankommende Fuß setzt sich genau
  // neben den stehenden (geschlossen wie im Lexikon, quer zur Körperrichtung). Der Kokutsu-dachi 1 und 4 (Skizze 1,47 m)
  // ist etwas länger als KKMAX – mit 1,05 m stand das vordere Bein dem Nutzer zu weit hinten
  // Heian Godan 3, 6: Die Skizze zeigt nur einen Abdruck – in 3 standen die Füße aufeinander (Knöchel 2 cm auseinander);
  // wie in Heian Sandan geschlossen nebeneinander
  const BREITE = {
    'heian-sandan': [[/heisoku/i, 0.115, 'neben'], [/kokutsu-dachi #[14]$/i, 1.15]],
    'heian-godan': [[/heisoku/i, 0.115, 'neben']],
    'jion': [[/heisoku/i, 0.115, 'neben']],
    'bassai-dai': [[/hizakutsu/i, 1.12], [/heisoku-dachi #25$/i, 0.115, 'L'], [/heisoku/i, 0.115], [/^(hidari|migi) zenkutsu/i, 1.12], [/hachiji/i, 0.7, 'R'], [/uho-e #41$/i, 0.92, 'neu']],
    'kanku-dai': [[/hachiji-dachi #[12]$/i, 0.368], [/kokutsu-dachi #3$/i, 1.05, 'neu'], [/hachiji-dachi #5$/i, 0.8, 'L'], [/kokutsu-dachi #44$/i, 0.95, 'neu']],
  };
  // Eigener Platz ab dieser Bewegung für einen Fuß, der laut Karte stehen bleibt (je Kata, „Stand #Nummer“ und Fuß) – so
  // kann die Figur ihn dort rücken lassen, ohne die Stände davor zu verändern. Kanku Dai 5 (nach dem Nutzer): Laut Buch
  // bleiben die Füße von 3 bis 9 am Platz; der Kokutsu-dachi 3/4 wäre dann so kurz wie der Hachiji-dachi breit. Die Figur
  // steht 3/4 im normal langen Kokutsu-dachi, in 5 zieht der linke Fuß in den etwas breiteren Hachiji-dachi heran
  const PLATZ_NEU = { 'kanku-dai': [[/hachiji-dachi #5$/i, 'L']] };
  // Kleinste Standlänge je Kata und Bewegung (wie BREITE). Kanku Dai 43 (Ude-tate): der Körper liegt flach über dem
  // vorderen Bein, das hintere ist gestreckt – so lang wie der Stand der Figur (S.udetate); der rechte Fuß landet weiter vorn
  const LAENGE = { 'kanku-dai': [[/ashi-zenkutsu #43$/i, 1.1, 'neu'], [/kokutsu-dachi #3$/i, 1.05, 'neu']] };
  // Fuß steht so viele Meter weiter außen (quer zur Körperrichtung), solange er auf dem Platz dieser Bewegung steht (je Kata,
  // „Stand #Nummer“ und Fuß) – nur dieser Platz rückt, nicht die Plätze davor und danach (über die Bodenkarte rückten
  // sie mit). Kanku Dai 15 (nach dem Nutzer): der Zenkutsu-dachi stand nur 9 cm breit
  const AUSSEN = { 'kanku-dai': [[/zenkutsu-dachi #15$/i, 'R', 0.04], [/ashi-zenkutsu #(16|36)$/i, 'L', 0.035]] };
  // Fuß ist in dieser Bewegung nur so viele Grad gegen die Körperrichtung gedreht (statt wie auf der Karte; je Kata, „Stand
  // #Nummer“ und Fuß) – Kanku Dai 16, 36 (nach dem Nutzer): die Skizze dreht den vorderen Fuß 35° ein, das Knie knickte
  // dabei nach innen. Viertes Feld: Richtung des Knies (Grad gegen die Körperrichtung; dort zeigt es gerade nach vorn)
  const FUSSDREH = { 'kanku-dai': [[/ashi-zenkutsu #(16|36)$/i, 'L', 17, 0]] };
  // Größte Drehung der Füße gegen die Körperrichtung (Grad) je Kata und Stand: Die Skizze dreht die Füße im Hizakutsu
  // Bassai Dai 11, 13 um gut 70° ein – das sah zu extrem aus (45° dann zu wenig). Das Knie zeigt dann über den Fuß
  const DREH = { 'bassai-dai': [[/hizakutsu/i, 58]], 'kanku-dai': [[/hizakutsu/i, 58]] };
  // Richtung des vorderen Knies je Kata und Stand (Brustkoordinaten des Standes der Figur, vorderes Bein links): Im
  // Kokutsu-dachi zeigt es bei der Figur gut 15° nach außen – in Bassai Dai 14–17 knickte es damit sichtbar weg
  const KNIE = { 'bassai-dai': { kk: [0, 0.1, 1] } };
  // Fuß dreht nur über die Ferse und bleibt an seinem Platz aus der Bewegung davor (je Kata, „Stand #Nummer“ und Fuß): Die
  // Skizze zeichnet die Füße doppelt so groß wie die Schritte – dreht ein Fuß dort über die Ferse, rückt seine Mitte weit
  // zur Seite, und die Figur machte daraus einen Schritt. Heian Godan 23: Wendung im Heisoku-dachi über die Fersen, der
  // linke Fuß bleibt stehen, nur der rechte geht vor
  const FERSE = { 'heian-godan': [[/kokutsu-dachi #23$/i, 'L']] };
  // Langsamer Gleitschritt mit großer Wendung, erst setzen, dann eindrehen (je Kata, „Stand #Nummer“): Der gleitende Fuß
  // setzt zuerst auf, Standfuß und Standknie bleiben dabei (soweit es geht) wie im Stand davor; erst danach drehen
  // Standfuß, Knie und Hüfte in den sauberen Stand (Bassai Dai 41, nach dem Nutzer)
  const ERST_SETZEN = { 'bassai-dai': [/uho-e #41$/i] };
  // Erst heranziehen, dann der Schritt (je Kata, „Stand #Nummer“, Fuß, der heranzieht, Anteil der Bewegung, ab dem Hüfte
  // und Schultern dem Arm-Ablauf folgen – im Rahmen der Endstellung, wie der Bewegungs-Editor sie zeigt): Beide Füße wechseln den Platz –
  // zuerst setzt sich dieser Fuß genau neben den anderen (geschlossen, quer zu dessen Fußrichtung, HERAN_NEBEN zwischen den
  // Fußmitten). Sonst bleibt dabei alles, wie es ist: das andere Bein mit Fuß und Knie, die Hüfte und die Körperrichtung;
  // nur die Hüfte richtet sich ein wenig auf (HERAN_HOCH). Erst danach geht der andere Fuß mit der Wendung in einem Schritt
  // in den Stand, der herangezogene dreht dabei nur auf der Stelle (der ganze Stand der Karte rückt dafür mit, so behält er
  // Länge und Richtung). Vorher drehten Fuß und Knie des stehenden Beins mit dem Körper mit, das Knie klappte weit zur
  // Seite, und die Figur stand unterwegs breitbeinig in der Hocke (Bassai Dai 42, nach dem Nutzer)
  const HERAN_ERST = { 'bassai-dai': [[/kokutsu-dachi #42$/i, 'R', 0.85]] };
  const HERAN_NEBEN = 0.115;
  const HERAN_HOCH = 0.05;
  // Hüfte über dem Standbein (je Kata, „Stand #Nummer“, Fuß, Abstand der Beckenmitte vom Knöchel waagerecht in Metern):
  // Das Gewicht liegt ganz auf diesem Bein, das andere ist zur Seite gestreckt – die Hüfte bleibt die ganze Bewegung über
  // dem Standbein (Bassai Dai 41, nach dem Nutzer; dafür ist der Stand in BREITE kürzer als auf der Karte, sonst reichte
  // das gestreckte Bein nicht)
  // Vorsprung des vorderen Fußes im Yori-ashi (Anteil der Dauer, je Kata und „Stand #Nummer“, sonst 0,28 bzw. 0,08 bei
  // weitem Yori-ashi): Bassai Dai 24 ist seit dem Heranziehen des linken Fußes in 25 (nach dem Nutzer) ein kurzes
  // Yori-ashi aus einem langen Stand – mit dem üblichen Vorsprung stünden die Füße unterwegs zu weit auseinander
  const VORSPRUNG = { 'bassai-dai': [[/zenkutsu-dachi #24$/i, 0.12]] };
  const UEBER = { 'bassai-dai': [[/uho-e #41$/i, 'L', 0.12]] };
  // Armweg einer ganzen Bewegung in einem Zug (nach dem Editor des Nutzers): Die Arme laufen fließend durch diese Bilder
  // (Sekunden ab Beginn der Bewegung bei der Dauer dur, bei kürzerer Dauer gestaucht) – auch durch die Pausen zwischen den
  // Teilen einer Bewegung, in denen sie sonst stehen blieben. Hüfte, Blick und Füße kommen weiter aus den Teilen. Werte wie im
  // Editor (Seite der Bewegung, ungespiegelt); fehlt eine Angabe, gilt die Grundstellung (Faust, Ellbogen automatisch).
  // Ein drittes Feld eines Bildes nennt den Übergang dorthin (sonst 'fl', zum letzten Bild 'kime'). schlag: Sekunden am Ende,
  // die auch im schnellen Tempo so lang bleiben (wegU).
  // koerper: [Sekunden, { yaw, pelvis: [x, z], kL, kR }] – Hüftdrehung, Becken und Richtung zum Knie im Rahmen der
  // Endstellung wie im Editor, fL/fR: der Fuß dreht um so viele Grad weiter; huefte: nur die Hüfte dreht dorthin, die
  // Schultern bleiben, wo sie gerechnet stehen (Regler „Hüfte allein drehen“ im Editor: yaw + chest bleibt gleich; zwischen
  // den Bildern weich, ein leeres Bild hält die gerechnete Drehung seiner Zeit fest); ein leeres Bild heißt: dort gilt wieder die
  // gerechnete Stellung (ein Wert, den ein Bild nicht nennt, läuft zwischen den Bildern weiter, die ihn nennen; null: für
  // diesen Wert gilt dort wieder die gerechnete Stellung); hoehe: Höhe der Hüfte über dem Boden (Meter)
  // Nach der Zählstellung bleiben die Arme in der Endhaltung des Armwegs und gehen erst mit der nächsten Bewegung weich in
  // deren Ablauf über (für jeden Armweg) – sonst sprangen sie dort in die Endhaltung des Arm-Ablaufs (Bassai Dai 25: 9 bis
  // 13 cm, Heian Godan 23: 20 cm, nach dem Nutzer). seitlich: Eine Hand seitlich neben dem Rumpf wird nicht nach vorn geschoben (clear) –
  // die linke Hand sprang in Bassai Dai 25 zweimal um 10 cm, als ihr Weg hinter der Körpermitte vorbeiging
  // Kanku Dai 16, 21, 36 (nach dem Nutzer): Ausholen wie in Bassai Dai 25 (dort Bild 2 bei 0,34 s) – die linke Hand unten
  // links hinten (Koho Gedan-barai), die rechte offen an der rechten Schulter; danach ein eigener Weg: die linke Hand steigt
  // vor dem Körper zur Stirn (Jodan-uke), die rechte Schwerthand kommt vom Ohr im Bogen außen herum nach vorn
  const KANKU_SHUTO = (start) => [
    [0, start],
    [0.4, { hL: [0.512, -0.443, -0.192], hR: [-0.262, 0.198, 0.074], eL: [-0.04, -0.137, -0.338], eR: [-0.702, -0.439, 0.263], oL: 1, oR: 1, pL: [0, 1, 0], pR: [0, 0, -1] }],
    [0.56, { hL: [0.3, -0.25, 0.33], hR: [-0.34, 0.2, 0.14], eL: [0.45, -0.85, 0.1], eR: [-0.85, -0.45, 0.1], oL: 1, oR: 1, pL: [-0.3, 0.7, 0.6], pR: [0, 0.4, -0.9] }],
    [0.72, { hL: [0.14, 0.1, 0.36], hR: [-0.38, 0.14, 0.34], eL: [0.7, -0.45, 0.35], eR: [-0.95, -0.3, -0.05], oL: 1, oR: 1, pL: [-0.4, 0.5, 0.8], pR: [0, 0.75, -0.65] }],
    // (Ende nach dem Nutzer, Kanku Dai 16: die linke Hand über der Stirn weiter zur Mitte, Handfläche nach vorn; die rechte
    // Schwerthand höher und weiter vorn, ihr Ellbogen vorn unten – Werte wie KATA['jodan-uke-shuto-gyaku'] am Ende)
    [0.9, { hL: [-0.063, 0.291, 0.174], hR: [-0.257, 0.109, 0.531], eL: [0.822, 0.2, 0.604], eR: [-0.234, 0.048, 0.551], oL: 1, oR: 1, pL: [0, 0, -1] }],
  ];
  const ARMWEG = {
    // Kanku Dai 16: Wendung auf dem rechten Fuß wie Bassai Dai 25 – beim Ausholen steht die Hüfte noch seitlich (52° aus der
    // Richtung davor), tief, das Becken zwischen den Füßen; Werte aus Bassai Dai 25 in den Rahmen dieser Endstellung gedreht
    'kanku-dai #16': { dur: 0.9, seitlich: true, keys: KANKU_SHUTO({ hL: [-0.036, -0.188, 0.275], hR: [-0.028, -0.116, 0.526], eL: [0.167, -0.296, 0.494], oL: 1, oR: 1, pL: [0, -1, 0], pR: [1, 0, 0] }).slice(0, 1)
      .concat([[0.2, { hL: [0.32, -0.38, 0.16], hR: [-0.2, 0.05, 0.35], eL: [0.3, -0.8, -0.3], eR: [-0.8, -0.5, 0], oL: 1, oR: 1, pL: [0, 0, 1], pR: [0.5, 0, -0.8] }]], KANKU_SHUTO().slice(1)), koerper: [
      // (Hüfte dreht wie in Bassai Dai 25: bis zum Ausholen langsam zunehmend, danach schnell in den Gyaku-hanmi)
      [0, { yaw: -180, pelvis: null, hoehe: null, kL: null, kR: null }],
      [0.1, { yaw: -173 }],
      [0.2, { yaw: -166 }],
      [0.3, { yaw: -153 }],
      [0.4, { yaw: -128, pelvis: [0.035, -0.057], hoehe: 0.64, kL: [-0.335, -0.44, 0.833], kR: [-0.437, -0.776, -0.455] }],
      [0.5, { yaw: -85 }],
      [0.6, { yaw: -35 }],
      // (gerechnet stiege die Hüfte hier bis 0,73 m, über den Stand am Ende hinaus)
      [0.7, { hoehe: 0.675, pelvis: null, kL: null, kR: null }],
      [0.8, {}],
    ] },
    // Kanku Dai 36: aus dem Kokutsu-dachi nur eine Achteldrehung – die Hüfte holt beim Ausholen etwas weiter zurück und
    // bleibt tief, dann schnell in den Gyaku-hanmi
    'kanku-dai #36': { dur: 0.9, seitlich: true, keys: KANKU_SHUTO({ hL: [0.448, -0.085, 0.079], hR: [0.02, -0.2, 0.2], eL: [-0.095, -0.589, -0.061], eR: [-0.7, -0.6, 0.2], oL: 1, oR: 1, pL: [0, -1, 0], pR: [0, 1, 0] }), koerper: [
      [0, { yaw: -110, hoehe: null }],
      [0.2, { yaw: -113 }],
      [0.4, { yaw: -122, hoehe: 0.63 }],
      [0.5, { yaw: -85 }],
      [0.6, { yaw: -35 }],
      [0.8, {}],
    ] },
    // Kanku Dai 21: aus dem Renoji-dachi ohne Drehung – die rechte Faust geht von der Hüfte außen vor der Schulter vorbei
    // zum Ausholen (gerade hinauf ging sie durch das Schultergelenk), die Hüfte holt dabei etwas zur Seite aus
    'kanku-dai #21': { dur: 0.9, seitlich: true, keys: KANKU_SHUTO({ hL: [0.3, -0.52, 0.24], hR: [-0.215, -0.34, 0] }).slice(0, 1)
      .concat([[0.2, { hL: [0.42, -0.5, 0.06], hR: [-0.36, -0.05, 0.1], eL: [0.2, -0.9, -0.2], eR: [-0.7, -0.6, 0], oL: 0.6, oR: 0.6, pL: [0, 0.5, 0.8], pR: [0, 0, 1] }]], KANKU_SHUTO().slice(1)), koerper: [
      [0, { yaw: -30 }],
      [0.4, { yaw: -50 }],
      [0.6, { yaw: -5 }],
      [0.8, {}],
    ] },
    // Heian Godan 23: Wendung mit vor der Brust gekreuzten Armen, die Hände öffnen sich, Teil 1, Manji-uke
    'heian-godan #23': { dur: 2.35, keys: [
      [0, { hL: [0.489, -0.465, 0.177], hR: [-0.426, 0.353, 0], eL: [-0.027, -0.244, -0.547], eR: [-0.7, 0.2, -0.2] }],
      [0.11, { hL: [0.432, -0.432, 0.175], hR: [-0.376, 0.317, 0], eL: [-0.116, -0.402, -0.188], eR: [-0.633, 0.174, -0.266] }],
      [0.18, { hL: [0.123, -0.26, 0.282], hR: [-0.134, 0.123, 0.119], eL: [0.149, -0.58, -0.033], eR: [-0.373, -0.098, 0.46], pL: [0, 0, 1] }],
      [0.23, { hL: [-0.063, -0.147, 0.215], hR: [0.07, -0.023, 0.217], eL: [-0.026, -0.585, 0.133], eR: [-0.569, -0.482, -0.062] }],
      // (eigenes Zwischenbild: die linke Hand geht vor dem Gesicht hoch statt dicht an der Schulter vorbei – der Ellbogen
      // drehte dort sonst um den Arm)
      [0.45, { hL: [0.18, 0.12, 0.3], hR: [-0.21, -0.244, 0.197], eL: [0.6, -0.4, 0.15], eR: [-0.25, -0.375, -0.297] }],
      [0.7, { hL: [0.407, 0.375, -0.06], hR: [-0.489, -0.465, 0.177], eL: [0.7, 0.2, -0.2], eR: [0.07, -0.269, -0.532], pL: [0, 0, -1], pR: [0, 1, 0] }],
      [0.84, { hL: [0.425, 0.359, -0.055], hR: [-0.489, -0.465, 0.177], eL: [0.658, 0.204, -0.213], eR: [0.017, -0.309, -0.454], oL: 1, oR: 1, pL: [0, 0, -1], pR: [0, 1, 0] }],
      [1.43, { hL: [0.488, -0.131, 0.049], hR: [0.001, -0.047, 0.387], eL: [0.377, -0.467, 0.004], eR: [0.075, -0.416, 0.426], oL: 1, oR: 1, pL: [0, 0, -1], pR: [0, 1, 0] }],
      [1.45, { hL: [0.459, -0.317, 0.197], hR: [0.021, -0.027, 0.373], eL: [0.217, -0.555, 0.072], eR: [0.086, -0.415, 0.474], oL: 1, oR: 1, pL: [-0.031, -0.034, -0.997], pR: [0.064, 0.997, 0] }],
      // (Teil 1 steht schon bei 1,53 s und hält bis 1,6 s – nach dem Nutzer)
      [1.53, { hL: [0.115, -0.457, 0.351], hR: [0.142, 0.075, 0.127], eR: [0.428, -0.201, 0.37], oL: 1, oR: 1, pL: [0, -1, 0], pR: [1, 0, 0] }],
      [1.6, { hL: [0.115, -0.457, 0.351], hR: [0.142, 0.075, 0.127], eR: [0.428, -0.201, 0.37], oL: 1, oR: 1, pL: [0, -1, 0], pR: [1, 0, 0] }],
      [2.18, { hL: [0.048, -0.405, 0.393], hR: [0.121, 0.077, 0.117], eL: [0.2, -0.6, 0.4], eR: [0.342, -0.095, 0.483], oL: 0.094, pL: [0.003, -0.098, 0.006] }],
      [2.25, { hL: [0.032, -0.082, 0.328], hR: [-0.033, -0.027, 0.187], eL: [0.35, -0.36, 0.22], eR: [-0.126, -0.39, 0.438] }],
      [2.27, { hL: [0.174, 0.067, 0.186], hR: [-0.063, -0.241, 0.178], eL: [0.512, -0.101, 0.026], eR: [-0.144, -0.512, 0.278] }],
      [2.35, { hL: [0.456, 0.38, -0.066], hR: [-0.466, -0.448, 0.206], eL: [0.7, 0.2, -0.2] }],
    ], koerper: [
      // (nach dem Nutzer: beim Ausholen für Teil 1 bleibt die Hüfte noch fast im Hanmi der Wendung, nur die Schultern drehen
      // nach vorn; erst mit dem Schlag dreht die Hüfte explosiv in Teil 1)
      [0.84, {}],
      [1.43, { huefte: 55 }],
      [1.45, { huefte: 55 }],
      [1.53, {}],
    ] },
    // Bassai Dai 25 (nach dem Editor des Nutzers): Teil 1 mit offenen Händen – die linke Hand holt beim Wenden unten links
    // aus, die rechte an der rechten Schulter, die Hüfte bleibt dabei noch zurück und dreht erst spät in den Teil 1;
    // Teil 2: Manji-uke mit den Fäusten etwas näher am Körper
    'bassai-dai #25': { dur: 3.44, seitlich: true, keys: [
      [0, { hL: [0.215, -0.34, 0], hR: [-0.005, -0.128, 0.516], sR: 1 }],
      [0.34, { hL: [0.512, -0.443, -0.192], hR: [-0.262, 0.198, 0.074], eL: [-0.04, -0.137, -0.338], eR: [-0.702, -0.439, 0.263], oL: 0.878, oR: 0.878, pL: [0, 1, 0], pR: [0, 0, -1], sR: 0.122 }],
      // (eigenes Zwischenbild: die linke Hand kommt aus dem Ausholen vor den Körper, bevor sie in den Teil 1 geht)
      [0.46, { hL: [0.346, -0.202, 0.363], hR: [-0.235, -0.013, 0.138], eL: [-0.06, -0.254, -0.104], eR: [-0.508, -0.318, 0.19], oL: 0.987, oR: 0.987, pL: [-0.352, 0.723, 0], pR: [0.352, 0, -0.723], sR: 0.013 }],
      [0.696, { hL: [-0.122, 0.128, 0.096], hR: [-0.127, -0.459, 0.409], eL: [-0.088, -0.44, 0.398], oL: 1, oR: 1, pL: [-1, 0, 0], pR: [1, 0, 0] }, 'kime'],
      // (Teil 1 steht, bis Teil 2 beginnt; eR: die Richtung, die der rechte Ellbogen dort ohnehin hat – ohne sie blendete
      // die Richtung des Ausholbilds von null ein, gegen die automatische, und der Ellbogen ruckte bei 1,75 s)
      [1.13, { hL: [-0.122, 0.128, 0.096], hR: [-0.127, -0.459, 0.409], eL: [-0.088, -0.44, 0.398], eR: [-0.307, -0.534, -0.51], oL: 1, oR: 1, pL: [-1, 0, 0], pR: [1, 0, 0] }, 'lin'],
      [1.919, { hL: [-0.135, 0.175, 0.114], hR: [0.2, -0.4, 0.32], eL: [0.086, -0.264, 0.532], eR: [0.353, -0.368, 0.316] }, 'io'],
      [2.679, { hL: [0.1, -0.2, 0.36], hR: [-0.1, -0.12, 0.2], eL: [0.7, -1, 0.2], eR: [-0.8, -0.5, 0.15] }, 'in'],
      [3.44, { hL: [0.423, -0.587, 0.089], hR: [-0.465, 0.346, 0.005], eR: [-1, -0.25, -0.1] }],
    ], koerper: [
      // (Becken: im Editor -0,628 – so weit reicht das linke Bein auf dem Weg dorthin nicht. Seit der linke Fuß zum rechten
      // heranzieht (nach dem Nutzer), steht die Endstellung am rechten Fuß: das Becken liegt auf der anderen Seite)
      [0, {}],
      // (Füße: drehen beim Wenden mit dem Knie, sonst knicken die Fußgelenke zur Seite – nach dem Nutzer. Der rechte dreht
      // etwas früher. Der linke dreht ohne eigene Werte mit seinem Knie, seit das Becken zum linken Fuß hin wendet – die
      // früheren Werte ließen ihn bis zu 90° hinter dem Knie zurück)
      [0.07, { fR: 18 }],
      [0.14, { fR: 31 }],
      [0.21, { fR: 27 }],
      [0.28, { fR: 8 }],
      [0.34, { yaw: -41, pelvis: [0.35, -0.051], kR: [-0.455, -0.776, 0.437], kL: [0.833, -0.44, 0.335] }],
      [0.42, { fR: -9 }],
      [0.46, { kL: [0.783, -0.475, 0.402] }],
      [0.5, { fR: -8 }],
      [0.696, { kL: [0.772, 0.551, 0.316], yaw: null, pelvis: null, kR: null, fR: null }],
      [1.13, { kL: [0.772, 0.551, 0.316] }],
      [1.919, {}],
    ] },
    // Bassai Dai 26 (nach dem Editor des Nutzers, geglättet): aus dem Manji-uke kommt die rechte Faust ans linke Ohr und
    // bleibt dort ruhig, solange das rechte Knie oben ist; die linke Hand geht vor dem Körper nach vorn. Erst kurz vor dem
    // Aufstampfen fegt die Faust über das rechte Knie – Arme und Beine enden zusammen. Das hochgezogene Knie zeigt ruhig
    // zur Seite des Schritts, leicht nach vorn, und steht über dem Fuß (der Unterschenkel kippt nicht nach innen)
    'bassai-dai #26': { dur: 0.595, schlag: 0.085, keys: [
      [0, { hL: [0.423, -0.587, 0.089], hR: [-0.465, 0.346, 0.005], eR: [-1, -0.25, -0.1] }],
      [0.376, { hL: [0.09, -0.21, 0.52], hR: [0.127, 0.198, 0.201], eR: [-0.4, -0.8, 0.5] }],
      [0.425, { hL: [0.05, -0.16, 0.54], hR: [0.127, 0.195, 0.201], eR: [-0.4, -0.8, 0.5] }],
      [0.51, { hL: [-0.09, -0.19, 0.48], hR: [0.127, 0.195, 0.201], eR: [0.135, -0.161, 0.562] }],
      // (eR: die Richtung, die der Ellbogen dort von selbst hat, nur ganz schwach – ohne sie schlug der Ellbogen beim Schlag
      // um; mit voller Länge wirkte sie in Bewegung 27 nach, der Ellbogen stand dort bis 13 cm anders)
      [0.595, { hL: [0.215, -0.34, 0], hR: [-0.494, -0.491, 0.059], eR: [-0.035, -0.1, -0.035] }],
    ], koerper: [
      [0, {}],
      [0.25, { kR: [-0.95, 0.3, 0.08] }],
      [0.376, { kR: [-0.91, 0.327, 0.256] }],
      [0.51, { kR: [-0.91, 0.327, 0.256] }],
      [0.595, {}],
    ] },
    // Heian Godan 13 (wie Bassai Dai 26, nach dem Editor des Nutzers): aus dem Oi-zuki kommt die rechte Faust beim Wenden
    // ans linke Ohr und bleibt dort ruhig, die linke Hand geht vor dem Körper nach vorn; erst kurz vor dem Ende fegt die
    // Faust über das rechte Knie. Die Hüfte bleibt bis dahin in der Schrittrichtung und dreht erst mit dem Schlag explosiv
    // in den Kiba-dachi – Füße und Knie drehen mit ihr (gerade Beine, das vordere Knie über dem Fuß, nicht nach außen)
    'heian-godan #13': { dur: 0.8, schlag: 0.1, keys: [
      [0, { hL: [0.215, -0.34, 0], hR: [-0.005, -0.128, 0.516], sR: 1 }],
      // (ruhig: beide Arme gehen in einem Zug in die Haltung – die Faust ans Ohr, die linke Hand nach vorn unten – und bleiben
      // dort, der Ellbogen in einer Richtung; mit Zwischenbildern hielten sie unterwegs an und zitterten, nach dem Nutzer)
      [0.5, { hL: [-0.13, -0.28, 0.37], hR: [0.11, 0.165, 0.16], eR: [0.3, -0.03, 0.52] }, 'io'],
      [0.69, { hL: [-0.13, -0.28, 0.37], hR: [0.11, 0.165, 0.16], eR: [0.3, -0.03, 0.52] }, 'lin'],
      // (Zwischenbild im Schlag: die Faust geht mit Abstand vor dem Rumpf vorbei, der Ellbogen zeigt nach außen unten –
      // auf gerader Bahn vom Ohr zum Knie lag der Unterarm halb im Körper und der Ellbogen knickte weg, nach dem Nutzer)
      [0.725, { hL: [0.05, -0.3, 0.22], hR: [-0.22, -0.17, 0.33], eR: [-0.55, -0.75, 0.1] }],
      // (eR: schwach in der Richtung, die der Ellbogen von selbst hat – wie Bassai Dai 26)
      [0.8, { hL: [0.215, -0.34, 0], hR: [-0.494, -0.491, 0.059], eR: [-0.035, -0.1, -0.035] }],
    ], koerper: [
      // (fL/fR: die Füße drehen mit der Hüfte, der linke bleibt etwas nach außen gedreht wie der hintere Fuß eines
      // Schritts; kL/kR: die Knie zeigen in Richtung ihres Fußes)
      // (das rechte Knie zeigt erst nach der Drehung am linken Bein vorbei nach vorn – vorher zeigte es dabei zum linken Bein,
      // die Oberschenkel gingen durcheinander)
      [0, {}],
      // (yaw: die Wendung läuft aus der gerechneten Drehung – bei 0,3 s noch gut 500°/s – weich in die gehaltene Stellung aus,
      // ohne anzuhalten und ohne zurückzudrehen; Bilder auf einer Kurve, zwischen ihnen gleichmäßig)
      [0.25, {}],
      [0.3, { yaw: -135.1 }],
      [0.3425, { yaw: -114.6 }],
      [0.385, { yaw: -99.9 }],
      [0.398, { fL: 0, fR: 0, kR: [-0.75, -0.65, 0.09] }],
      [0.4275, { yaw: -91 }],
      [0.47, { yaw: -88 }],
      [0.5, { yaw: -88, fL: -17, fR: -50, kL: [-0.819, 0, 0.574], kR: [-0.999, 0, 0.035] }],
      [0.6, { yaw: -88, fL: -42, fR: -75, kL: [-0.819, 0, 0.574], kR: [-0.999, 0, 0.035] }],
      [0.69, { yaw: -88, fL: -53, fR: -86, kL: [-0.819, 0, 0.574], kR: [-0.999, 0, 0.035] }],
      [0.8, {}],
    ] },
  };
  // schlag (Armweg): so viele Sekunden vor seinem Ende beginnt der Schlag. Ist die Bewegung kürzer als dur (schnelleres
  // Tempo), behält er seine Dauer (höchstens die halbe Bewegung), nur der Teil davor wird kürzer – sonst würde der Schlag
  // mitgestaucht und viel zu schnell (Bassai Dai 26 im schnellen Takt: 39 m/s). wegU: Anteil der Bewegung (Dauer D) →
  // Anteil des Armwegs; wegUZ: umgekehrt
  const wegTeile = (aw, D) => {
    if (!aw.schlag || D >= aw.dur) return null;
    return [1 - Math.min(aw.schlag, 0.5 * D) / D, 1 - aw.schlag / aw.dur];
  };
  const wegU = (aw, D, u) => {
    const g = wegTeile(aw, D);
    if (!g) return u;
    const [a, b] = g;
    return u < a ? (u / a) * b : b + ((u - a) / (1 - a)) * (1 - b);
  };
  const wegUZ = (aw, D, v) => {
    const g = wegTeile(aw, D);
    if (!g) return v;
    const [a, b] = g;
    return v < b ? (v / b) * a : a + ((v - b) / (1 - b)) * (1 - a);
  };
  const ARMTEILE = ['hL', 'hR', 'eL', 'eR', 'oL', 'oR', 'pL', 'pR', 'fL', 'fR', 'qL', 'qR', 'sL', 'sR'];
  // Bilder eines Armwegs für E.timeline (t als Anteil; Übergang: erstes Bild keiner, letztes Kime, sonst fließend; viertes
  // Element: teil, Stück der Kurve – siehe bildEin)
  const wegKeys = (aw) => aw.keys.map(([t, p, e, teil], j) => Object.assign({ t: t / aw.dur, e: j === 0 ? undefined : e || (j === aw.keys.length - 1 ? 'kime' : 'fl'), p }, teil ? { teil } : {}));
  // Ein Bild (Pose p) bei Zeit x in sortierte Schlüsselbilder keys ({ t, e, p, teil }) einfügen, ohne das Tempo zu ändern
  // (Bewegungs-Editor): Liegt es in einem fließenden Abschnitt, ist es fließend. Sonst teilt es den Abschnitt: Es bekommt
  // dessen Übergang für das Stück bis zu ihm (teil), das Bild danach den Rest – unverändert läuft die Bewegung dann genau wie
  // vorher. Mit „fließend“ fuhr der Arm am Bild davor erst langsam an und musste danach hinterher (sah aus wie ein Sprung).
  function bildEin(keys, x, p) {
    const j = keys.findIndex((k) => k.t > x);
    if (j <= 0) { keys.push({ t: x, e: 'fl', p }); keys.sort((q, r) => q.t - r.t); return; }
    const A = keys[j - 1];
    const B = keys[j];
    const eB = B.e || 'io';
    // (wie in E.timeline: fließend bzw. Kime nach einem fließenden Bild – dort rechnet eine eigene Kurve)
    if (eB === 'fl' || (eB === 'kime' && j - 1 > 0 && A.e === 'fl')) { keys.splice(j, 0, { t: x, e: 'fl', p }); return; }
    const tp = B.teil || [0, 1];
    const s = tp[0] + ((x - A.t) / (B.t - A.t)) * (tp[1] - tp[0]);
    keys.splice(j, 1, { t: x, e: eB, teil: [tp[0], s], p }, Object.assign({}, B, { e: eB, teil: [s, tp[1]] }));
  }
  // Kreuzschritt aus dem breiten Stand: Anteil der Dauer, in dem erst das Gewicht aufs Standbein geht, wie weit die Hüfte
  // dabei hinüberwandert (Anteil des seitlichen Abstands zum Standfuß) und ab welchem Abstand (Meter) das nötig ist
  // (GEWICHT_U: bis dahin ist die Hüfte drüben; GEWICHT_FUSS: ab da gleitet der Fuß schon am Boden nach innen – er hebt
  // erst ab, wenn das Gewicht drüben ist, sonst reichte das Bein im breiten Stand nicht)
  const GEWICHT_U = 0.5;
  const GEWICHT_FUSS = 0.12;
  const GEWICHT = 0.8;
  const GEWICHT_AB = 0.15;
  const KREUZ = 0.28; // Kreuzschritt: so weit vor bzw. hinter dem Standfuß geht der andere Fuß vorbei (Fußmitten, Meter)
  // Kreuzschritt (Ashi-mae Kosa): die Füße stehen dicht nebeneinander, der kreuzende ein Stück weiter vorn – so eng, wie es
  // geht, ohne dass die Hosenbeine ineinander geraten (aus dem Stand der Figur, S.kosamae). KOSA: so weit stehen die
  // Fußmitten seitlich höchstens auseinander. KVOR: so weit steht der kreuzende Fuß vor dem Standfuß. Die Skizze zeichnet
  // beide Füße auf eine Linie; die Figur setzt den kreuzenden Fuß davor, und der Kiba-dachi danach steht auf der Linie
  // dieses Fußes – mit jedem Kreuzschritt rückt die Kata also um dieses Stück nach vorn
  const KOSA = S.kosamae ? Math.abs(S.kosamae.L.x - S.kosamae.R.x) : 0.3;
  const KVOR = S.kosamae ? Math.abs(S.kosamae.L.z - S.kosamae.R.z) : 0;
  const KOSAST = /ashi-mae kosa$/i;
  // Kosa-dachi (gekreuzter Fuß hinter dem Standfuß): Die Skizze zeichnet die Füße doppelt so weit auseinander wie den Stand
  // (seitlich 0,26 bis 0,44 m statt 0,1 m) – die Figur steht so eng wie im Lexikon (S.kosa). Es rückt der Fuß, der in der
  // nächsten Bewegung weitergeht (meist der gekreuzte; Heian Godan 19 der Standfuß, weil der gekreuzte im Zenkutsu-dachi 20
  // stehen bleibt) – so ändert sich keine andere Stellung
  const KOSADACHI = /kosa-dachi/i;
  // Stampfen aus dem Kreuzschritt (Tekki 2, 8, 22): erst kommt das Knie vor dem Körper hoch, dann stampft der Fuß zur Seite
  const KKNIE = [1, 0.8]; // Richtung des Knies (Anteil nach vorn, zur Seite des Schritts)
  const KHOCH = 0.45; // so hoch kommt der Fuß dabei (Meter; sonst HOCH)
  const KVORN = 0.16; // so weit kommt der Fuß auf halbem Weg vor die gerade Bahn (Meter), statt hinter dem Standfuß
  // vorbeizugehen: die Hüfte rückt dabei mit vor, und nur ein Fuß vor der Hüfte bringt das Knie nach vorn hoch – bliebe er
  // dahinter, zöge das Knie nach hinten
  const NAMI = 0.4; // Namigaeshi: so hoch kommt der Fuß (Meter)

  /* ---------- Rechnen ---------- */
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
  // Standwechsel in zwei Teilen (wechsel, langsame Bewegung): bis zum Anteil a der Zeit schnell 80 % des Weges (einfache
  // Gewichtsverlagerung), dann die letzten 20 % langsam bis zum Ende – ohne Halt dazwischen (gleiche Geschwindigkeit am Übergang)
  const zweiteilig = (a) => (u) => {
    u = clamp(u);
    if (u >= a) { const x = (u - a) / (1 - a); return 0.8 + 0.2 * (1 - (1 - x) * (1 - x)); }
    const x = u / a;
    const m = (0.5 * a) / (1 - a);
    return 0.8 * (x * x * (3 - 2 * x) + m * (x * x * x - x * x));
  };
  // Hüftdrehung bei standErst: mit dem Stand (bis a) zum Anteil STAND_ERST_HUEFTE, der Rest mit den Armen – der beginnt
  // schon bei STAND_ERST_VOR · a, damit die Hüfte zwischen beiden Teilen nicht anhält
  const STAND_ERST_HUEFTE = 0.6;
  const STAND_ERST_VOR = 0.4;
  // Verlauf des zweiten Teils: läuft im ersten Fünftel an (während der Stand noch zu Ende geht) und rollt dann lange und
  // gleichmäßig aus – Tempo ∝ min(x / 0,2, 1) · (1 − x)^1,5, aufsummiert
  const auslauf = (() => {
    const N = 200;
    const h = [0];
    for (let i = 1; i <= N; i++) { const x = (i - 0.5) / N; h.push(h[i - 1] + Math.min(x / 0.2, 1) * Math.pow(1 - x, 1.5)); }
    return (x) => { x = clamp(x) * N; const i = Math.min(N - 1, Math.floor(x)); return lerp(h[i], h[i + 1], x - i) / h[N]; };
  })();
  const standErst = (a, u) => STAND_ERST_HUEFTE * smooth(u / a) + (1 - STAND_ERST_HUEFTE) * auslauf((u - STAND_ERST_VOR * a) / (1 - STAND_ERST_VOR * a));

  const ramp = (a, b, v) => smooth((v - a) / (b - a));
  const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
  const fwd = (deg) => [Math.sin(deg * RAD), Math.cos(deg * RAD)];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mul = (a, s) => [a[0] * s, a[1] * s];
  const mix = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const len = (a) => Math.hypot(a[0], a[1]);
  // (x, z) als komplexe Zahl: Drehstreckung, die den Stand der Figur auf die Füße der Karte legt
  const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const cdiv = (a, b) => { const n = dot(b, b); return [(a[0] * b[0] + a[1] * b[1]) / n, (a[1] * b[0] - a[0] * b[1]) / n]; };
  const rotY = (v, deg) => { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; };
  const mix3 = (a, b, u) => a.map((x, i) => lerp(x, b[i], u));
  // Kurve durch a (u = 0), m (u = 0,5) und b (u = 1)
  const via = (a, m, b, u) => { const c = sub(mul(m, 2), mul(add(a, b), 0.5)); const v = 1 - u; return add(add(mul(a, v * v), mul(c, 2 * u * v)), mul(b, u * u)); };
  // Punkt, den der Körper beim Drehen um den Standfuß sp mitträgt (mitDreh): im Rahmen des Körpers geradewegs von a (Körper
  // in Richtung ya) nach b (Richtung yb), Anteil f, jetzt bei Körperrichtung y
  const getragen = (sp, a, ya, b, yb, f, y) => {
    const ein = (p, w) => { const v = sub(p, sp); return [dot(v, fwd(w)), dot(v, fwd(w + 90))]; };
    const r = mix(ein(a, ya), ein(b, yb), f);
    return add(sp, add(mul(fwd(y), r[0]), mul(fwd(y + 90), r[1])));
  };
  // Schritt: explosiv – kurz anlaufen, mit vollem Tempo durch und hart abbremsen (Kime): nach 55 % der Zeit sind drei
  // Viertel des Weges geschafft, nach 80 % steht die Figur fast; der Rest ist das Einrasten im Stand
  // In den schnellsten Takten (ab 1 s je Bewegung) ist die Zeit schon so knapp, dass die Figur dabei zu schnell würde –
  // dort weich wie früher: anlaufen, zügig durch, am Ende zum Stehen. build() wählt je Takt
  const EXPLOSIV = (u) => { u = clamp(u); return 1 - Math.pow(1 - Math.pow(u, 1.6), 3); };
  const WEICH = (u) => smooth(Math.pow(clamp(u), 1.2));
  let stepEase = EXPLOSIV;
  // Stampfen: Fuß in der ersten Hälfte hoch, kurz oben halten, im letzten guten Viertel immer schneller hinunter
  const SPAET_U = 0.75;
  const stomp = (u) => (u < 0.5 ? smooth(u / 0.5) : u < 0.72 ? 1 : 1 - ((u - 0.72) / 0.28) ** 2);

  /* ---------- Stände und Techniken ---------- */
  const STAND = [[KOSAST, 'kosamae'], [/renoji/i, 'renoji'], [/hizakutsu/i, 'hizaShomen'], [/kosa-dachi/i, 'kosa'], [/ashi-zenkutsu/i, 'ashizk'], [/zenkutsu/i, 'zk'], [/kokutsu/i, 'kk'], [/kiba/i, 'kb'], [/hachiji/i, 'hachiji'], [/musubi/i, 'musubi'], [/heisoku/i, 'heisoku'], [/ashi-dachi/i, 'ashidachi'], [/uho-e$/i, 'kk']];
  // Technik → Ablauf im Lexikon (SK.fig3dDefs) oder eigener Ablauf der Kata (SK.fig3dKata, ohne „xx:“ davor).
  // side: Seite, die dort arbeitet (andere Seite = gespiegelt); from: Zeitpunkt im Ablauf, an dem ausgeholt ist;
  // direkt: ohne Ausholen aus der vorigen Haltung (Stoß); dur: eigene Dauer der ganzen Bewegung (Sekunden),
  // lang: der Ablauf selbst füllt fast die ganze Bewegung (großer Kreis, fließende Folge) – bei langsamen Bewegungen ganz,
  // ohne den ruhigen Vorlauf in die Ausholhaltung (der Ablauf beginnt selbst mit der Haltung davor, Tekki 16);
  // erst: bei zwei Techniken („… + …“) gilt die Seite der zuerst genannten (sonst die der zuletzt genannten);
  // tritt: Fußtritt (siehe TRITT) – die Arme kommen aus dem übrigen Eintrag, ohne def bleiben sie, wie sie sind.
  // koshi: ausgeholt wird im Koshi-kamae (Fäuste gestapelt an der Hüfte der Gegenseite) statt in der Ausholhaltung des
  // Lexikons (Uraken mit Yoko-geri-keage);
  // bis: der Ablauf endet in der Kata schon bei diesem Schlüsselbild (t) – z. B. am Treffer, wenn das Lexikon danach
  // zurückschnappt (Uraken-uchi in Heian Nidan 7, Heian Yondan 6, 9);
  // schnapp: nach dem Treffer schnappt der Arm gleich zurück in die Haltung, aus der der Ablauf beginnt (Uraken);
  // halten: der Oberkörper bleibt im Raum, wie er ist, auch wenn die Füße drehen (Jotai sonomama);
  // vor: die Bewegung hat einen ersten Teil in einem anderen Stand (stand) mit eigener Technik – die Füße stehen dabei schon
  // an ihrem Platz, danach wechselt nur der Stand (Heian Godan 21, 23: Angriff im Zenkutsu-dachi, dann Gewicht zurück);
  // mit stehend (Anteil der Zeit von Teil 1) holt die Figur dafür erst auf dem alten Platz aus, dann kommt der Schritt (21; dreh: so viele Grad dreht die Hüfte dabei schon).
  // bleibt: die Arme bleiben, wie sie sind – nur Blick oder Füße wechseln (Tekki: Kao Migi-muki, Kreuzschritt);
  // offen (mit bleibt): der Oberkörper dreht dabei um so viele Grad zum Blick hin (Bassai Dai 41);
  // (zuvor 'stehen' mit teil1: [Stand, Technik]: erster Teil ohne Hinweis der Kata, Füße und Blick bleiben – Heian Sandan 18)
  // zuvor: die Bewegung hat laut Hinweis der Kata („Teil 1: Stand, Technik“) einen ersten Teil, der als eigene Bewegung
  // davor läuft, zeit Sekunden lang (höchstens knapp die halbe Zählzeit). 'wende': auf der Stelle zur Blickrichtung drehen,
  // die Füße bleiben an ihren alten Plätzen (Bassai Dai 25); 'tritt': Tritt auf dem Standbein der Bewegung, auf halbem Weg
  // der Drehung (Bassai Dai 28: Mikazuki-geri, dann erst der Ellbogen);
  // drehung: langsame Bewegung, deren Hüfte schon nach diesem Anteil fertig gedreht ist (sonst über die ganze Bewegung);
  // kniehoch: beim Fumikomi kommt das Knie erst direkt vor dem Körper am Standbein hoch, hält kurz, dann stampft der Fuß
  // schnell nach vorn (Heian Sandan 12, 14, 16; KV_A, KV_V);
  // heran: der Fuß, der den Platz wechselt, zieht erst zum Standfuß heran und geht von dort hinaus (Halbkreis, Bassai Dai 6);
  // als [vor, seite]: dort steht er so viele Meter (Fußmitten) vor und auf seiner Körperseite neben dem Standfuß, in der
  // neuen Richtung (statt dicht daneben; Bassai Dai 6: mit Abstand vor dem linken Fuß vorbei);
  // vorlauf: die Bewegung beginnt so viele Sekunden vor ihrer Zählzeit, in der Pause nach der Bewegung davor (höchstens so
  // lange, wie die Figur dort steht) – für eine große Bewegung, die bis zur nächsten Zählzeit zu wenig Zeit hätte (Bassai Dai 6);
  // vorBilder: [[u, Arme], …] – eigene Bilder auf dem Weg vor dem Arm-Ablauf (u = Anteil der Bewegung, Werte wie im
  // Bewegungs-Editor; aus dessen Zeile „vor dem Arm-Ablauf (vorBilder) bei u = …“): die Arme laufen fließend hindurch;
  // vorAnteil: u der vorBilder zählt als Anteil des Weges bis zum ersten Bild des Ablaufs – so bleiben sie in jedem Tempo
  // auf dem Weg (Bassai Dai 39); vorDurch: der Arm läuft auch durch das letzte der vorBilder, ohne dort anzuhalten (Kanku Dai 5);
  // sammeln: { bei, pause } – der Fuß kommt mit dem Ausholen an den Standfuß heran (bis Schlüsselbild bei des Ablaufs, mit
  // lang), Füße und Arme halten dort pause Sekunden in der Ausholhaltung an, dann geht der Fuß explosiv mit dem Block in
  // den Stand (Bassai Dai 6: nach dem Schöpfen hinter dem Ohr ausgeholt, Füße noch zusammen, dann Soto-uke)
  // Ein dritter Eintrag beschränkt die Zuordnung auf Stände, Hinweise der Kata (note) oder den Namen der Kata, auf die er
  // passt, mit „#Nummer“ am Ende auch auf eine einzelne Bewegung (der erste passende Eintrag gilt)
  // ruhig: die Haltung geht gleichmäßig über die ganze Bewegung in die Endhaltung (kein Ausholen, kein Kime);
  // voll: die Bewegung füllt die ganze Zeit bis zur nächsten (sonst höchstens 85 %) – für einen ersten Teil, an den der
  // zweite ohne Pause anschließt (Bassai Dai 11, 13: Faust an die Hüfte, dann gleich der Block);
  // stand: eigener Stand der Figur (S.…) statt des Standes aus dem Namen – auch die Fußrichtungen kommen dann von dort;
  // schlag: eigene Dauer (Sekunden) des Teils nach dem Ausholen statt STRIKE – für einen großen Bogen mit Pause davor
  // (Bassai Dai 38, 39: Sukui-uke);
  // ganz: Ablauf des Lexikons samt Beinen und Hüfte (Sprung), ab Schlüsselbild von – er wird an die Plätze der Kata gelegt
  // tobi: der Sprungschritt der Fußarbeit ist ein Sprung mit Flug wie der Tobikomi (Jion 31)
  // wechsel (langsame Bewegung): der Stand wechselt bis zu diesem Anteil der Zeit schnell zu 80 % (Gewichtsverlagerung,
  // die Arme gehen dabei in die Ausholhaltung), der Rest des Standes läuft langsam mit der Armtechnik (Heian Yondan 2);
  // standErst (langsame Bewegung): der Stand ist schon nach diesem Anteil der Zeit ganz eingenommen, die Arme bleiben
  // dabei in der Ausholhaltung (Kakiwake-uke: gekreuzt) und die Hüfte dreht im Raum erst zum Teil (STAND_ERST_HUEFTE); danach
  // öffnen die Arme langsam, und die Hüfte dreht gleichzeitig in ihre Endstellung – beide sind zugleich fertig
  // (Heian Yondan 14, 18) – die Füße, Knie und das Gewicht laufen dabei wie bei einer langsamen Bewegung, nur eben in
  // diesem ersten Teil der Zeit;
  // oeffnen (mit standErst): erst bei diesem Anteil der Bewegung beginnen die Arme aufzugehen, bis dahin bleiben sie in der
  // Ausholhaltung (gekreuzt) – sonst schon bei STAND_ERST_VOR des Stand-Teils (Heian Yondan 14, 18: Wunsch des Nutzers);
  // anteil (langsame Bewegung): eigener Anteil der Zeit bis zur nächsten Ansage statt SLOW;
  // sinken (langsame Bewegung): zum Abschluss geht die Hüfte noch so viele Meter tiefer in den Stand – sie beginnt damit
  // schon, während Arme und Hüftdrehung zu Ende gehen (SINKEN_AB, SINKEN_U), und ist mit der Bewegung fertig (Heian Yondan 14, 18);
  // zwischen (langsame Bewegung): { u, p } – Zwischenbild auf dem Weg in die Ausholhaltung beim Anteil u dieses Weges,
  // p mit Werten der Arme (echte Seiten, Bezug wie im Editor)
  // hanmi: die Hüfte bleibt im Raum stehen, während die Füße wenden (die Hüftdrehung des Ablaufs gilt im Rahmen der
  // Endstellung), und dreht erst mit dem Treffer ein (Heian Yondan 7, 10);
  // spaet: das Gewicht (Hüfte über dem Boden) bleibt hinten, während der Fuß schon absetzt, und kommt erst zum Schluss
  // explosiv nach vorn (SPAET_U), sie sinkt auch erst dann ganz; tiefer: der Stand am Ende ist um so viele Meter tiefer (Heian Yondan 7, 10; Kanku Dai 28, 31);
  // vorn: die Hüfte steht am Ende so viele Meter weiter vorn als im gerechneten Stand (Kanku Dai 19, 24);
  // absetzen: der Fuß aus dem angezogenen Knie (nach einem Tritt) setzt gleich ab und gleitet auf dem Fußballen über den
  // Boden in den Stand, statt in der Luft hinüberzugehen (Heian Yondan 7, 10);
  // hikiteBleibt (mit direkt): die Hand der Gegenseite bleibt beim Wenden im Raum stehen, wo sie ist (vorn), statt mit dem
  // Körper zur Seite zu drehen, und zieht erst mit dem Stoß an die Hüfte (Heian Sandan 10 nach dem Kentsui);
  // bogen (mit direkt): { u, bild } – die arbeitende Hand läuft beim Anteil u des Stoßes durch ihre Lage (mit Ellbogenrichtung)
  // im Schlüsselbild bild des Lexikon-Ablaufs, statt gerade ins Ziel (Yama-zuki, Bassai Dai 33, 35, 37); statt bild geht auch
  // p: { h, e } – Hand und Ellbogenrichtung der Seite des Ablaufs direkt (Bassai Dai 29);
  const TECH = [
    // Jion
    [/teisho .*yoko-uke/i, { def: 'teisho-yoko-uke', side: 'R', from: 0.25 }],
    // (43–45: die Faust steigt vor der Schulter hoch, der Ellbogen dabei unten – an der Körperseite ging sie durch das
    // Schultergelenk, der Ellbogen schlug um; vorBilder stehen auf der Seite der Bewegung)
    [/zenwan .*uchiotoshi/i, { def: 'uchiotoshi-kiba', side: 'R', from: 0.25, vorBilder: [[0.45, { hR: [-0.3, -0.05, 0.22], eR: [-0.5, -0.9, 0.1] }]] }, /· jion #(43|45)$/i],
    [/zenwan .*uchiotoshi/i, { def: 'uchiotoshi-kiba', side: 'R', from: 0.25, vorBilder: [[0.45, { hL: [0.3, -0.05, 0.22], eL: [0.5, -0.9, 0.1] }]] }, /· jion #44$/i],
    [/sokumen jodan morote-uke/i, { def: 'morote-uke-jodan-seite', side: 'L', from: 0.25 }],
    [/gedan-kakiwake/i, { def: 'gedan-kakiwake-faust', side: 'L', from: 0.25 }],
    [/^migi uraken jodan-uchi$/i, { def: 'uraken-jion', side: 'R', from: 0.25 }, /jion/i],
    [/tsuki-uke \+ .*kata-ue-kamae/i, { def: 'tsuki-uke-kata-ue', side: 'L', from: 0.25, erst: true }],
    [/uraken jodan-uchi \+ .*suihei-kamae/i, { def: 'uraken-suihei-jion', side: 'R', from: 0.25, erst: true }, /jion/i],
    [/chichi-mae \+ .*sokumen chudan-zuki/i, { def: 'chichi-mae-zuki', side: 'L', from: 0.25 }],
    [/jodan uchi-uke \+ .*gedan-uke/i, { def: 'manji-uke-kanku', side: 'L', from: 0.25 }, /jion/i],
    // Kanku Dai
    [/hitai-mae-ue/i, { def: 'kanku-himmel', side: 'L', from: 0, lang: true }],
    [/^ryote kafukubu-mae/i, { def: 'kanku-kreis', side: 'L', from: 0, lang: true, dur: 2.0 }],
    [/haiwan .*mune-mae-kamae/i, { def: 'haiwan-mune-mae', side: 'L', from: 0.25, erst: true }],
    // (16, 36: 3 cm tiefer im Stand als gerechnet, nach dem Nutzer – in 16 hält die Figur die Hüfte bis 0,68 m von selbst oben)
    [/jodan-uke \+ .*shuto/i, { def: 'jodan-uke-shuto-gyaku', side: 'R', from: 0.25, lang: true, dur: 0.75, tiefer: 0.096 }, /ashi-zenkutsu gyaku-hanmi; zuvor.* · kanku dai #16$/i],
    [/jodan-uke \+ .*shuto/i, { def: 'jodan-uke-shuto-gyaku', side: 'R', from: 0.25, lang: true, dur: 0.75, tiefer: 0.03 }, /ashi-zenkutsu gyaku-hanmi; zuvor/i],
    // (Kanku Dai 21: die rechte Hand holt von der Hüfte außen vor der Schulter vorbei zum Ohr aus – gerade hinauf ging sie
    // durch das Schultergelenk, der Ellbogen schlug um)
    [/jodan-uke \+ .*shuto/i, { def: 'jodan-uke-shuto-gyaku', side: 'R', from: 0.6, vorBilder: [[0.25, { hR: [-0.36, -0.05, 0.1], eR: [-0.7, -0.6, 0] }]] }, /kanku dai #21$/i],
    [/jodan-uke \+ .*shuto/i, { def: 'jodan-uke-shuto-gyaku', side: 'R', from: 0.6 }, /ashi-zenkutsu gyaku-hanmi/i],
    [/jodan uchi-uke \+ .*gedan-uke/i, { def: 'manji-uke-kanku', side: 'L', from: 0.25 }, /kanku/i],
    // (Kanku Dai 20, 25: die linke Hand geht vom Ohr vor dem Körper hinab, der Ellbogen bleibt dabei unten – ohne das
    // Zwischenbild klappte er auf halbem Weg von vorn nach hinten um)
    [/^saken gedan/i, { def: 'gedan-kamae-renoji', side: 'L', from: 0, erst: true, vorBilder: [[0.5, { hL: [0.08, -0.22, 0.3], eL: [0.7, -0.7, -0.1] }]], vorDurch: true }],
    [/ura-zuki \+ .*hiza-zuchi/i, { tritt: 'hiza-hoch', def: 'ura-zuki-soede', side: 'R', from: 0.25, dur: 0.9 }],
    [/^ude-tate/i, { def: 'ude-tate', side: 'R', from: 0, ruhig: true, stand: 'udetate', dur: 0.7 }],
    [/shuto gedan-uke \+ .*mune-mae-kamae/i, { def: 'shuto-gedan-uke', side: 'L', from: 0.25, erst: true, stand: 'kkTief' }],
    [/uraken .*sokumen jodan tate-mawashi-uchi/i, { def: 'uraken-tate-jodan', side: 'R', from: 0.513 }],
    [/zenwan gedan-uke \+ .*furiage/i, { def: 'zenwan-gedan-furiage', side: 'L', from: 0.25, erst: true }],
    [/^uken otoshi-zuki/i, { def: 'otoshi-zuki-kiba', side: 'R', from: 0.25, direkt: true }],
    [/migi-mawari/i, { bleibt: true }],
    [/^ryoken mune-mae/i, { def: 'ryoken-mune-mae', side: 'L', from: 0 }],
    [/nidan-geri/i, { ganz: 'tc:nidan-geri', side: 'R', von: 1, dur: 1.2 }],
    [/jodan mae-geri-keage/i, { tritt: 'mae-jodan-weit', dur: 0.8 }, /kanku/i],
    // Bassai Dai
    [/soede .*chudan uchi-uke/i, { def: 'soede-uchi-uke', side: 'R', from: 0.25 }],
    // (Bassai Dai 11, 13 und Kanku Dai 7, 9, nach dem Nutzer – schnelle Bewegung: erst geht die Faust des Stoßes an die Hüfte, die Figur steht dabei still im Hachiji-dachi
    // mit gerader Hüfte – dann ohne Pause (lang, kurze dur) mit dem Block Knie in den Hizakutsu und Hüfte eindrehen)
    [/uchi-uke ausholen/i, { def: 'uchi-uke-hiza-ausholen', side: 'R', from: 0, ruhig: true, voll: true, dur: 0.2 }],
    [/chudan uchi-uke/i, { def: 'uchi-uke-hiza-gerade', side: 'R', from: 0.25, lang: true, dur: 0.26, zuvor: 'stehen', teil1: ['Hachiji-dachi', 'Migi Uchi-uke ausholen'], zeit: 0.2 }, /· (bassai dai #11|kanku dai #7)$/i],
    [/chudan uchi-uke/i, { def: 'uchi-uke-hiza-gerade', side: 'R', from: 0.25, lang: true, dur: 0.26, zuvor: 'stehen', teil1: ['Hachiji-dachi', 'Hidari Uchi-uke ausholen'], zeit: 0.2 }, /· (bassai dai #13|kanku dai #9)$/i],
    [/chudan uchi-uke/i, { def: 'uchi-uke-hiza', side: 'R', from: 0.25 }, /hizakutsu.*(bassai|kanku)/i],
    [/chudan soto-uke/i, { def: 'sukui-soto-uke', side: 'R', from: 0, lang: true, dur: 1.15, heran: [0.3, 0.15], vorlauf: 0.8, sammeln: { bei: 0.8, pause: 0.12 } }, /sukui-uke/i],
    [/chudan soto-uke/i, { def: 'mv:soto-uke', side: 'R', from: 0.25 }],
    // Bassai Dai 9: langsam, aber nicht ganz so langsam wie andere langsame Bewegungen (nach dem Nutzer: 2 s statt 3 s)
    [/tate-shuto/i, { def: 'tc:tate-shuto-uke', side: 'L', from: 0.12, lang: true, anteil: 0.4 }, /bassai dai #9$/i],
    // Kanku Dai 5: der linke Fuß zieht aus dem langen Kokutsu-dachi heran (PLATZ_NEU); die Hüfte geht dabei gleich zur Mitte
    // des Hachiji-dachi (mitte) – über den rechten Fuß hätte sie nicht gereicht und sank zum Schluss kurz ab. Arme: eigener
    // Ablauf (rechte Hand zum linken Ohr, Arme kreuzen, rechts innen; dann zusammen Tate-shuto und Hikite, nach dem Nutzer)
    // Fuß und Hüfte (nach dem Nutzer): Der linke Fuß gleitet gleich mit dem Beginn heran (gleitZeit), die Hüfte bleibt dabei
    // tief; erst wenn er steht, richtet sich der Stand langsam auf, während die Arme in ihre Endstellung gehen (tiefBis)
    [/tate-shuto/i, { def: 'kanku-tate-shuto', side: 'L', from: 0, mitte: true, gleitZeit: [0, 0.5], tiefBis: [0.5, 0.65], knieVorn: true,
      // (rechtes Handgelenk gleich zu Beginn gerade – die Fingerrichtung aus dem Haiwan-uke knickte es sonst bis 51° ein; zwei
      // Bilder, sonst schwang die Kurve über null hinaus und knickte es wieder)
      vorBilder: [[0.03, { fR: [0, 0, 0] }], [0.06, { fR: [0, 0, 0] }]], vorDurch: true }, /· kanku dai #5$/i],
    [/tate-shuto/i, { def: 'tc:tate-shuto-uke', side: 'L', from: 0.12, lang: true }],
    [/ryosho chudan tsukami-uke/i, { def: 'tsukami-uke-ryosho', side: 'L', from: 0, lang: true, drehung: 0.4 }],
    [/tsukamiyose \+ .*gedan-kekomi/i, { tritt: 'kekomi-gedan', def: 'tsukamiyose', side: 'R', from: 0, dur: 1.0 }],
    [/morote jodan age-uke/i, { def: 'morote-age-uke', side: 'L', from: 0.25, dur: 0.6, vorlauf: 0.06 }],
    // (Bassai Dai 23: schnell und kraftvoll, nach dem Nutzer 0,55 s statt 0,8 s)
    [/hasami-uchi/i, { def: 'tc:hasami-uchi', side: 'L', from: 0.563, lang: true, dur: 0.55 }],
    // (Kanku Dai 19, 24, nach dem Nutzer: in einem Zug aus dem Manji-uke, tiefer im Stand)
    [/nagashi-uke \+ .*gedan-uchikomi/i, { def: 'nagashi-shuto-kanku', side: 'R', from: 0, lang: true, tiefer: 0.035, vorn: 0.055 }, /kanku/i],
    [/nagashi-uke \+ .*gedan-uchikomi/i, { def: 'nagashi-shuto-gedan', side: 'R', from: 0.25 }],
    [/jodan uchi-uke \+ .*gedan-uke/i, { def: 'manji-uke-heisoku', side: 'L', from: 0.25, zuvor: 'wende', zeit: 1.1, aufrichten: 0.6 }, /heisoku/i],
    [/mae-enpi/i, { def: 'mae-enpi-hand', side: 'R', from: 0.25, zuvor: 'tritt', zeit: 0.6 }, /teil 1: .*mikazuki-geri/i],
    // Bassai Dai 29: aus dem Mae-enpi ohne Ausholen – der rechte Unterarm geht gleich nach unten, die linke Hand schließt
    // zur Faust und kommt an die Innenseite des rechten Ellbogens (erst 30 und 31 wechseln die Arme über Kreuz).
    // Die rechte Faust schlägt gerade nach unten (nach dem Nutzer): auf halbem Weg steht sie unter der Brust, der Ellbogen
    // ist zur Seite nach unten gesunken – ohne das Bild drehte er von vorn (Mae-enpi) über innen nach hinten und schlug um
    [/gedan-uke \+ .*mune-mae-kamae/i, { def: 'gedan-uke-mune-mae', side: 'R', from: 0.25, direkt: true, erst: true, bogen: { u: 0.45, p: { h: [0.0, -0.34, 0.22], e: [-0.35, -0.85, 0.4] } } }, /bassai dai #29$/i],
    [/gedan-uke \+ .*mune-mae-kamae/i, { def: 'gedan-uke-mune-mae-wechsel', side: 'R', from: 0.25, erst: true }, /bassai dai #3[01]$/i],
    [/gedan-uke \+ .*mune-mae-kamae/i, { def: 'gedan-uke-mune-mae', side: 'R', from: 0.25, erst: true }],
    [/koshi-kamae/i, { def: 'koshi-kamae-hanmi', side: 'R', from: 0 }, /ashi-zenkutsu.*bassai/i],
    [/yama-zuki/i, { def: 'tc:yama-zuki', side: 'R', from: 0.25, direkt: true, erst: true, bogen: { u: 0.5, bild: 2 } }],
    // Bassai Dai 39: die linke Faust kommt von der Hüfte – sie steigt vor der Brust hoch (Ellbogen unten), nicht an der
    // Körperseite durch die Schulter, wobei der Ellbogen von hinten nach außen umschlug
    [/gedan sukui-uke/i, { def: 'gedan-sukui-uke', side: 'R', from: 0.25, dur: 1.45, schlag: 0.75,
      vorAnteil: true,
      vorBilder: [[0.45, { hL: [0.23, -0.12, 0.3], eL: [0.6, -1, -0.2] }], [0.85, { hL: [0.21, 0.25, 0.13], eL: [1, -0.4, -0.1] }]] }, /bassai dai #39$/i],
    [/gedan sukui-uke/i, { def: 'gedan-sukui-uke', side: 'R', from: 0.25, dur: 1.45, schlag: 0.75 }],
    // Bassai Dai 41: Blick schon schräg nach links vorn (Kyohan), der Oberkörper öffnet sich dorthin
    [/^rechte hand und rechter fuß/i, { bleibt: true, offen: 25 }],
    // Tekki Shodan
    [/^kao (migi|hidari)-muki \(/i, { bleibt: true }],
    [/fuß kreuzt langsam/i, { bleibt: true }],
    [/sokumen chudan-zuki \+ .*kagi-zuki/i, { def: 'zuki-kagi-zuki', side: 'L', from: 0.25, direkt: true, erst: true }],
    [/kagi-zuki/i, { def: 'tc:kagi-zuki', side: 'R', from: 0.25, direkt: true }],
    [/sokumen chudan kake-uke/i, { def: 'kake-uke-seite', side: 'L', from: 0.25 }, /fumikomi/i],
    [/sokumen chudan kake-uke/i, { def: 'kake-uke-langsam', side: 'L', from: 0, lang: true }, /tekki/i],
    [/koshi-kamae/i, { def: 'koshi-kamae-tekki', side: 'R', from: 0 }, /tekki|bassai|kanku/i],
    [/sokumen .*mae-enpi/i, { def: 'mae-enpi-seite', side: 'R', from: 0.25 }, /kiba/i],
    [/chudan uchi-uke/i, { def: 'uchi-uke-kiba', side: 'R', from: 0.25 }, /kiba/i],
    [/uraken jodan-uchi \+ .*suihei-kamae/i, { def: 'nagashi-uraken', side: 'L', from: 0.16, lang: true, dur: 1.15, erst: true }],
    [/(hidari|migi) zenwan \1 sokumen chudan-uke/i, { def: 'zenwan-uke-gleich', side: 'L', from: 0.25, direkt: true, erst: true }],
    [/zenwan .*sokumen chudan-uke/i, { def: 'zenwan-uke-gegen', side: 'L', from: 0.25, direkt: true, erst: true }],
    // Heian Godan 13: bei der Wendung links herum schwingt der rechte Fuß auf seiner Körperseite um den linken herum
    // (hinter ihm, von der Endstellung aus gesehen) – auf gerader Bahn gingen die Beine durcheinander
    [/gedan-barai/i, { def: 'gedan-barai-kiba', side: 'R', from: 0.25, heran: [-0.3, 0] }, /heian godan #13$/i],
    [/gedan-barai/i, { def: 'gedan-barai-kiba', side: 'R', from: 0.25 }, /kiba/i],
    [/gedan-barai/i, { def: 'mv:gedan-barai', side: 'L', from: 0.25 }],
    // Heian Sandan 18: erst greift die rechte Hand zur Seite des Schritts (Teil 1, Füße bleiben), dann Schritt mit Oi-zuki
    [/oi-zuki/i, { def: 'oi-zuki-greifen', side: 'R', from: 0.25, zuvor: 'stehen', teil1: ['Kiba-dachi', 'Migi offene Hand greift'], zeit: 0.35 }, /heian sandan #18$/i],
    [/offene hand greift/i, { def: 'greifen-sandan', side: 'R', from: 0.25 }],
    [/oi-zuki/i, { def: 'mv:oi-zuki', side: 'R', from: 0.38, direkt: true, hikiteBleibt: true }, /heian sandan #10$/i],
    [/oi-zuki/i, { def: 'mv:oi-zuki', side: 'R', from: 0.38, direkt: true }],
    [/age-uke/i, { def: 'mv:age-uke', side: 'R', from: 0.25 }],
    [/kentsui tate-mawashi-uchi/i, { def: 'tettsui-heian-shodan', side: 'R', from: 0, lang: true, dur: 0.8 }, /heian shodan #4$/i],
    [/kentsui tate-mawashi-uchi/i, { def: 'tc:tettsui-uchi', side: 'R', from: 0.15, lang: true, dur: 1.0 }],
    [/shuto .*uke/i, { def: 'shuto-uke-42', side: 'L', from: 0.25 }, /· bassai dai #42$/i],
    [/shuto .*uke/i, { def: 'tc:shuto-uke', side: 'L', from: 0.25 }],
    // (zwischen: der rechte Arm sinkt aus dem Haiwan-uke von 1 im Bogen vor dem Körper, der Ellbogen geht gleich mit nach unten;
    // Finger in der Linie des Unterarms und Handfläche halb gedreht – sonst schlägt sie von vorn zum Körper um, das Handgelenk knickt)
    [/haiwan/i, { def: 'haiwan-uke-offen', side: 'L', from: 0.25, wechsel: 0.25, zwischen: { u: 0.45, p: { hR: [0.02, -0.02, 0.32], eR: [-0.9, -0.6, 0.3], fR: [0.88, 0.44, 0.19], pR: [0.4, -0.9, 0] } } }, /heian yondan #2$/i],
    [/haiwan/i, { def: 'haiwan-uke-offen', side: 'L', from: 0.25 }, /offenen händen/i],
    [/haiwan/i, { def: 'tc:haiwan-uke', side: 'L', from: 0.25 }],
    [/soto-nagashi-uke/i, { def: 'tc:soto-nagashi-uke', side: 'L', from: 0.513, lang: true, dur: 0.55, erst: true }],
    [/sokumen chudan-zuki/i, { def: 'kokutsu-zuki', side: 'L', from: 0.25, direkt: true }],
    [/yoko-geri-keage/i, { tritt: 'yoko-keage', def: 'uraken-keage', side: 'R', from: 0.3, bis: 0.59, koshi: true, dur: 1.3 }, /· (heian nidan #7|heian yondan #[69]|kanku dai #(27|30))$/i],
    [/yoko-geri-keage/i, { tritt: 'yoko-keage', def: 'tc:uraken-uchi', side: 'R', from: 0.3, bis: 0.59, koshi: true, dur: 1.3 }],
    [/jodan mae-geri-keage/i, { tritt: 'mae-jodan', dur: 0.8 }],
    [/mae-geri-keage/i, { tritt: 'mae-weit', dur: 0.8 }, /jion/i],
    [/mae-geri-keage/i, { tritt: 'mae', dur: 0.8 }],
    [/^(saken|uken) chudan-zuki/i, { def: 'gyaku-zuki', side: 'R', from: 0.25, direkt: true }],
    // (Kanku Dai 15, nach dem Nutzer: 2 cm tiefer im Stand)
    [/shihon-nukite/i, { def: 'tc:nukite', side: 'R', from: 0.25, direkt: true, tiefer: 0.02 }, /· kanku dai #15$/i],
    [/shihon-nukite/i, { def: 'tc:nukite', side: 'R', from: 0.25, direkt: true }],
    [/jodan uchi-uke \+ .*gedan-uke/i, { def: 'manji-uke-21', side: 'L', from: 0.25, vor: { stand: 'Zenkutsu-dachi', def: 'nagashi-shuto-gedan-21', side: 'L', from: 0.25, stehend: 0.5, dreh: 18 } }, /· heian godan #21$/i],
    [/jodan uchi-uke \+ .*gedan-uke/i, { def: 'tc:manji-uke', side: 'L', from: 0.25, vor: { stand: 'Zenkutsu-dachi', def: 'nagashi-shuto-gedan', side: 'L', from: 0.25 } }],
    [/uchi-uke \+ .*gedan-uke/i, { def: 'uchi-gedan-uke', side: 'R', from: 0.25, erst: true }],
    [/chudan uchi-uke/i, { def: 'uchi-uke-gyaku', side: 'R', from: 0.25 }, /gyaku-hanmi/i],
    [/chudan uchi-uke/i, { def: 'uchi-uke-kk', side: 'R', from: 0.25 }, /kokutsu/i],
    [/chudan uchi-uke/i, { def: 'mv:uchi-uke', side: 'R', from: 0.25 }],
    [/sokumen chudan morote-uke/i, { def: 'morote-uke-seite', side: 'R', from: 0.25 }],
    [/morote-uke/i, { def: 'morote-uke-zk', side: 'L', from: 0.25 }, /zenkutsu/i],
    [/morote-uke/i, { def: 'tc:morote-uke', side: 'L', from: 0.25 }],
    [/kentsui .*uchi-mawashi-uchi/i, { def: 'kentsui-uchi-mawashi', side: 'L', from: 0.25 }],
    [/ryokoshi-kamae/i, { def: 'ryokoshi-kamae', side: 'R', from: 0 }],
    [/furi-enpi/i, { def: 'furi-enpi', side: 'R', from: 0.25, kniehoch: true }, /heian sandan/i],
    [/furi-enpi/i, { def: 'furi-enpi', side: 'R', from: 0.25 }],
    [/uraken .*sokumen tate-mawashi-uchi/i, { def: 'uraken-tate', side: 'R', from: 0.513, schnapp: true }],
    [/uraken tate-mawashi-uchi/i, { def: 'uraken-tate-mae', side: 'R', from: 0.513 }],
    [/koho-tsukiage/i, { def: 'tsukiage-enpi', side: 'R', from: 0.25, erst: true }],
    // (Heian Yondan 3: der linke Ellbogen geht aus dem Haiwan-uke außen herum nach unten – die Vorgabe „oben“ von 2 kippte
    // sonst beim Ausblenden in wenigen Tausendstelsekunden nach unten um)
    [/gedan kosa-uke/i, { def: 'gedan-kosa-uke', side: 'L', from: 0.25, vorBilder: [[0.25, { eL: [0.6, 0, 0], eR: [-0.6, -0.4, -0.6] }]] }, /heian yondan #3$/i],
    // (Jion 31: der Sprungschritt aus dem Heisoku-dachi ist gut 1,5 m weit – ein Sprung mit Flug wie der Tobikomi; als
    // Stampfschritt aus dem Stand wie Bassai Dai 1 landete der rechte Fuß weit vorn, während der linke noch stand)
    [/gedan kosa-uke/i, { def: 'gedan-kosa-uke', side: 'L', from: 0.25, tobi: true }, /· jion #31$/i],
    [/gedan kosa-uke/i, { def: 'gedan-kosa-uke', side: 'L', from: 0.25 }],
    [/koshi-kamae/i, { def: 'tc:koshi-kamae', side: 'R', from: 0 }],
    // Heian Yondan 7, 10: nach Uraken und Yoko-geri bleibt der Arm gestreckt vorn, der Fuß setzt gleich ab und gleitet in
    // den Stand, die Hüfte bleibt im Hanmi und dreht erst mit dem Treffer ein
    [/mae-enpi/i, { def: 'mae-enpi-uraken', side: 'R', from: 0, lang: true, hanmi: true, absetzen: true, spaet: true, tiefer: 0.06 }, /· (heian yondan|kanku dai #(28|31)$)/i],
    [/mae-enpi/i, { def: 'mae-enpi-hand', side: 'R', from: 0.25 }],
    [/jodan-uke \+ .*shuto/i, { def: 'jodan-uke-shuto-uchi', side: 'R', from: 0.25, lang: true, dur: 0.9 }],
    [/kakiwake-uke/i, { def: 'kakiwake-uke-spaet', side: 'L', from: 0.22, standErst: 0.3, oeffnen: 0.45, anteil: 0.76, sinken: 0.04 }, /heian yondan|jion/i],
    [/kakiwake-uke/i, { def: 'tc:kakiwake-uke', side: 'L', from: 0.22 }],
    [/hiza-tsuchi/i, { tritt: 'hiza', dur: 0.75 }],
    [/gyaku-zuki/i, { def: 'gyaku-zuki', side: 'R', from: 0.25, direkt: true }],
    [/mizunagare-no-kamae/i, { def: 'tc:mizunagare-no-kamae', side: 'R', from: 0 }],
    [/jodan kosa-uke/i, { def: 'tc:juji-uke', side: 'L', from: 0.25, direkt: true }],
    [/juji chudan osae-uke/i, { def: 'juji-osae-uke', side: 'L', from: 0.25, direkt: true }],
    [/kake-uke/i, { def: 'tc:kake-uke', side: 'L', from: 0.12, lang: true }],
    [/mikazuki-geri/i, { tritt: 'mikazuki-fluss', dur: 0.5 }, /heian godan/i],
    [/mikazuki-geri/i, { tritt: 'mikazuki', dur: 0.5 }],
    [/uho-tsukiage/i, { def: 'uho-tsukiage', side: 'R', from: 0.25, direkt: true }],
    [/jotai sonomama/i, { halten: true }],
  ];
  // Fußtritte: Ablauf im Lexikon bzw. der Kata, side: Bein, das dort tritt; a … b: Zeitspanne im Ablauf vom angezogenen
  // Knie über den Treffer zurück zum angezogenen Knie; an: Anteil der Bewegung bis das Knie angezogen ist;
  // huefte: wie weit Hüftdrehung und Neigung des Tritts gelten (1 = ganz wie im Ablauf, darunter anteilig neben der Haltung
  // der Arme – beim Mae-geri bleibt die Abwehr davor stehen); mit: Anteil des Tritts, bei dem die Technik der Arme trifft;
  // bremst: die Technik der Arme läuft nicht gleichmäßig bis mit, sondern bremst wie der Tritt lange ab (1 − (1 − x)^bremst) –
  // der Tritt ist schon bei gut einem Drittel fast gestreckt; so kommen Faust und Fuß gemeinsam ins Ziel (Uraken mit
  // Yoko-geri-keage, Heian Nidan 7, Heian Yondan 6, 9);
  // kurz, anMin: im schnellen Takt behält der Tritt selbst mindestens kurz Sekunden, solange fürs Anziehen der Anteil
  // anMin bleibt (sonst würde das Bein unglaubwürdig schnell)
  const TRITT = {
    mae: { def: 'mae-geri-chudan', side: 'R', a: 0.27, b: 0.47, an: 0.42, anMin: 0.25, kurz: 0.24, huefte: 0.5 },
    'yoko-keage': { def: 'yoko-geri-keage', side: 'R', a: 0.32, b: 0.68, an: 0.45, anMin: 0.4, kurz: 0.3, huefte: 1, mit: 0.5, bremst: 2, kniefuss: 0 },
    'mae-jodan': { def: 'mae-geri-jodan', side: 'R', a: 0.27, b: 0.47, an: 0.42, anMin: 0.25, kurz: 0.24, huefte: 0.5 },
    // Kanku Dai 17, 22, 37: aus dem Ashi-zenkutsu hat die Hüfte einen weiten Weg bis über den Standfuß – im schnellsten
    // Takt bleibt dafür mehr Zeit (sonst wie mae-jodan)
    'mae-jodan-weit': { def: 'mae-geri-jodan', side: 'R', a: 0.27, b: 0.47, an: 0.42, anMin: 0.4, kurz: 0.24, huefte: 0.5 },
    // Jion 3, 8: ebenso aus dem Zenkutsu-dachi nach dem langsamen Kakiwake-uke (Chudan) – im schnellsten Takt zog das Knie
    // sonst in 0,07 s an und die Hüfte sprang über den Standfuß
    'mae-weit': { def: 'mae-geri-chudan', side: 'R', a: 0.27, b: 0.47, an: 0.42, anMin: 0.4, kurz: 0.24, huefte: 0.5 },
    // Kniestoß: vom Greifen (Knie angehoben) bis zum Treffer – dort bleibt das Knie oben; die Arme kommen aus dem Ablauf selbst
    hiza: { def: 'tc:hiza-geri', side: 'R', a: 0.346, b: 0.543, an: 0.5, anMin: 0.4, kurz: 0.2, huefte: 1, arme: true },
    // Kniestoß mit eigener Technik der Arme (Kanku Dai 42: Ura-zuki): das Knie wie oben, die Hüfte dreht nur halb mit
    'hiza-hoch': { def: 'tc:hiza-geri', side: 'R', a: 0.346, b: 0.543, an: 0.5, anMin: 0.4, kurz: 0.2, huefte: 0.5 },
    // Mikazuki-geri in die offene Hand (Heian Godan 15): der Ablauf steht im Kiba-dachi davor und dreht die Hüfte selbst
    // ein – rahmen: vorne ist deshalb die Körperrichtung vor der Bewegung, erst danach gilt die neue. Die Technik endet
    // mit dem Fuß an der Hand (b = Treffer); die nächste Bewegung setzt ihn von dort ab. Tempo wie im Lexikon (dur 0,5 s,
    // davon gut ein Viertel fürs Anziehen)
    mikazuki: { def: 'mv:mikazuki-geri', side: 'R', a: 0.11, b: 0.25, an: 0.27, anMin: 0.25, kurz: 0.2, huefte: 1, arme: true, rahmen: true },
    // ohne Halt (Heian Godan 15): das Knie kommt beschleunigt hoch (fluss: ohne Abbremsen), der Tritt läuft gleich weiter
    'mikazuki-fluss': { def: 'mv:mikazuki-geri', side: 'R', a: 0.11, b: 0.25, an: 0.27, anMin: 0.25, kurz: 0.2, huefte: 1, arme: true, rahmen: true, fluss: true },
    // Sokuto Gedan-kekomi zur Seite (Bassai Dai 19): Knie hoch, dann schräg nach unten; die Hände ziehen dabei heran und
    // sind am Körper, wenn der Fuß trifft (mit)
    'kekomi-gedan': { def: 'yoko-kekomi-gedan', side: 'R', a: 0.27, b: 0.53, an: 0.45, anMin: 0.4, kurz: 0.3, huefte: 1, mit: 0.35 },
  };
  // Abläufe, die das Lexikon seit der Überarbeitung des Hüfteinsatzes anders zeigt: die freigegebenen Kata behalten die
  // Fassung davor (SK.fig3dKataBisher), bis der Nutzer die neue in der Kata gesehen und abgenommen hat
  // Die Kata stehen auf dem Zenkutsu-dachi des Lexikons vor v1.91.8 (Knie über dem Knöchel; Hüfte und Knie rechnet
  // rearLeg selbst): Stände und Abläufe kommen aus dem eigens dafür gebauten Lexikon (SK.fig3dKataLexikon, erst bei Bedarf)
  let kataLex = null;
  const lex = () => kataLex || (kataLex = SK.fig3dKataLexikon ? SK.fig3dKataLexikon() : { D, KATA: SK.fig3dKata || {}, BISHER: SK.fig3dKataBisher || {}, pose: SK.fig3dPose });
  // ERSATZ: Abläufe, die nur für einen Rechenlauf gelten (Bewegungs-Editor: Arm-Ablauf mit eingefügten Bildern, moment)
  let ERSATZ = null;
  let ERSATZ_WEG = null; // ebenso für Armwege (ARMWEG)
  let ERSATZ_VOR = null; // ebenso: Bilder vor dem Arm-Ablauf ({ 'kata #n': [{ t, d }] }, wie vorBilder)
  // vorBilder: eigene Bilder auf dem Weg vor dem Arm-Ablauf (Start bis zum ersten Bild des Ablaufs, uE): Die Arme laufen
  // fließend durch sie hindurch statt auf dem gerechneten Weg (nur die Arme – Hüfte, Oberkörper und Blick bleiben).
  // bilder: [[u, Arme]] mit u = Anteil der Bewegung
  // Änderung d (Zahlen, Listen) zu P addieren – nur die Werte in nur
  const addD = (P, d, nur) => Object.keys(d).forEach((q) => {
    if (nur && !nur.includes(q)) return;
    if (typeof d[q] === 'number' && typeof P[q] === 'number') P[q] += d[q];
    else if (Array.isArray(d[q]) && Array.isArray(P[q])) P[q] = P[q].map((x, i) => x + (d[q][i] || 0));
  });
  // (durch: auch durch das letzte Bild ohne Halt bis zum Ablauf – sonst hält der Arm dort kurz an; Kanku Dai 5)
  function vorWeg(arms, bilder, uE, durch) {
    const nur = (p) => { const o = {}; ARMTEILE.forEach((q) => (o[q] = p[q])); return o; };
    const keys = [{ t: 0, p: nur(arms(0)) }]
      .concat(bilder.filter(([u]) => u > 1e-3 && u < uE - 1e-3).sort((a, b) => a[0] - b[0]).map(([u, p]) => ({ t: u, p: M(nur(arms(u)), p), e: 'fl' })))
      .concat([Object.assign({ t: uE, p: nur(arms(uE)) }, durch ? { e: 'kime' } : {})]);
    if (keys.length < 3) return arms;
    const tl = E.timeline(keys);
    return (u) => (u >= uE ? arms(u) : M(arms(u), nur(E.full(tl(u)))));
  }
  const defOf = (id) => (ERSATZ && ERSATZ[id]) || lex().BISHER[id] || lex().D[id] || lex().KATA[id];
  // Yoi-Haltung der Kata (Text „yoi“ in den Kata-Daten) → Haltung in SK.fig3dKata
  const YOI = [[/linke handfläche auf dem rücken der rechten hand/i, 'yoi-kafukubu'], [/rechte faust in der .*linken hand/i, 'yoi-faust-in-hand'], [/offene hände vor dem unterbauch/i, 'yoi-kanku'], [/rechte faust vor dem kinn/i, 'yoi-jion']];
  // Naore mit eigenem Ablauf der Arme (nach dem Text naore der Kata): Ablauf (erstes Bild = die Stellung davor) und Dauer in
  // Sekunden (höchstens bis kurz vor den Schluss). Kanku Dai: Sukui, Arme im großen Kreis, gekreuzt vor dem Gesicht
  const NAORE = [[/sukui .*arme kreuzen vor dem gesicht/i, 'naore-kanku', 2.4]];
  // Yoi ohne eigene Haltung (Fäuste vor den Oberschenkeln): Ablauf der Arme aus dem Musubi-dachi (Fäuste kreuzen vor dem
  // Körper, während der linke Fuß geht, dann mit dem rechten auseinander), seine Dauer in Sekunden und der Vorsprung des
  // linken Fußes (Anteil der Dauer: der rechte beginnt dann, der linke steht bei 1 − Vorsprung)
  const YOI_GRUND = ['yoi-grund', 1.5, 0.4];
  // Arme, Hüftdrehung (yaw, bezogen auf die Körperrichtung), Oberkörper und Kopf (look, bezogen auf die Körperrichtung)
  const UP = ['hL', 'hR', 'eL', 'eR', 'oL', 'oR', 'pL', 'pR', 'fL', 'fR', 'qL', 'qR', 'sL', 'sR', 'chest', 'lean', 'roll', 'nod', 'tilt', 'look', 'yaw'];
  // Richtung des Unterarms (Ellbogen → Handgelenk) einer Haltung im Brustrahmen (Bezug der Fingerrichtung fL/fR)
  const unterarm = (up, q) => {
    const P = E.full(up);
    const J = E.solve(P);
    const d = [0, 1, 2].map((i) => J['wrist' + q][i] - J['elbow' + q][i]);
    const c = (P.yaw + P.chest) * RAD;
    const v = [d[0] * Math.cos(c) - d[2] * Math.sin(c), d[1], d[0] * Math.sin(c) + d[2] * Math.cos(c)];
    const l = Math.hypot(...v) || 1;
    return v.map((x) => x / l);
  };
  const upper = (p) => { const f = E.full(p); const o = {}; UP.forEach((k) => (o[k] = f[k])); return o; };
  // Seiten tauschen samt Faustdrehung beim Stoß (die kennt mirror nicht)
  const flip = (p) => { const f = E.full(p); return M(mirror(p), { sL: f.sR, sR: f.sL }); };
  // Seite einer Technik: Hidari/Migi, bei Faust und Hand auch Saken/Uken und Sasho/Usho – die zuletzt genannte (erst: die erste)
  const SEITE = /Hidari|Migi|Saken|Uken|Sasho|Usho/g;
  const sideOf = (tech, erst) => { const m = tech.match(SEITE); return m && /^(Migi|U)/.test(erst ? m[0] : m[m.length - 1]) ? 'R' : 'L'; };

  // Ablauf einer Technik als Funktion w = 0 (ausgeholt) … 1 (Endstellung)
  function track(tech, side) {
    const d = defOf(tech.def);
    let dk = d.keys;
    if (tech.koshi) {
      // Ausholen im Koshi-kamae: beide Fäuste gestapelt an der Hüfte der Gegenseite (wie tc:koshi-kamae) statt der
      // Ausholhaltung des Lexikons – das ersetzt alle Bilder bis from
      const kk = defOf('tc:koshi-kamae').keys[0].p;
      const ko = tech.side === 'R' ? flip(kk) : kk;
      const start = dk.filter((k) => k.t <= tech.from + 1e-9).pop();
      const kf = E.full(ko);
      const arme = {};
      ['hL', 'hR', 'eL', 'eR', 'oL', 'oR', 'pL', 'pR', 'fL', 'fR', 'qL', 'qR', 'sL', 'sR'].forEach((q) => (arme[q] = kf[q]));
      dk = [{ t: tech.from, p: M(start.p, arme) }].concat(dk.filter((k) => k.t > tech.from + 1e-9));
    }
    const keys = dk.map((k) => ({ t: k.t, e: k.e, eGanz: k.eGanz, teil: k.teil, p: side === tech.side ? k.p : flip(k.p) }));
    const tl = E.timeline(keys);
    const t1 = tech.bis || keys[keys.length - 1].t;
    return (w) => upper(tl(lerp(tech.from, t1, clamp(w))));
  }

  // Hüfthöhe im Kiba-dachi nach der Breite der Karte (Knöchel zu Knöchel): Die Knie stehen wie im JKA-Lehrbild über den
  // Zehen (Knie über dem Knöchel, KB_KNIE vor ihm) – je breiter der Stand, desto tiefer die Hüfte. Höchstens so hoch wie im
  // Lexikon (0,84 m breit), höchstens so tief wie KB_TIEF: Die Kata stehen meist 1,0 bis 1,25 m breit (Skizze), dort bleibt
  // die Hüfte auf der Höhe davor (die Knie stehen dann knapp innerhalb der Füße)
  const KB_KNIE = 0.12;
  const KB_TIEF = 0.68;
  function kibaH(w, hoch) {
    const r2 = (w / 2 - HIP) ** 2 + KB_KNIE * KB_KNIE;
    const h = 0.075 + Math.sqrt(0.44 * 0.44 - KB_KNIE * KB_KNIE) + Math.sqrt(Math.max(0, 0.44 * 0.44 - r2));
    return clamp(h, KB_TIEF, hoch);
  }
  // Stand der Figur auf die Füße der Karte legen. m: Stellung der Ansage, stance: Name des Standes
  function lower(m, stance, warn, id, force) {
    let key = force || (STAND.find(([rx]) => rx.test(stance)) || [])[1];
    if (!key) warn.push(`Kein Stand der Figur für „${stance}“ – Hachiji-dachi genommen`);
    const byaw = -m.body;
    const feet = m.f.map((x) => ({ c: [-x[0] * SCALE, x[1] * SCALE], yaw: -x[2], w: x[3] }));
    // Hizakutsu: Stehen die Füße in Körperrichtung hintereinander (Bassai Dai 38, 39), ist es der Stand des Lexikons mit
    // seitlich gedrehter Hüfte; stehen sie nebeneinander (Heian Yondan 11, Bassai Dai 11, 13), der nach vorn gedrehte
    if (key === 'hizaShomen') {
      const d = sub(feet[1].c, feet[0].c);
      const v = fwd(byaw);
      if (Math.abs(dot(d, v)) > Math.abs(d[0] * v[1] - d[1] * v[0])) key = 'hizakutsu';
    }
    let c = E.full(lex().pose.S[key || 'hachiji']);
    if (KNIE[id] && KNIE[id][key]) c = E.full(M(c, { L: { kp: KNIE[id][key] } }));
    // welcher Fuß steht vorne? Passt das nicht zum Stand der Figur (meist links vorne, Kosa-dachi rechts): spiegeln
    const ahead = dot(sub(feet[1].c, feet[0].c), fwd(byaw));
    // Kreuzschritt (Füße nebeneinander, die Beine gekreuzt): der Name sagt, welches Bein vorne kreuzt (Figur: das linke)
    if (key === 'kosamae') { if (/^migi/i.test(stance)) c = E.full(mirror(c)); }
    // Hizakutsu nach vorn mit nebeneinander stehenden Füßen: der Name sagt, welches Knie gebeugt ist (Figur: das linke)
    else if (key === 'hizaShomen' && Math.abs(dot(sub(feet[1].c, feet[0].c), fwd(byaw))) < 0.1) { if (/^migi/i.test(stance)) c = E.full(mirror(c)); }
    else if ((c.L.z - c.R.z > 0.1 && ahead > 0.05) || (c.R.z - c.L.z > 0.1 && ahead < -0.05)) c = E.full(mirror(c));
    const ank = feet.map((ft) => sub(ft.c, mul(fwd(ft.yaw), FOOT_MID)));
    const cr = [c.R.x, c.R.z];
    const a = cdiv(sub(ank[0], ank[1]), sub([c.L.x, c.L.z], cr));
    const dreh = ((DREH[id] || []).find(([rx]) => rx.test(stance)) || [])[1];
    const foot = (F, ft) => {
      // (eigener Stand einer Technik: die Füße zeigen wie im Stand der Figur, nicht wie in der Skizze)
      let rel = force ? F.yaw : wrap(ft.yaw - byaw);
      if (dreh && Math.abs(rel) > dreh) return { c: ft.c, rel: Math.sign(rel) * dreh, y: F.y, pitch: F.pitch, tu: F.tu, kp: [Math.sin(Math.sign(rel) * dreh * RAD), 0.15, Math.cos(dreh * RAD)] };
      // Knie: wie im Stand der Figur vorgegeben, sonst in Fußrichtung (beides bezogen auf die Körperrichtung)
      // (Kokutsu-dachi: die Kniescheibe hinten zeigt so immer genau zur Seite, 90° zur Körperrichtung – auch wo die Karte
      // den hinteren Fuß etwas anders dreht)
      // (eigene Knierichtung dieser Bewegung: FUSSDREH)
      const kn = m.knie && feet[m.knie.i] === ft ? m.knie.rel : null;
      const kp = kn != null ? [Math.sin(kn * RAD), 0.15, Math.cos(kn * RAD)] : Math.hypot(...F.kp) > 0.01 ? F.kp.map((v) => v / Math.hypot(...F.kp)) : [Math.sin(rel * RAD), 0.15, Math.cos(rel * RAD)];
      return { c: ft.c, rel, y: F.y, pitch: F.pitch, tu: F.tu, kp };
    };
    // wie weit die Beine im Stand der Figur gestreckt sind (Anteil der Beinlänge)
    const J = E.solve(c);
    const ext = {};
    ['L', 'R'].forEach((s) => (ext[s] = Math.hypot(...J['hip' + s].map((v, i) => v - J['ankle' + s][i])) / 0.88));
    return { key, rear: c.L.z < c.R.z ? 'L' : 'R', pel: add(ank[1], cmul(a, sub([c.pelvis[0], c.pelvis[2]], cr))), h: key === 'kb' ? kibaH(len(sub(ank[0], ank[1])), c.pelvis[1]) : c.pelvis[1], ext, ank: { L: ank[0], R: ank[1] }, L: foot(c.L, feet[0]), R: foot(c.R, feet[1]), w: [feet[0].w, feet[1].w] };
  }
  // Hüfthöhe einer Stellung: Ein Bein, das im Stand der Figur (fast) gestreckt ist, bleibt es auch – ist der Stand der Karte
  // kürzer oder länger als der der Figur, steht die Hüfte entsprechend höher oder tiefer (sonst knickt das hintere Bein ein)
  function height(low, yaw) {
    const lp = [Math.cos(yaw * RAD), -Math.sin(yaw * RAD)];
    const r = {};
    ['L', 'R'].forEach((s) => (r[s] = len(sub(low.ank[s], add(low.pel, mul(lp, s === 'L' ? HIP : -HIP))))));
    const top = (s, e) => low[s].y + Math.sqrt(Math.max(0.01, e * e * 0.88 * 0.88 - r[s] * r[s]));
    const s = low.ext.L > low.ext.R ? 'L' : 'R';
    const o = s === 'L' ? 'R' : 'L';
    if (low.ext[s] <= STRAIGHT) return low.h;
    // … aber nur in Grenzen: die Skizzen sind mal gestaucht, mal gestreckt, die Hüfte soll trotzdem auf einer Höhe bleiben
    const want = Math.min(top(s, Math.max(low.ext[s], 0.97)), top(o, 0.99));
    // (Hizakutsu nach vorn ist kein tiefer Stand: steht er schmaler als der der Figur – Bassai Dai 11, 13 auf den Plätzen des
    // Hachiji-dachi –, bleibt das andere Bein trotzdem gestreckt und die Hüfte steht höher)
    return low.h > 0.85 || (low.key === 'hizaShomen' && want > low.h + LEVEL) ? want : clamp(want, low.h - LEVEL, low.h + LEVEL);
  }

  // Knie des Beins q, wie Figur3D es rechnet (Oberschenkel und Schienbein je 0,44 m): Hüftgelenk hp (x, z) auf Höhe h,
  // Knöchel an (x, z) auf Höhe y, Kniestellung pole (Welt). Ergebnis: Mitte des Kniekreises, seine Achse und sein Radius
  function kneeCircle(hp, h, an, y) {
    const H = [hp[0], h, hp[1]];
    let d = [an[0] - H[0], y - h, an[1] - H[2]];
    const dist = Math.min(Math.hypot(...d), 0.88 * 0.999);
    const dn = d.map((v) => v / Math.hypot(...d));
    d = dn.map((v) => v * dist);
    const x = dist / 2;
    return { c: H.map((v, i) => v + dn[i] * x), dn, r: Math.sqrt(Math.max(0, 0.44 * 0.44 - x * x)) };
  }
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm3 = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  // Zenkutsu-dachi: Knie über der Fußachse (nicht nach innen gekippt): Kniestellung so, dass das Knie von vorne gesehen
  // senkrecht über der Längsachse des Fußes steht. f: Fußrichtung (Welt, x z). Ergebnis: Kniestellung (Welt) und Knie
  function kneeOverFoot(K, an, f) {
    const side = [f[1], 0, -f[0]];
    const e1 = norm3(((p) => p.map((v, i) => v - K.dn[i] * dot3(p, K.dn)))([f[0], 0.15, f[1]]));
    const e2 = cross3(K.dn, e1);
    const p = dot3(e1, side) * K.r, q = dot3(e2, side) * K.r;
    const want = -((K.c[0] - an[0]) * side[0] + (K.c[2] - an[1]) * side[2]);
    const R = Math.hypot(p, q);
    // höchstens KNIE_AUSSEN Grad aus der Richtung des Fußes heraus drehen
    let phi = 0;
    if (R > 1e-6) {
      const a0 = Math.atan2(q, p), w = Math.acos(clamp(want / R, -1, 1));
      const c1 = wrap((a0 + w) / RAD) * RAD, c2 = wrap((a0 - w) / RAD) * RAD;
      phi = Math.abs(c1) < Math.abs(c2) ? c1 : c2;
      phi = clamp(phi, -KNIE_AUSSEN * RAD, KNIE_AUSSEN * RAD);
    }
    const e = e1.map((v, i) => v * Math.cos(phi) + e2[i] * Math.sin(phi));
    return { pole: e, knee: K.c.map((v, i) => v + e[i] * K.r) };
  }

  // Zenkutsu-dachi: hinteres Bein strecken (REAR), indem die Hüfte entlang der Standlinie nach vorne rückt. Dann das
  // vordere Knie vor bis über den Fußballen (KNIE_VOR): Hüfte weiter vor und so viel tiefer, dass das hintere Bein so
  // gestreckt bleibt (höchstens KNIE_TIEF tiefer). Zuletzt die Kniestellung über die Fußachse. yaw: Hüftdrehung,
  // byaw: Körperrichtung (die Kniestellung der Stellung ist auf sie bezogen)
  function rearLeg(low, yaw, byaw) {
    if (/^kk/.test(low.key)) return kokutsu(low, yaw, byaw);
    if (low.key !== 'zk') return;
    const lp = [Math.cos(yaw * RAD), -Math.sin(yaw * RAD)];
    const s = low.ext.L > low.ext.R ? 'L' : 'R';
    const o = s === 'L' ? 'R' : 'L';
    const hip = (q) => add(low.pel, mul(lp, q === 'L' ? HIP : -HIP));
    const line = sub(low.ank[o], low.ank[s]);
    const axis = mul(line, 1 / len(line));
    const need2 = (REAR * 0.88) ** 2 - (low.h - low[s].y) ** 2;
    const v = sub(hip(s), low.ank[s]);
    const c = dot(v, v) - need2;
    if (need2 > 0 && c < 0) {
      const b = dot(v, axis);
      const room = dot(sub(low.ank[o], hip(o)), axis) - FRONT;
      const x = Math.max(0, Math.min(-b + Math.sqrt(b * b - c), room, 0.25));
      low.pel = add(low.pel, mul(axis, x));
      // reicht das bei einem sehr kurzen Stand nicht (Heian Godan 8–11: knapp 0,8 m), steht die Hüfte etwas höher
      const r2 = dot(sub(hip(s), low.ank[s]), sub(hip(s), low.ank[s]));
      const top = low[s].y + Math.sqrt(Math.max(0, (REAR * 0.88) ** 2 - r2));
      if (top > low.h) low.h = Math.min(top, low.h + RISE);
    }
    const f = fwd(byaw + low[o].rel);
    const an = low.ank[o];
    const knee = () => kneeOverFoot(kneeCircle(hip(o), low.h, an, low[o].y), an, f);
    const vor = () => { const k = knee().knee; return (k[0] - an[0]) * f[0] + (k[2] - an[1]) * f[1]; };
    const h0 = low.h;
    for (let i = 0; i < 80 && vor() < KNIE_VOR; i++) {
      const pel = low.pel, h = low.h;
      low.pel = add(low.pel, mul(axis, 0.005));
      const r = len(sub(hip(s), low.ank[s]));
      low.h = Math.min(low.h, low[s].y + Math.sqrt(Math.max(0, (REAR * 0.88) ** 2 - r * r)));
      if (h0 - low.h > KNIE_TIEF) { low.pel = pel; low.h = h; break; }
    }
    low[o] = Object.assign({}, low[o], { kp: rotY(knee().pole, -byaw) });
  }

  // Kokutsu-dachi: das hintere Knie ist so stark gebeugt wie im Stand der Figur (Lexikon), gleich wie lang die Karte den
  // Stand zeichnet – die Hüfte steht dafür höher oder tiefer, aber höchstens KK_TIEF tiefer als im Stand (vorher blieb sie
  // auf der Höhe des Standes, in langen Ständen wurde das vordere Bein fast gerade und der Stand hoch). Wäre das vordere
  // Bein dann gestreckter als im Stand der Figur, rückt die Hüfte in kleinen Stücken nach vorn, bis es passt (höchstens
  // KK_VOR) – das betrifft vor allem Stände nahe KKMAX
  function kokutsu(low, yaw, byaw) {
    const lpOf = (y) => [Math.cos(y * RAD), -Math.sin(y * RAD)];
    const lp = lpOf(yaw), lpS = lpOf(byaw);
    const s = low.rear;
    const o = s === 'L' ? 'R' : 'L';
    const hip = (q, l = lp) => add(low.pel, mul(l, q === 'L' ? HIP : -HIP));
    const dR = low.ext[s] * 0.88, dF = low.ext[o] * 0.88;
    const line = sub(low.ank[o], low.ank[s]);
    const axis = mul(line, 1 / len(line));
    const tief = low.h - KK_TIEF;
    const hoch = () => { const r = len(sub(hip(s), low.ank[s])); return r < dR * 0.95 ? Math.max(tief, low[s].y + Math.sqrt(dR * dR - r * r)) : null; };
    // (auch mit frontaler Hüfte – so holen Abwehren im Kokutsu-dachi aus, und so dreht sie oft in die nächste Bewegung –
    // soll das vordere Bein noch reichen, sonst sackt die Hüfte dabei ab)
    const vorn = (h) => Math.hypot(len(sub(hip(o), low.ank[o])), h - low[o].y);
    const shomen = (h) => Math.hypot(len(sub(hip(o, lpS), low.ank[o])), h - low[o].y);
    const pel0 = low.pel;
    let h = hoch();
    for (let i = 0; h != null && i < KK_VOR / 0.005 && (vorn(h) > dF || shomen(h) > KK_REICHT); i++) {
      low.pel = add(low.pel, mul(axis, 0.005));
      h = hoch();
    }
    if (h == null) low.pel = pel0;
    else low.h = h;
  }

  // Hand nicht durch den Rumpf: Wechselt eine Hand zwischen zwei Haltungen die Seite (Hüfte → Ohr der anderen Seite), führt
  // der gerade Weg durch die Brust. Vor dem Rumpf (Brustkoordinaten, halbe Ellipse) bleibt sie deshalb mindestens so weit vorn
  // vorn: nur vor dem Rumpf schieben (Armwege mit seitlich, ARMWEG) – seitlich daneben (zMin 0) schob die Regel eine Hand,
  // die knapp hinter der Körpermitte liegt, nach vorn auf die Mitte und ließ sie ab 10 cm dahinter los: Die Hand sprang
  // zurück (Bassai Dai 25, nach dem Nutzer). Sonst bleibt es dabei – die Faust an der Hüfte (Hikite) läge sonst überall anders
  function clear(h, vorn) {
    const fy = ramp(-0.5, -0.4, h[1]) * (1 - ramp(0, 0.15, h[1]));
    const zMin = Math.abs(h[0]) < BODY[0] ? BODY[1] * Math.sqrt(1 - (h[0] / BODY[0]) ** 2) * fy : 0;
    if ((vorn && zMin <= 0) || h[2] >= zMin || h[2] <= -0.1) return h;
    // (zwischen 5 und 10 cm hinter der Mitte weich losgelassen – vorher sprang die Hand dort um bis zu 12 cm: Kanku Dai 16,
    // 21, 36; bis 5 cm dahinter wie bisher)
    const g = ramp(-0.1, -0.05, h[2]);
    return [h[0], h[1], h[2] + (zMin - h[2]) * g];
  }

  /* ---------- Ein Abschnitt: von Stellung A nach Stellung B ---------- */
  // Wie gleitet der Fuß s von A nach B? Liegt der Standfuß auf dem Weg, führt die Bahn dicht an ihm vorbei (Füße kommen
  // zusammen); gleitet der Fuß nur von ihm weg (Ausfallschritt zur Seite), geht er gerade.
  const ankOf = (K, s) => sub(K.low[s].c, mul(fwd(K.byaw + K.low[s].rel), FOOT_MID));
  const drehFuss = (A, B, s) => len(sub(ankOf(B, s), ankOf(A, s))) < 0.03 && Math.abs(wrap(B.byaw + B.low[s].rel - A.byaw - A.low[s].rel)) > 20;
  function footPlan(A, B, s, o, u0, u1, kreuz, heran, ferse) {
    const a = A.low[s].c;
    const b = B.low[s].c;
    const moved = len(sub(b, a)) > 1e-6;
    const plan = { moved, u0, u1, mid: mix(a, b, 0.5), k: 0 };
    // Fuß, der nur über die Ferse dreht (der Knöchel bleibt, nur die Fußmitte rückt mit der Drehung): er hebt nicht ab und
    // dreht um den Knöchel (ferse: nur in Bewegungen in zwei Teilen, Heian Godan 21, 23) – für den anderen Fuß steht er
    if (moved && ferse && drehFuss(A, B, s)) { plan.dreh = true; return plan; }
    // (heran als Platz: auch wenn der Standfuß beim Drehen ein wenig mitrückt – Heian Godan 13)
    if (!moved || (len(sub(B.low[o].c, A.low[o].c)) > 1e-6 && !(ferse && drehFuss(A, B, o)) && !Array.isArray(heran))) return plan;
    // (dreht der andere Fuß nur über die Ferse, geht dieser Fuß mit der Drehung um seinen Knöchel herum – auf der Seite,
    // zu der sich der Körper dreht, mit Abstand für das Bein: Heian Godan 23, Wendung im Heisoku-dachi)
    const um = ferse && drehFuss(A, B, o);
    const sp = um ? ankOf(A, o) : A.low[o].c;
    const ab = sub(b, a);
    const tau = dot(sub(sp, a), ab) / dot(ab, ab);
    const off = sub(add(a, mul(ab, tau)), sp); // vom Standfuß zur Bahn
    // (heran: auch wenn die gerade Bahn weit am Standfuß vorbeiführt – der Fuß beschreibt einen Halbkreis über ihn)
    const k = heran || um ? 1 : ramp(0.05, 0.25, tau) * (1 - ramp(0.75, 0.95, tau)) * (1 - ramp(0.35, 0.7, len(off)));
    if (k <= 0) return plan;
    // Seite, auf der der Fuß vorbeigeht: wie die gerade Bahn; läuft sie genau über den Standfuß, die eigene Körperseite
    const yawMid = lerp(A.byaw, B.byaw, 0.5);
    // (heran als [vor, seite]: so viele Meter vor und seitlich neben dem Standfuß, in der neuen Richtung – dort steht der
    // Körper dann schon, sammeln)
    const platz = Array.isArray(heran);
    const yawN = platz ? B.byaw : yawMid;
    const own = mul([Math.cos(yawN * RAD), -Math.sin(yawN * RAD)], s === 'L' ? 1 : -1);
    let n = len(off) > 0.03 && !um && !platz ? mul(off, 1 / len(off)) : own;
    let pass = um ? UM : PASS;
    if (platz) {
      const q = add(mul(fwd(B.byaw), heran[0]), mul(own, heran[1]));
      pass = len(q);
      n = mul(q, 1 / pass);
    }
    // Kreuzschritt zur Seite (kreuz: +1 vorne, −1 hinten vorbei): der Fuß geht vor bzw. hinter dem Standfuß vorbei, mit
    // Abstand für die ganze Fußlänge
    if (kreuz) { n = mul(fwd(yawMid), kreuz); pass = KREUZ; plan.gerade = true; }
    plan.near = add(sp, mul(n, pass));
    plan.mid = mix(plan.mid, plan.near, k);
    plan.k = k;
    plan.sp = sp;
    return plan;
  }

  function segment(A, B, o) {
    // weg: Verlauf des Schrittes (auch für den Zwischenschritt via), ease kann eine Bewegung eigens setzen (langsam)
    const seg = Object.assign({ A, B, ease: stepEase, weg: stepEase }, o);
    const both = ['L', 'R'].every((s) => len(sub(B.low[s].c, A.low[s].c)) > 1e-6);
    // beide Füße wechseln den Platz (Yoi, Schluss): nacheinander, erst der linke – außer die Bewegung nennt den ersten
    // (first) oder beide gleiten zugleich (gleich: Yori-ashi)
    const first = o.first || 'L';
    // Schritte einer Kata-Bewegung (teilen): der längere Weg bekommt mehr Zeit (mindestens 30 % je Fuß), und die Hüfte
    // wandert mit den Füßen mit statt gleichmäßig voraus – sonst stünde sie mitten in der Bewegung weit neben beiden Füßen
    const way = { L: len(sub(B.low.L.c, A.low.L.c)), R: len(sub(B.low.R.c, A.low.R.c)) };
    const cut = both && o.teilen ? clamp(way[first] / (way.L + way.R), 0.3, 0.7) : 0.5;
    // … rückt dabei ein Fuß nur wenig nach (unter einem halben Meter und weniger als ein Drittel des anderen Wegs – der
    // Drehfuß einer Wendung), geschieht das während des Schritts und nicht davor
    // (ebenso ein Fuß, der nur über die Ferse dreht)
    const nach = both && o.teilen && ((Math.min(way.L, way.R) < 0.5 && 3 * Math.min(way.L, way.R) < Math.max(way.L, way.R)) || (o.ferse && (drehFuss(A, B, 'L') || drehFuss(A, B, 'R'))));
    const gleich = o.gleich || nach;
    if (both && o.teilen && !gleich) seg.share = { L: way.L / (way.L + way.R), R: way.R / (way.L + way.R) };
    // Yori-ashi (gleich): der Fuß in Laufrichtung geht voraus, der andere stößt ab und zieht sofort nach – die Wege
    // überlappen, die Hüfte geht mit beiden mit. Gleiten beide genau zugleich, sieht es aus, als schwebe die Figur
    let lead = null;
    // Vorsprung des vorderen Fußes (Anteil der Dauer); bei einem weiten Yori-ashi (über 0,6 m, Bassai Dai 24) kleiner – sonst
    // stünden die Füße unterwegs weiter auseinander, als die Beine reichen, und die Hüfte sackte ab
    const vsp = o.vsp != null ? o.vsp : both && o.gleich && Math.max(way.L, way.R) > 0.6 ? 0.08 : 0.28;
    if (both && o.gleich) {
      lead = dot(sub(B.low.L.c, A.low.L.c), sub(A.low.L.c, A.low.R.c)) > 0 ? 'L' : 'R';
      seg.share = { L: 0.5, R: 0.5 };
    }
    // Sprungschritt (sprung: der Fuß, der zuerst landet): wie das Yori-ashi mit Vor- und Nachziehen, aber weit und in der Luft
    if (both && o.sprung) {
      lead = o.sprung;
      seg.share = { L: 0.5, R: 0.5 };
      seg.hop = 0.1;
      // Tobikomi: ein richtiger Sprung mit Höhe – die Füße kommen hoch, die Hüfte steigt mit
      if (o.tobi) { seg.hop = 0.34; seg.air = 0.22; }
      // Sprungschritt aus dem aufrechten Stand (Bassai Dai 1 aus dem Yoi): kein Flug – erst kommt das Knie des Fußes, der
      // landet, hoch (die Figur steht dabei auf dem anderen Bein), von dort ein weiter, kraftvoller Stampfschritt nach vorn;
      // der andere Fuß stößt ab und zieht gleich hinter die Ferse nach, mit dem Aufsetzen sinkt die Hüfte in den Stand
      else if (A.low.h > 0.85) {
        seg.ab = { s: lead, tief: A.low.h - 0.05 };
        seg.hop = 0.06;
        const dir = sub(B.low[lead].c, A.low[lead].c);
        const fw = [dir[0] / len(dir), dir[1] / len(dir)];
        seg.knee = { w: (u) => ramp(0, 0.2, u) * (1 - ramp(ST_AUF - 0.12, ST_AUF, u)), [lead]: [fw[0], 0.35, fw[1]] };
      }
    }
    // erst heranziehen, dann der Schritt (HERAN_ERST): die Wendung beginnt erst, wenn der erste Fuß steht
    if (o.heranErst && both && !gleich && !lead) {
      seg.heranErst = cut;
      seg.heranArm = Math.max(o.heranErst, cut + 0.05);
      seg.yawAt = (u) => lerp(A.byaw, B.byaw, smooth(clamp((u - cut) / (1 - cut))));
    }
    seg.feet = {};
    ['L', 'R'].forEach((s) => {
      const [u0, u1] = seg.ab ? (s === lead ? [0, ST_AUF] : [ST_AUF - 0.1, 0.94]) : lead ? (s === lead ? [0, o.tobi ? 0.85 : 1 - vsp] : [o.tobi ? 0.15 : vsp, 1]) : both && !gleich ? (s === first ? [0, cut] : [cut, 1]) : [0, 1];
      seg.feet[s] = footPlan(A, B, s, s === 'L' ? 'R' : 'L', u0, u1, o.kreuz, o.heran, o.ferse);
    });
    // Drehung auf einem Fuß (mitDreh, Kanku Dai Naore): der andere Fuß wird mit dem Körper herumgetragen – im Rahmen des
    // Körpers geht er geradewegs von seinem Platz zum neuen, im Raum kreist er um den Standfuß, auf der eigenen Körperseite.
    // Die Hüfte kreist ebenso mit. Auf gerader Bahn schnitte der Fuß vor dem Standbein durch, die Beine gingen ineinander
    if (o.mitDreh) {
      const s = ['L', 'R'].find((q) => seg.feet[q].moved);
      if (s && !seg.feet[other(s)].moved) Object.assign(seg.feet[s], { k: 0, kreis: A.low[other(s)].c });
    }
    // langsam gleitender Fuß (GLEITEN_NICHT): er gleitet erst, wenn das Gewicht hinübergeht (seg.gleiten: die Angaben dazu,
    // nicht die Option o.gleiten, die Object.assign mitkopiert)
    // (rückt der Standfuß beim Drehen nur ein wenig mit – unter GL_RUECKT Metern, Heian Yondan 14 –, gleitet er dabei mit,
    // ohne abzuheben)
    seg.gleiten = null;
    if (o.gleiten && (!both || Math.min(way.L, way.R) < GL_RUECKT)) {
      const s = ['L', 'R'].find((q) => seg.feet[q].moved && (!both || way[q] >= way[other(q)]));
      if (s) {
        const o2 = other(s);
        // (gleitZeit: eigene Zeit des gleitenden Fußes, Anteile der Bewegung – Kanku Dai 5)
        const gz = o.gleitZeit || (o.erst ? ERST_U : GL_FUSS);
        Object.assign(seg.feet[s], { u0: gz[0], u1: gz[1], gleitet: true });
        if (o.erst && !both) seg.erst = ERST_U[2];
        if (both) seg.feet[o2].gleitet = true;
        seg.gleiten = { s, o: o2, spaet: !both && Math.abs(wrap(B.byaw + B.low[o2].rel - A.byaw - A.low[o2].rel)) <= GL_WENDE };
        // Kreuzschritt (Tekki 7, 21): Die Knie bleiben (von vorne gesehen) über ihren Füßen stehen, nur die Hüfte wandert
        // über das Standbein; danach zieht das andere Bein nach (kreuzKnie, gerechnet mit der fertigen Hüfte)
        if (o.kreuz > 0 && !both) seg.kreuzKnie = { o: o2, s };
        // knieVorn: das Knie des gleitenden Beins zeigt beim Heranziehen in die Richtung, in die der Fuß am Ende zeigt – sonst
        // knickte es in der tiefen Hüfte nach innen ein; nach außen gedrückt sah es nach dem Nutzer falsch aus (Kanku Dai 5)
        if (o.knieVorn && !both) {
          const fw = fwd(B.byaw + B.low[s].rel);
          seg.knee = { w: (u) => smooth(clamp(u / 0.1)) * (1 - smooth(ramp(o.gleitZeit ? o.gleitZeit[1] : 0.5, 0.95, u))), [s]: [fw[0], 0, fw[1]] };
        }
      }
    }
    // Kreuzschritt aus einem breiten Stand (Tekki 7, 21 aus dem Kiba-dachi): erst geht das Gewicht hinüber – die Hüfte
    // wandert zur Seite über das Standbein –, dann löst sich der kreuzende Fuß; sonst stünde die Figur unterwegs mit der
    // Hüfte mitten zwischen den Füßen auf einem Bein und fiele um (aus dem geschlossenen Stand, Tekki 1, entfällt das)
    // (gleitet der Fuß langsam, übernimmt das die Hüfte beim Gleiten)
    if (o.kreuz > 0 && !both && !seg.gleiten) {
      const s = ['L', 'R'].find((q) => seg.feet[q].moved);
      if (s) {
        const sp = A.low[other(s)].c;
        const seite = [Math.cos(A.byaw * RAD), -Math.sin(A.byaw * RAD)];
        const quer = dot(sub(sp, A.low.pel), seite);
        if (Math.abs(quer) > GEWICHT_AB) {
          seg.gewicht = { W: add(A.low.pel, mul(seite, GEWICHT * quer)) };
          seg.feet[s].u0 = GEWICHT_FUSS;
          seg.feet[s].spaet = true;
        }
      }
    }
    // Hüfte: beim Vorbeigleiten über dem Standbein (zwischen den Füßen), sonst gerade hinüber
    const pl = seg.feet.L.k > seg.feet.R.k ? seg.feet.L : seg.feet.R;
    seg.pelMid = mix(A.low.pel, B.low.pel, 0.5);
    // (beim Kreuzschritt zur Seite bleibt sie auf der Linie)
    if (pl.k > 0 && !pl.gerade) seg.pelMid = mix(seg.pelMid, mix(pl.sp, pl.near, 0.5), pl.k);
    // Fumikomi (hoch) in drei Teilen: Erst drehen beide Füße und der Körper auf der Stelle in die Richtung des Schritts.
    // Dann der Schritt mit hohem Knie – beide Knie zeigen geradeaus, keines klappt zur Seite. Erst kurz vor dem
    // Aufstampfen dreht alles zusammen, auch beide Füße, in den neuen Stand ein. Der Blick bleibt dabei, wo er hingehört.
    if (o.hoch) {
      const s = ['L', 'R'].find((q) => seg.feet[q].moved);
      if (s && !both) {
        const dir = sub(B.low[s].c, A.low[s].c);
        const turn = B.byaw - A.byaw;
        // Schrittrichtung als Winkel innerhalb der Drehung (liegt sie außerhalb: das nähere Ende)
        let rel = wrap(Math.atan2(dir[0], dir[1]) / RAD - A.byaw);
        if (turn >= 0 ? rel < -1e-6 : rel > 1e-6) rel += turn >= 0 ? 360 : -360;
        if (Math.abs(rel) > Math.abs(turn)) rel = Math.abs(rel) - Math.abs(turn) < 360 - Math.abs(rel) ? turn : 0;
        const yawMid = A.byaw + rel;
        // p1: bis hier das Eindrehen in die Schrittrichtung (entfällt, wenn der Körper schon so steht); p3: ab hier die Drehung in den Stand
        const p1 = Math.abs(rel) > 5 ? 0.24 : 0;
        // (Knie vor dem Körper: das Eindrehen in den Stand beginnt mit dem Stampfen)
        const p3 = o.knieVor ? p1 + KV_DREH * (1 - p1) : 0.74;
        seg.yawAt = (u) => (u < p1 ? lerp(A.byaw, yawMid, smooth(u / p1)) : u < p3 ? yawMid : lerp(yawMid, B.byaw, smooth((u - p3) / (1 - p3))));
        seg.feet[s].u0 = p1;
        // die Hüfte geht genau mit dem Fuß mit – liefe sie schon beim Eindrehen los, hinge das hintere Bein weit zurück
        seg.share = { L: s === 'L' ? 1 : 0, R: s === 'R' ? 1 : 0 };
        const fw = [dir[0] / len(dir), dir[1] / len(dir)];
        seg.knee = { w: (u) => ramp(0, Math.max(p1, 0.12), u) * (1 - ramp(p3, 1, u)), L: [fw[0], s === 'L' ? 0.3 : 0.15, fw[1]], R: [fw[0], s === 'R' ? 0.3 : 0.15, fw[1]] };
        // Stampfen zur Seite, ohne dass der Körper dreht (Tekki): das Knie kommt vor dem Körper hoch, nur leicht zur Seite des
        // Schritts geneigt; das Knie des Standbeins bleibt, wie es im Stand ist. Aus dem Kreuzschritt heraus (kreuz −1) kommt das
        // Knie höher und gerade vor dem Körper hoch (KKNIE, KHOCH), erst dann stampft der Fuß zur Seite
        const vorn = fwd(A.byaw);
        const [vk, sk] = o.kreuz < 0 ? KKNIE : [1, 0.45];
        if (!p1 && Math.abs(turn) < 5 && Math.abs(dot(fw, vorn)) < 0.5) seg.knee = { w: seg.knee.w, [s]: [vk * vorn[0] + sk * fw[0], 0.5, vk * vorn[1] + sk * fw[1]] };
        if (o.kreuz < 0) {
          seg.feet[s].mid = add(mix(A.low[s].c, B.low[s].c, 0.5), mul(vorn, KVORN));
          seg.hochY = KHOCH;
        }
        seg.lookAbs = [A.byaw + A.up.look, B.byaw + B.up.look];
        if (o.knieVor) {
          // Wo der Fuß hochkommt: auf seiner Spur auf der Höhe des Standfußes (beim Vorbeigehen neben ihm), von dort ein Stück
          // in Schrittrichtung vor – so steht das Knie vor dem Körper auf Hüfthöhe. Die Hüfte steht dabei über dem Standfuß
          const a = A.low[s].c;
          const ab = sub(B.low[s].c, a);
          const sp = A.low[other(s)].c;
          let spur = add(a, mul(ab, clamp(dot(sub(sp, a), ab) / dot(ab, ab), 0, 0.6)));
          const pl = seg.feet[s];
          if (pl.k > 0) spur = mix(spur, pl.near, pl.k);
          const kp = add(spur, mul(fw, Math.min(KV_VOR, 0.6 * len(sub(B.low[s].c, spur)))));
          seg.kv = { s, kp, pk: mix(sp, spur, 0.3) };
          // das Anheben beginnt gleich mit dem Eindrehen – sonst stünde das Bein dazwischen kurz still
          pl.u0 = 0;
        }
      }
    }
    // Gibt nur eines der beiden Bilder die Sohle eines Fußes vor, bekommt das andere die dort von selbst gerechnete –
    // sonst schlüge die Sohle beim Überblenden um (wie in Figur3D.timeline)
    ['L', 'R'].forEach((s) => {
      const has = [A, B].map((K) => !!K.low[s].sole && Math.hypot(...K.low[s].sole) > 0.01);
      if (!has[0] && !has[1]) return;
      const so = [A, B].map((K, i) => (has[i] ? K.low[s].sole : rotY(E.solve(still(K))['sole' + s], -K.byaw)));
      (seg.sole = seg.sole || {})[s] = so;
    });
    return seg;
  }
  // Standbild einer Stellung (ohne Übergang)
  function still(K) {
    const rest = { moved: false, u0: 0, u1: 1 };
    return poseAt({ A: K, B: K, ease: smooth, arms: () => K.up, feet: { L: rest, R: rest }, pelMid: K.low.pel }, 0);
  }

  // Bewegung auf der Stelle mit Zwischenschritt (via der Ansage): hin bis u = 0,45, dann zurück an den Platz
  const hump = (u, ease) => (u < 0.45 ? smooth(u / 0.45) : 1 - ease((u - 0.45) / 0.55));
  // Namigaeshi: der Fuß wird hochgerissen, steht kurz oben und fällt dann immer schneller zurück auf seinen Platz
  const welle = (u) => (u < 0.28 ? smooth(u / 0.28) : u < 0.52 ? 1 : 1 - ((u - 0.52) / 0.48) ** 2);

  // langsam gleitender Fuß, dessen Standknie ruhig in den Stand danach geht (nicht im Kreuzschritt und nicht, wenn die Beine
  // nur im ersten Teil der Zeit laufen – dort führt der Fuß das Knie: Heian Yondan 14, 18)
  const knieRuhig = (seg) => !!(seg.gleiten && !seg.kreuzKnie && !seg.standZeit);
  // Drehung des Knies um das Bein (Achse Hüftgelenk → Knöchel), bezogen auf die Fußrichtung yaw (Grad, positiv: rechts herum
  // um die Achse); KNIE_UEBER: so weit (Grad) darf die waagerechte Richtung des Knies vom Knöchel aus zwischen Anfang und
  // Ende wandern, sonst dreht das ruhige Knie um das Bein (siehe dort)
  const KNIE_UEBER = 90;
  function beinDreh(hip, an, yaw, knee) {
    const ax = norm3(an.map((v, i) => v - hip[i]));
    const perp = (q) => q.map((v, i) => v - ax[i] * dot3(q, ax));
    const f = norm3(perp([Math.sin(yaw * RAD), 0, Math.cos(yaw * RAD)]));
    const d = perp(knee.map((v, i) => v - (hip[i] + an[i]) / 2));
    return Math.atan2(dot3(cross3(f, d), ax), dot3(f, d)) / RAD;
  }
  // Knie des Standbeins beim gleitenden Fuß (knieRuhig): Drehung auf dem Kniekreis über den ganzen Abschnitt, geglättet,
  // wenn sie irgendwo an die Grenze des Kreises stößt (sonst null: die genaue Stelle gilt). KNIE_GLATT: Breite der
  // Glättung (Anteil des Abschnitts), KNIE_GRENZE: ab hier gilt die Stelle als an der Grenze, KNIE_WECHSEL: siehe dort
  const KNIE_GLATT = 0.05;
  const KNIE_GRENZE = 0.97;
  const KNIE_WECHSEL = 25; // Grad: so weit springt die Stelle zwischen zwei Proben höchstens, sonst gilt sie als gewechselt
  function knieGlaetten(seg) {
    const N = 160;
    seg.knieLog = [];
    const roh = [];
    try {
      for (let i = 0; i <= N; i++) {
        seg.knieLog.length = 0;
        poseAt(seg, i / N);
        roh.push(seg.knieLog.length ? seg.knieLog[0] : null);
      }
    } finally { seg.knieLog = null; }
    if (roh.some((r) => !r)) return null;
    // Winkel ohne Sprünge um 360°, dann gaußsch geglättet; der Rest am Anfang und Ende wird gleichmäßig ausgeglichen
    const w = [roh[0].phi];
    for (let i = 1; i <= N; i++) w.push(w[i - 1] + wrap((roh[i].phi - roh[i - 1].phi) / RAD) * RAD);
    // (auch, wenn die Stelle von einer der beiden möglichen zur anderen wechselt: Liegen beide gleich weit vom Ziel, sprang
    // das Knie um bis zu 150° um das Bein – so zuerst in Heian Godan 3, 6, die jetzt KNIE_UEBER rechnet)
    const wechsel = w.some((v, i) => i && Math.abs(v - w[i - 1]) > KNIE_WECHSEL * RAD);
    if (!wechsel && !roh.some((r) => Math.abs(r.x) > KNIE_GRENZE)) return null;
    const sg = KNIE_GLATT * N;
    const g = w.map((_, i) => {
      let su = 0, sw = 0;
      for (let j = Math.max(0, Math.floor(i - 3 * sg)); j <= Math.min(N, Math.ceil(i + 3 * sg)); j++) {
        const f = Math.exp(-0.5 * ((j - i) / sg) ** 2);
        su += f * w[j];
        sw += f;
      }
      return su / sw;
    });
    const d0 = w[0] - g[0], d1 = w[N] - g[N];
    const h = g.map((v, i) => v + d0 * (1 - i / N) + d1 * (i / N));
    return (u) => {
      const q = clamp(u) * N, i = Math.min(N - 1, Math.floor(q));
      return lerp(h[i], h[i + 1], q - i);
    };
  }
  function poseAt(seg, uRoh) {
    const { A, B } = seg;
    // (standZeit: die Arme laufen über die ganze Zeit, Füße, Hüfte und Gewicht schon bis standZeit)
    // (beinZeit: eigener Zeitverlauf der Beine, z. B. Anhalten beim Sammeln)
    const u = seg.standZeit ? clamp(uRoh / seg.standZeit) : seg.beinZeit ? seg.beinZeit(uRoh) : uRoh;
    const eb = seg.ease(u);
    // (drehZeit: eigener Zeitverlauf der Wendung, z. B. schon mit dem Ausholen fertig – sammeln)
    const byaw = seg.yawAt ? seg.yawAt(u) : seg.drehZeit ? lerp(A.byaw, B.byaw, seg.drehZeit(uRoh)) : lerp(A.byaw, B.byaw, eb);
    const up = seg.arms(uRoh);
    const P = { w: [lerp(A.low.w[0], B.low.w[0], eb), lerp(A.low.w[1], B.low.w[1], eb)] };
    UP.forEach((k) => (P[k] = up[k]));
    if (seg.halteHand) {
      // die Hand bleibt im Raum stehen, solange der Körper unter ihr wendet, und geht erst mit dem Stoß ihren Weg
      const { s, uS } = seg.halteHand;
      const f = 1 - smooth(clamp((u - uS) / (1 - uS)));
      // Brustrahmen der Bewegung: jetzt (cn) und der gehaltene (ch, am Anfang der Bewegung, mit dem Stoß zu cn hin)
      const cn = byaw + up.yaw + up.chest;
      const ch = lerp(cn, A.byaw + A.up.yaw + A.up.chest, f);
      const umrechnen = (v) => rotY(v, ch - cn);
      ['h', 'e', 'p', 'f'].forEach((k) => { const v = P[k + s]; if (Array.isArray(v) && (v[0] || v[2])) P[k + s] = umrechnen(v); });
    }
    P.hL = clear(P.hL);
    P.hR = clear(P.hR);
    P.yaw = byaw + up.yaw;
    // erst heranziehen (HERAN_ERST): Hüfte und Schultern bleiben, wie sie stehen, bis der Schritt beginnt – auch wenn die
    // Arme schon ausholen; mit dem Schritt drehen sie bis heranArm in die Stellung des Arm-Ablaufs, gerechnet im Rahmen der
    // Endstellung (nicht der noch wendenden Körperrichtung – sonst nähme sie die Hüfte erst zurück; Bassai Dai 42)
    if (seg.heranErst) {
      const w = smooth(clamp((u - seg.heranErst) / (seg.heranArm - seg.heranErst)));
      // (bis dahin geradewegs zur Stellung des Ablaufs bei heranArm – nicht über dessen frühere Bilder, sonst drehte die Hüfte
      // mit dem Ausholen erst über das Ziel hinaus und wieder zurück)
      const ziel = u < seg.heranArm ? (seg.heranZiel || (seg.heranZiel = seg.arms(seg.heranArm))) : up;
      // (nie zurück gegen die Wendung)
      const h0 = A.byaw + A.up.yaw;
      const sg = Math.sign(B.byaw + B.up.yaw - h0) || 1;
      P.yaw = h0 + sg * Math.max(0, sg * (lerp(h0, B.byaw + ziel.yaw, w) - h0));
      P.chest = lerp(A.up.chest, ziel.chest, w);
    }
    // Kopf: dreht in die neue Richtung voraus, der Körper folgt
    if (seg.lookAbs) P.look = lerp(seg.lookAbs[0], seg.lookAbs[1], eb);
    else P.look = byaw + up.look + clamp(B.byaw - byaw, -LEAD, LEAD) * ramp(0, 0.22, u);
    const prog = (s) => { const pl = seg.feet[s]; return seg.ease(clamp((u - pl.u0) / (pl.u1 - pl.u0))); };
    let pel = via(A.low.pel, seg.pelMid, B.low.pel, seg.share ? seg.share.L * prog('L') + seg.share.R * prog('R') : eb);
    // (Drehung auf einem Fuß, mitDreh: die Hüfte kreist mit dem Körper um den Standfuß)
    const kreis = seg.feet.L.kreis || seg.feet.R.kreis;
    if (kreis) pel = getragen(kreis, A.low.pel, A.byaw, B.low.pel, B.byaw, eb, byaw);
    // Gewicht erst aufs Standbein (Kreuzschritt aus dem Kiba-dachi), dann mit dem Fuß in den Stand; die beiden Teile
    // überlappen ein wenig, damit die Hüfte nicht anhält, bevor der Fuß losgeht
    if (seg.gewicht) {
      const { W } = seg.gewicht;
      const w1 = seg.ease(clamp(u / GEWICHT_U));
      const w2 = seg.ease(clamp((u - GEWICHT_U + 0.05) / (1 - GEWICHT_U + 0.05)));
      pel = add(add(A.low.pel, mul(sub(W, A.low.pel), w1)), mul(sub(B.low.pel, W), w2));
    }
    // Stampfschritt aus dem Stand: die Hüfte bleibt, solange das Knie hochkommt, über dem Standbein und geht dann mit dem
    // Schritt kraftvoll nach vorn
    if (seg.kv) {
      const pl = seg.feet[seg.kv.s];
      const uk = clamp((u - pl.u0) / (pl.u1 - pl.u0));
      pel = add(mix(A.low.pel, seg.kv.pk, kvAuf(uk)), mul(sub(B.low.pel, seg.kv.pk), kvVor(uk)));
    }
    // spaet: Gewicht bleibt hinten (bis SPAET_U ein Viertel des Weges), dann explosiv nach vorn
    if (seg.spaet) pel = mix(A.low.pel, B.low.pel, u < SPAET_U ? 0.25 * smooth(u / SPAET_U) : 0.25 + 0.75 * (1 - Math.pow(1 - (u - SPAET_U) / (1 - SPAET_U), 3)));
    if (seg.ab) pel = mix(A.low.pel, B.low.pel, u < ST_KNIE ? 0.08 * smooth(u / ST_KNIE) : 0.08 + 0.92 * smooth(clamp((u - ST_KNIE) / (0.94 - ST_KNIE))));
    // langsames Heranziehen am Boden: Die Hüfte geht über den Standfuß, aber nur so weit, wie das gleitende Bein in der
    // Höhe, auf der sie gerade ist, reicht (am Anfang mindestens so weit, wie es schon steht – sonst spränge sie); mit dem
    // Heranziehen richtet sie sich auf, zum Schluss geht sie in die Mitte des Standes
    let hG = null;
    if (seg.gleiten) {
      const g = seg.gleiten;
      const pl = seg.feet[g.s];
      const ef = seg.ease(clamp((u - pl.u0) / (pl.u1 - pl.u0)));
      // Knöchel des gleitenden Fußes jetzt (dorthin reicht das Bein) und Knöchel des Standfußes (darüber kommt die Hüfte)
      const ka = mix(sub(ankOf(A, g.s), A.low[g.s].c), sub(ankOf(B, g.s), B.low[g.s].c), ef);
      const fk = add(via(A.low[g.s].c, pl.mid, B.low[g.s].c, ef), ka);
      // (aufrichten: die Hüfte ist schon nach diesem Anteil oben, nicht erst mit dem Fuß – aus dem tiefen Stand knickte sonst
      // das Standbein bis fast auf den Boden ein; Bassai Dai 25)
      // (tiefBis: [Anteil, Höhe] – die Hüfte bleibt bis zu diesem Anteil tief, steigt dabei nur um diesen Teil des
      // Unterschieds – so viel, wie der schmaler werdende Stand braucht, sonst knickte das gleitende Knie weit nach innen
      // ein –, und richtet sich danach langsam auf; Kanku Dai 5)
      const tb = seg.tiefBis;
      hG = lerp(A.low.h, B.low.h, B.low.h < A.low.h ? smooth(clamp(u / GL_SINKEN)) : tb ? tb[1] * smooth(clamp(u / tb[0])) + (1 - tb[1]) * smooth(ramp(tb[0], 1, u)) : seg.aufrichten ? Math.max(ef, smooth(clamp(u / seg.aufrichten))) : ef);
      const fy = lerp(A.low[g.s].y, B.low[g.s].y, ef);
      const wa = smooth(clamp(u / GL_GEWICHT));
      // (reicht das Bein schon im Stand davor kaum, geht die Hüfte nicht weiter vom Fuß weg als dort – erst mit dem Fuß)
      const d0 = len(sub(A.low.pel, ankOf(A, g.s)));
      const rh1 = (seg.erst ? 1 : GL_REICHT) * Math.sqrt(Math.max(0, LEG * LEG - (hG - fy) ** 2)), rh2 = d0 * (1 - ef);
      // (beim Aufrichten geht die eine Grenze weich in die andere über, sonst setzte die Hüfte ruckartig ein: Bassai Dai 25)
      const rh = seg.aufrichten && Math.abs(rh1 - rh2) < GL_RUND ? (rh1 + rh2) / 2 + GL_RUND / 4 + (rh1 - rh2) ** 2 / (4 * GL_RUND) : Math.max(rh1, rh2);
      // (mitte: nicht über den Standfuß, sondern gleich zur Mitte des Standes danach – Kanku Dai 5)
      let p = mix(A.low.pel, seg.mitte ? B.low.pel : ankOf(A, g.o), wa);
      const d = sub(p, fk);
      // (beim Aufrichten die Grenze abgerundet – GL_RUND: so weit um sie herum –, sonst hielt die Hüfte, die schnell zum
      // Standfuß wandert, abrupt an, sobald das gleitende Bein nicht weiter reichte: Bassai Dai 25, nach dem Nutzer)
      const ld = len(d);
      if (seg.aufrichten && ld > rh - GL_RUND && ld < rh + GL_RUND) p = add(fk, mul(d, (ld - (ld - rh + GL_RUND) ** 2 / (4 * GL_RUND)) / ld));
      else if (ld > rh && !seg.mitte) p = add(fk, mul(d, rh / ld));
      // (nicht weiter in Schrittrichtung als ihr Platz im Stand danach – sonst schösse sie im tiefen Stand mit hinterem
      // Gewicht über ihn hinaus und kehrte zum Schluss zurück, das Standknie mit ihr: Heian Yondan 1, 2)
      const sw = sub(B.low[g.s].c, A.low[g.s].c);
      if (len(sw) > 1e-6) {
        const sn = mul(sw, 1 / len(sw));
        const ueber = dot(sub(p, B.low.pel), sn);
        if (ueber > 0) p = sub(p, mul(sn, ueber));
      }
      pel = mix(p, B.low.pel, ramp(seg.erst || GL_DREH, 1, u));
      // das Gewicht liegt dabei auf dem Standbein
      const ws = (g.o === 'L' ? 0 : 1);
      if (!seg.mitte) P.w[ws] = lerp(P.w[ws], 1, wa * (1 - ramp(seg.erst || GL_DREH, 1, u)));
      P.w[1 - ws] = 1 - P.w[ws];
    }
    ['L', 'R'].forEach((s) => {
      const fa = A.low[s];
      const fb = B.low[s];
      const pl = seg.feet[s];
      const uf = clamp((u - pl.u0) / (pl.u1 - pl.u0));
      // (langsames Heranziehen am Boden: der Standfuß dreht erst zum Schluss ein, im Raum gerechnet)
      const steht = seg.gleiten && (seg.gleiten.spaet || seg.erst) && seg.gleiten.o === s;
      // (bleibt das Standknie ruhig – knieRuhig –, dreht der Fuß gleichmäßig mit ihm ein, sonst knickte das Fußgelenk, wenn
      // das Knie schon über der neuen Richtung steht und der Fuß noch in der alten: Heian Yondan 1)
      const ef = pl.moved ? seg.ease(uf) : steht ? (seg.erst ? erstDreh(seg, u) : knieRuhig(seg) ? eb : ramp(GL_DREH, 1, u)) : eb;
      // (standZeit: das Knie des Standfußes dreht mit dem Fuß, nicht schon vorher mit dem Körper – sonst knickt es zur Seite)
      // (erst heranziehen: Fuß und Knie bleiben im Raum, wie sie stehen, bis der Fuß selbst geht – HERAN_ERST)
      const kpDreht = (steht && seg.standZeit) || seg.heranErst;
      let c = pl.moved ? via(fa.c, pl.mid, fb.c, ef) : fa.c;
      if (pl.kreis) c = getragen(pl.kreis, fa.c, A.byaw, fb.c, B.byaw, ef, byaw);
      // (gleitet der Fuß früher fertig als der Körper dreht – gleitZeit –, im Raum gerechnet: sonst drehte er nach dem
      // Ankommen mit dem Körper weiter, Kanku Dai 5)
      let rel = steht || seg.heranErst || (pl.moved && seg.gleitZeit) ? lerp(A.byaw + fa.rel, B.byaw + fb.rel, ef) - byaw : lerp(fa.rel, fb.rel, ef);
      // Drehen über die Ferse: der Knöchel bleibt, die Fußmitte kreist um ihn
      if (pl.dreh) c = add(mix(ankOf(A, s), ankOf(B, s), ef), mul(fwd(byaw + rel), FOOT_MID));
      // Fuß, der den Platz wechselt: gleitet knapp über dem Boden; beim Stampfen (hoch) kommt er mit dem Knie hoch
      const up = pl.moved && seg.hoch ? stomp(uf) : 0;
      let y = lerp(fa.y, fb.y, ef) + (pl.moved && !pl.dreh && !pl.gleitet ? (seg.hoch ? (seg.hochY || HOCH) * up : (seg.hop || LIFT) * (pl.spaet ? Math.pow(Math.sin(Math.PI * ramp(0.35, 1, uf)), 2) : Math.pow(Math.sin(Math.PI * uf), 2))) : 0);
      // Kreuzschritt: der Fuß löst sich beim Kreuzen knapp vom Boden, statt wie ein steifes Bein nachzuschleifen
      if (seg.kreuzKnie && s === seg.kreuzKnie.s) y += KR_HEBEN * Math.pow(Math.sin(Math.PI * ramp(KR_HEBEN_AB, 1, uf)), 2);
      // absetzen: aus dem angezogenen Knie gleich hinunter, dann auf dem Fußballen über den Boden in den Stand
      let ps = 0;
      if (seg.absetzen && pl.moved && fa.y > fb.y + 0.1) {
        const ab = smooth(clamp(uf / AB_U));
        const da = 1 - ramp(0.82, 1, uf);
        y = lerp(fa.y, fb.y + AB_Y * da, ab);
        ps = AB_PITCH * ab * da;
      }
      const v = seg.via && seg.via.s === s ? seg.via : null;
      let wl = null;
      if (v && seg.welle) {
        // Namigaeshi: der Fuß schnellt im Bogen nach innen hoch (Sohle nach innen oben, Knie bleibt außen) und stampft zurück;
        // die Hüfte geht dabei ein wenig zum Standbein und bleibt auf ihrer Höhe
        const hu = welle(u);
        const sg = s === 'L' ? 1 : -1;
        c = mix(fa.c, v.c, hu);
        rel = lerp(fa.rel, v.rel, hu);
        y += NAMI * hu;
        const zum = sub(seg.A.low[s === 'L' ? 'R' : 'L'].c, fa.c);
        pel = add(pel, mul(zum, (0.1 * hu) / len(zum)));
        wl = (F) => ({ pitch: F.pitch - 10 * hu, tu: Math.max(F.tu, hu), kp: mix3(F.kp, rotY([sg, 0.5, 0.6], byaw), hu), sole: hu > 0.02 ? mix3([0, -1, 0], rotY([-sg, 0.5, 0], byaw), hu) : F.sole });
      } else if (v) {
        const hu = hump(u, seg.weg || WEICH);
        c = mix(fa.c, v.c, hu);
        rel = lerp(fa.rel, v.rel, hu);
        y += LIFT * Math.pow(Math.sin(Math.PI * u), 2);
        // das Gewicht geht mit zurück und kommt mit dem Schlag wieder nach vorne
        pel = add(pel, mul(sub(v.c, fa.c), 0.45 * hu));
      }
      const yaw = byaw + rel;
      const ank = sub(c, mul(fwd(yaw), FOOT_MID));
      // Sohle: von selbst (nach unten), außer ein Bild gibt sie vor (angezogenes Knie vor und nach einem Tritt)
      const so = seg.sole && seg.sole[s];
      P[s] = { x: ank[0], z: ank[1], y, yaw, pitch: lerp(fa.pitch, fb.pitch, ef) - 25 * up - ps, tu: lerp(fa.tu, fb.tu, ef), kp: seg.knee && seg.knee[s] ? mix3(rotY(mix3(fa.kp, fb.kp, ef), byaw), seg.knee[s], seg.knee.w(u)) : kpDreht ? rotY(mix3(fa.kp, fb.kp, ef), lerp(A.byaw, B.byaw, ef)) : rotY(mix3(fa.kp, fb.kp, ef), byaw), sole: so ? rotY(mix3(so[0], so[1], ef), byaw) : [0, 0, 0] };
      if (wl) Object.assign(P[s], wl(P[s]));
      // Fumikomi mit dem Knie vor dem Körper: hoch vor dem Körper und ohne Halt weiter, schnell nach vorn und hart hinunter
      if (seg.kv && seg.kv.s === s) {
        const wv = kvVor(uf);
        const hoch = kvHoch(uf);
        const cc = add(mix(fa.c, seg.kv.kp, kvAuf(uf)), mul(sub(fb.c, seg.kv.kp), wv));
        const yw = byaw + lerp(fa.rel, fb.rel, wv);
        const ak = sub(cc, mul(fwd(yw), FOOT_MID));
        Object.assign(P[s], { x: ak[0], z: ak[1], y: lerp(fa.y, fb.y, wv) + KV_Y * hoch, yaw: yw, pitch: lerp(fa.pitch, fb.pitch, wv) - 25 * hoch });
      }
      // Stampfschritt aus dem Stand: Knie hoch (Fuß fast noch über seinem Platz), dann weit nach vorn und hart hinunter
      if (seg.ab && seg.ab.s === s) {
        const q = u < ST_KNIE ? smooth(u / ST_KNIE) : 1;
        const w = clamp((u - ST_KNIE) / (ST_AUF - ST_KNIE));
        const vor = 0.1 * q + 0.9 * smooth(w);
        const hoch = u < ST_KNIE ? q : 1 - w * w;
        const cc = mix(fa.c, fb.c, vor);
        const yw = byaw + lerp(fa.rel, fb.rel, vor);
        const ak = sub(cc, mul(fwd(yw), FOOT_MID));
        Object.assign(P[s], { x: ak[0], z: ak[1], y: lerp(fa.y, fb.y, vor) + ST_HOCH * hoch, yaw: yw, pitch: lerp(fa.pitch, fb.pitch, vor) - 25 * hoch });
      }
    });
    // Hüfthöhe: wie im Stand, aber nie höher, als beide Beine reichen (die Stände der Karte sind verschieden lang)
    let h = lerp(A.low.h, B.low.h, seg.spaet ? (u < SPAET_U ? 0.62 * smooth(u / SPAET_U) : 0.62 + 0.38 * (1 - Math.pow(1 - (u - SPAET_U) / (1 - SPAET_U), 3))) : eb) + (seg.air ? seg.air * Math.pow(Math.sin(Math.PI * u), 2) : 0);
    if (hG != null) h = hG;
    // erst heranziehen: mit dem herangezogenen Fuß richtet sich die Hüfte ein wenig auf, mit dem Schritt sinkt sie wieder
    if (seg.heranErst) h += HERAN_HOCH * (u < seg.heranErst ? smooth(u / seg.heranErst) : 1 - smooth((u - seg.heranErst) / (1 - seg.heranErst)));
    // sinken: B steht schon tiefer – bis SINKEN_AB bleibt die Hüfte auf der Höhe davor, dann sinkt sie
    if (seg.sinken) h += seg.sinken * eb * (1 - ramp(SINKEN_AB, 1, uRoh));
    if (seg.kv) {
      // Knie vor dem Körper: auf dem Standbein nur halb so tief wie im Stand danach, ganz hinunter erst mit dem Stampfen
      const pl = seg.feet[seg.kv.s];
      const uk = clamp((u - pl.u0) / (pl.u1 - pl.u0));
      const hm = lerp(A.low.h, B.low.h, 0.5);
      h = lerp(A.low.h, hm, kvAuf(uk)) + (B.low.h - hm) * kvVor(uk);
    }
    if (seg.ab) {
      // Knie hoch auf dem Standbein (leicht gebeugt), dann sinkt die Hüfte mit dem Aufsetzen in den Stand
      h = u < ST_KNIE ? lerp(A.low.h, seg.ab.tief, smooth(u / ST_KNIE)) : lerp(seg.ab.tief, B.low.h, smooth(clamp((u - ST_KNIE) / (ST_AUF + 0.06 - ST_KNIE))));
    }
    const lp = [Math.cos(P.yaw * RAD), -Math.sin(P.yaw * RAD)];
    ['L', 'R'].forEach((s) => {
      const hip = add(pel, mul(lp, s === 'L' ? HIP : -HIP));
      const r = len(sub([P[s].x, P[s].z], hip));
      // neigt sich der Oberkörper zur Seite (roll), steht ein Hüftgelenk höher – das Bein muss trotzdem reichen (der
      // Zuschlag wächst mit der Neigung bis 10°, sonst ruckte das Knie, wo die Neigung beginnt: Bassai Dai 33, 34, 36)
      const tilt = Math.max(0, (s === 'L' ? -1 : 1) * HIP * Math.sin(up.roll * RAD)) + 0.004 * Math.min(1, Math.abs(up.roll) / 10);
      const reach = P[s].y + Math.sqrt(Math.max(0.01, LEG * LEG - r * r)) - tilt;
      // Knie vor dem Körper (kv): die Grenze weich abgerundet, sonst ruckt die Hüfte, wenn das hintere Bein beim Eindrehen
      // nicht mehr reicht und beim Abheben wieder frei wird (an den Enden der Bewegung hart wie sonst). Beim Aufrichten
      // (aufrichten) nur die Ecke abgerundet (AUF_WEICH: so weit um die Grenze herum): stieß die Hüfte an die Reichweite des
      // Standbeins, hielt das Knie abrupt an (Bassai Dai 25, nach dem Nutzer); weiter darüber und nach dem Aufrichten bleibt
      // das Bein gestreckt wie sonst
      const wk = seg.kv ? ramp(0, 0.12, u) * (1 - ramp(0.88, 1, u)) : 0;
      if (wk > 0) h = lerp(Math.min(h, reach), -KV_WEICH * Math.log(Math.exp(-h / KV_WEICH) + Math.exp(-reach / KV_WEICH)), wk);
      else if (seg.aufrichten && Math.abs(h - reach) < AUF_WEICH && u < seg.aufrichten + 0.1) {
        h = lerp(reach - (reach + AUF_WEICH - h) ** 2 / (4 * AUF_WEICH), Math.min(h, reach), ramp(seg.aufrichten, seg.aufrichten + 0.1, u));
      } else h = Math.min(h, reach);
    });
    P.pelvis = [pel[0], h, pel[1]];
    // Kreuzschritt: Knie von vorne gesehen über dem Knöchel (seitlich im Körperrahmen), nach vorn so weit es das Bein
    // verlangt – das Standknie fällt nicht nach innen, während die Hüfte hinüberwandert
    if (seg.kreuzKnie) {
      const e = [Math.cos(byaw * RAD), 0, -Math.sin(byaw * RAD)];
      const f3 = [Math.sin(byaw * RAD), 0, Math.cos(byaw * RAD)];
      // Kreis, auf dem das Knie zwischen Hüfte und Knöchel liegen kann (Mitte, Radius, Achsen: u1 seitlich, v1 nach vorn)
      const kreis = (q, pelv, yawP) => {
        const lp3 = [Math.cos(yawP * RAD), 0, -Math.sin(yawP * RAD)];
        const hip = [pelv[0] + lp3[0] * (q === 'L' ? HIP : -HIP), pelv[1], pelv[2] + lp3[2] * (q === 'L' ? HIP : -HIP)];
        const an = [P[q].x, P[q].y, P[q].z];
        const d = [an[0] - hip[0], an[1] - hip[1], an[2] - hip[2]];
        const dist = Math.min(Math.hypot(...d), 0.88 * 0.999);
        const dn = norm3(d);
        const u1 = norm3(e.map((v, i) => v - dn[i] * dot3(e, dn)));
        let v1 = cross3(dn, u1);
        if (dot3(v1, f3) < 0) v1 = v1.map((v) => -v);
        return { an, dn, u1, v1, c: hip.map((v, i) => v + dn[i] * dist / 2), r: Math.sqrt(Math.max(0, 0.44 * 0.44 - (dist / 2) ** 2)) };
      };
      // Standbein: das Knie bleibt seitlich, wo es im Stand davor war (über dem Fuß, nicht nach innen, nicht nach außen) –
      // nur die Hüfte wandert darüber; zum Schluss geht es in die Kniestellung des Kreuzschritts
      const o = seg.kreuzKnie.o;
      const wo = 1 - ramp(KR_KNIE[3], 1, u);
      if (wo > 0) {
        const K0 = kreis(o, [A.low.pel[0], A.low.h, A.low.pel[1]], A.byaw + (A.up.yaw || 0));
        const p0 = norm3(rotY(A.low[o].kp, A.byaw));
        const pp = norm3(p0.map((v, i) => v - K0.dn[i] * dot3(p0, K0.dn)));
        const off0 = dot3(K0.c.map((v, i) => v + pp[i] * K0.r - K0.an[i]), e);
        const K = kreis(o, P.pelvis, P.yaw || 0);
        const ue = dot3(K.u1, e);
        if (K.r > 1e-4 && Math.abs(ue) > 1e-4) {
          const cs = clamp(dot3(K.an.map((v, i) => v - K.c[i]), e) + off0, -K.r * Math.abs(ue), K.r * Math.abs(ue)) / (K.r * ue);
          const pole = K.u1.map((v, i) => v * cs + K.v1[i] * Math.sqrt(Math.max(0, 1 - cs * cs)));
          P[o] = Object.assign({}, P[o], { kp: norm3(mix3(wo < 1 ? norm3(rotY(B.low[o].kp, B.byaw)) : norm3(P[o].kp), pole, wo)) });
        }
      }
      // das ziehende Bein: Das Knie bleibt, wie es im Stand ist, bis die Hüfte drüben ist; dann führt es – es beugt sich nach
      // vorn und leicht nach innen zum Standbein, der Fuß folgt; zum Schluss geht es in die Kniestellung des Kreuzschritts
      const sq = seg.kreuzKnie.s;
      const wf = ramp(KR_KNIE[1] - 0.1, KR_KNIE[1] + 0.1, u) * (1 - ramp(KR_KNIE[2], 1, u));
      if (wf > 0) {
        const innen = e.map((v) => v * (sq === 'R' ? 1 : -1));
        const fuehrt = norm3([f3[0] + KR_INNEN * innen[0], 0.35, f3[2] + KR_INNEN * innen[2]]);
        P[sq] = Object.assign({}, P[sq], { kp: norm3(mix3(norm3(P[sq].kp), fuehrt, wf)) });
      }
    }
    // Langsam gleitender Fuß: Das Knie des Standbeins bleibt ruhig – es geht (zum Knöchel gesehen) gleichmäßig von seinem
    // Platz im Stand davor zu dem im Stand danach, statt mit der Körperdrehung oder der wandernden Hüfte erst nach innen
    // oder außen zu schwenken und zum Schluss zurück (Heian Yondan 1, 2)
    // Hüftgelenk wie in der Figur (js/figur3d.js), auch mit seitlich geneigtem Becken (roll) – ohne die Neigung sprang das
    // Knie am Anfang der langsamen Bewegung nach einem Yama-zuki (Bassai Dai 34, 36)
    const hueftGelenk = (Q, o) => {
      const rl = (Q.roll || 0) * RAD, sg = o === 'L' ? HIP : -HIP;
      return [Q.pelvis[0] + Math.cos(Q.yaw * RAD) * Math.cos(rl) * sg, Q.pelvis[1] - Math.sin(rl) * sg, Q.pelvis[2] - Math.sin(Q.yaw * RAD) * Math.cos(rl) * sg];
    };
    if (knieRuhig(seg) && !seg.knieRoh) {
      const o = seg.gleiten.o;
      if (!seg.knieEnden) {
        seg.knieRoh = true;
        // je Ende: Richtung des Knies (vom Knöchel aus, waagerecht) gegenüber der Fußrichtung, sein Abstand waagerecht und
        // seine Höhe über dem Knöchel
        seg.knieEnden = [poseAt(seg, 0), poseAt(seg, 1)].map((Q) => {
          const J = E.solve(Q);
          const an = [Q[o].x, Q[o].y, Q[o].z];
          const k = J['knee' + o].map((v, i) => v - an[i]);
          return { w: wrap(Math.atan2(k[0], k[2]) / RAD - Q[o].yaw), r: Math.hypot(k[0], k[2]), y: k[1], b: beinDreh(J['hip' + o], an, Q[o].yaw, J['knee' + o]) };
        });
        seg.knieRoh = false;
      }
      const [k0, k1] = seg.knieEnden;
      const ek = seg.erst ? erstDreh(seg, u) : eb;
      // (Liegt das Knie am Anfang waagerecht hinter dem Knöchel und am Ende vor ihm – oder umgekehrt –, wanderte seine
      // Richtung über die Seite: Das Knie knickte weit nach außen weg (Heian Godan 3, 6: das vordere Bein, wenn der hintere
      // Fuß heranzieht, nach dem Nutzer). Dann dreht es stattdessen um das Bein gleichmäßig von seiner Stellung davor zu
      // der danach, bezogen auf die Fußrichtung)
      if (Math.abs(wrap(k1.w - k0.w)) > KNIE_UEBER) {
        const hp = hueftGelenk(P, o);
        const ax = norm3([P[o].x - hp[0], P[o].y - hp[1], P[o].z - hp[2]]);
        const f = norm3(((q) => q.map((v, i) => v - ax[i] * dot3(q, ax)))([Math.sin(P[o].yaw * RAD), 0, Math.cos(P[o].yaw * RAD)]));
        const g = cross3(ax, f), b = lerp(k0.b, k1.b, ek) * RAD;
        P[o] = Object.assign({}, P[o], { kp: f.map((v, i) => v * Math.cos(b) + g[i] * Math.sin(b)) });
        return E.full(P);
      }
      const w = (P[o].yaw + lerp(k0.w, k1.w, ek)) * RAD;
      const r = lerp(k0.r, k1.r, ek);
      const ziel = [P[o].x + Math.sin(w) * r, P[o].y + lerp(k0.y, k1.y, ek), P[o].z + Math.cos(w) * r];
      const hp = hueftGelenk(P, o);
      // auf dem Kreis, auf dem das Knie liegen kann, die Stelle in genau dieser Richtung (die dem Ziel nähere)
      const an = [P[o].x, P[o].y, P[o].z];
      const K = kneeCircle([hp[0], hp[2]], hp[1], [an[0], an[2]], an[1]);
      const e1 = norm3(((q) => q.map((v, i) => v - K.dn[i] * dot3(q, K.dn)))(ziel.map((v, i) => v - K.c[i])));
      const e2 = cross3(K.dn, e1);
      const side = [Math.cos(w), 0, -Math.sin(w)];
      const a = dot3(e1, side) * K.r, b = dot3(e2, side) * K.r, R = Math.hypot(a, b);
      // (Reicht der Kreis nicht bis zu dieser Richtung – beim fast gestreckten Bein ist er klein –, die Stelle, die ihr am
      // nächsten kommt. Früher blieb das Knie dann bei der Richtung zum Ziel und sprang beim Wechsel um bis zu 5 cm; und
      // kurz bevor der Kreis nicht mehr reicht, dreht die genaue Stelle sehr schnell (Bassai Dai 25 zuckte beim Aufrichten
      // zweimal, nach dem Nutzer). Stößt der Abschnitt irgendwo an diese Grenze, läuft die Drehung auf dem Kreis deshalb
      // geglättet (KNIE_GLATT, Anfang und Ende bleiben genau); sonst ist sie die genaue Stelle wie bisher)
      let e = e1;
      if (R > 1e-6) {
        const want = -dot3(K.c.map((v, i) => v - an[i]), side);
        const x = want / R;
        const a0 = Math.atan2(b, a), d = Math.acos(clamp(x, -1, 1));
        let phi = [a0 + d, a0 - d].map((q) => wrap(q / RAD) * RAD).sort((q, r) => Math.abs(q) - Math.abs(r))[0];
        if (seg.knieLog) seg.knieLog.push({ phi, x });
        else {
          if (seg.knieGlatt === undefined) seg.knieGlatt = knieGlaetten(seg);
          if (seg.knieGlatt) phi = seg.knieGlatt(uRoh);
        }
        e = e1.map((v, i) => v * Math.cos(phi) + e2[i] * Math.sin(phi));
      }
      P[o] = Object.assign({}, P[o], { kp: e });
    }
    return E.full(P);
  }

  /* ---------- Fußtritte ---------- */
  // Die Tritte des Lexikons stehen auf einem festen Standfuß. Für die Kata wird der Ablauf an den Standfuß der Bodenkarte
  // gelegt: Hüfte und Trittbein behalten ihre Lage zum Standfuß, vorne ist die Körperrichtung der Kata.
  const other = (s) => (s === 'L' ? 'R' : 'L');
  // (x, z) im Bild des Lexikons (x links, z vorne) → Welt, bei Körperrichtung deg
  const rot2 = (v, deg) => { const c = Math.cos(deg * RAD), si = Math.sin(deg * RAD); return [v[0] * c + v[1] * si, -v[0] * si + v[1] * c]; };
  // Ablauf eines Tritts: s Standbein, mid Fußmitte des Standfußes (Welt), rel seine Richtung zur Körperrichtung byaw
  function kicker(tr, kickSide, s, mid, rel, byaw) {
    const d = defOf(tr.def);
    const tl = E.timeline(d.keys.map((k) => ({ t: k.t, e: k.e, teil: k.teil, p: kickSide === tr.side ? k.p : mirror(k.p) })));
    const o = other(s);
    const ankS = sub(mid, mul(fwd(byaw + rel), FOOT_MID));
    // Bild zum Anteil u des Tritts (0 = Knie angezogen, dann Treffer, 1 = Knie wieder angezogen)
    const at = (u) => {
      const p = tl(lerp(tr.a, tr.b, clamp(u)));
      const loc = (x, z) => add(ankS, rot2([x - p[s].x, z - p[s].z], byaw));
      return { p, pel: loc(p.pelvis[0], p.pelvis[2]), ank: loc(p[o].x, p[o].z) };
    };
    // Haltung: Arme der Kata (up), Hüfte und Neigung des Tritts – ganz (huefte 1) oder anteilig; dreht dabei die Hüfte
    // unter stehenden Armen weg, dreht die Brust zum größeren Teil zurück. Neigt sich der Oberkörper zur Seite, bleiben
    // die Hände auf ihrer Höhe. look: Blick zur Körperrichtung, falls die Bodenkarte einen nennt
    const body = (up, p, look) => {
      const f = tr.huefte;
      const yaw = lerp(up.yaw, p.yaw, f);
      const roll = lerp(up.roll, p.roll, f);
      const r = (roll - up.roll) * RAD;
      const hand = (h) => [h[0], (h[1] + h[0] * Math.sin(r)) / Math.cos(r), h[2]];
      return M(up, { yaw, roll, lean: lerp(up.lean, p.lean, f), chest: f < 1 ? up.chest + 0.6 * (up.yaw - yaw) : p.chest, hL: hand(up.hL), hR: hand(up.hR) }, look == null ? null : { look });
    };
    // Knie des Standbeins (kniefuss): zeigt über den Fuß, wie die Karte ihn stellt, nur kniefuss Grad nach außen – mit dem
    // Knie des Lexikons knickte es beim Yoko-geri-keage gut 50° neben den nach vorn zeigenden Fuß weg (Heian Yondan 5, 8;
    // ebenso Heian Nidan 7, Kanku Dai 10, 26, 29, 51)
    const kpS = (p) => {
      const k = p[s].kp;
      if (tr.kniefuss == null) return k;
      return rotY([0, k[1], Math.hypot(k[0], k[2])], rel + (s === 'L' ? tr.kniefuss : -tr.kniefuss));
    };
    // Stellung mit angezogenem Knie (u = 0 vor, 1 nach dem Tritt) als Bild für die Übergänge davor und danach
    const low = (u) => {
      const { p, pel, ank } = at(u);
      const low = { pel, h: p.pelvis[1], w: s === 'L' ? [1, 0] : [0, 1] };
      low[s] = { c: mid, rel, y: p[s].y, pitch: 0, tu: 0, kp: kpS(p) };
      low[o] = { c: add(ank, mul(fwd(byaw + p[o].yaw), FOOT_MID)), rel: p[o].yaw, y: p[o].y, pitch: p[o].pitch, tu: p[o].tu, kp: p[o].kp, sole: p[o].sole };
      return low;
    };
    // Bild des Tritts selbst; arms(u): Haltung der Arme (schon mit body gerechnet)
    const pose = (u, up) => {
      const { p, pel, ank } = at(u);
      const P = { w: s === 'L' ? [1, 0] : [0, 1] };
      UP.forEach((k) => (P[k] = up[k]));
      // (Hände aus dem Rumpf wie in poseAt – sonst sprang die Hikite-Faust beim Übergang in den Tritt und aus ihm um 1 cm)
      P.hL = clear(P.hL);
      P.hR = clear(P.hR);
      P.yaw = byaw + up.yaw;
      P.look = byaw + up.look;
      P.pelvis = [pel[0], p.pelvis[1], pel[1]];
      P[s] = { x: ankS[0], z: ankS[1], y: p[s].y, yaw: byaw + rel, pitch: 0, tu: 0, kp: rotY(kpS(p), byaw), sole: [0, 0, 0] };
      P[o] = { x: ank[0], z: ank[1], y: p[o].y, yaw: byaw + p[o].yaw, pitch: p[o].pitch, tu: p[o].tu, kp: rotY(p[o].kp, byaw), sole: rotY(p[o].sole, byaw) };
      // steht die Hüfte anders als im Lexikon, reicht das gestreckte Bein evtl. nicht ganz bis zum Ziel: Fuß dorthin, wo es hinreicht
      const J = E.solve(E.full(P));
      if (Math.hypot(J['ankle' + o][0] - ank[0], J['ankle' + o][1] - p[o].y, J['ankle' + o][2] - ank[1]) > 1e-4) Object.assign(P[o], { x: J['ankle' + o][0], y: J['ankle' + o][1], z: J['ankle' + o][2] });
      return E.full(P);
    };
    return { at, body, low, pose };
  }

  // Dieselbe Stellung, auf eine andere Körperrichtung bezogen (Füße, Knie, Hüfte und Blick bleiben im Raum, wo sie sind)
  function reframe(K, byaw) {
    const d = byaw - K.byaw;
    const foot = (F) => Object.assign({}, F, { rel: F.rel - d, kp: rotY(F.kp, -d), sole: F.sole ? rotY(F.sole, -d) : F.sole });
    return { low: Object.assign({}, K.low, { L: foot(K.low.L), R: foot(K.low.R) }), byaw, up: M(K.up, { yaw: K.up.yaw - d, look: K.up.look - d }) };
  }

  // Zu lange Stände kürzen (MAXLEN, Zenkutsu-dachi ZKMAX, Kokutsu-dachi KKMAX), zu kurze Zenkutsu-dachi verlängern (MINZK): Jeder Fuß hat einen Platz, solange er stehen bleibt. Ist ein Stand zu lang, rücken
  // seine beiden Plätze aufeinander zu, jeder um die Hälfte – so verteilt sich die Kürzung auf die Stände davor und danach,
  // statt dass ein Fuß allein weit neben der Karte landet. Rei, Yoi und Naore zählen nicht (sie bekommen die Breite der Figur).
  function shorten(steps, id) {
    // Füße, die nur über die Ferse drehen (FERSE): Platz wie davor, die Mitte rückt nur um die Drehung um den Knöchel
    // (Karte: Richtung a zeigt nach [sin a, cos a]; der Knöchel liegt FOOT_MID hinter der Fußmitte) – auch in den Bewegungen
    // danach, in denen der Fuß laut Karte stehen bleibt
    const ferse = steps.map((st, j) => [0, 1].map((i) => j > 0 && st.kind === 'move' && (FERSE[id] || []).some(([rx, s]) => s === 'LR'[i] && rx.test(`${st.stance} #${st.n}`))));
    let changed = false;
    ferse.forEach((x, j) => x.forEach((on, i) => {
      if (!on) return;
      const pf = steps[j - 1].pose.f[i];
      const alt = steps[j].pose.f[i];
      const dir = (a) => [Math.sin(a * RAD), Math.cos(a * RAD)];
      const neu = add(pf, mul(sub(dir(alt[2]), dir(pf[2])), FOOT_MID / SCALE));
      steps = steps.slice();
      for (let q = j; q < steps.length && steps[q].pose && steps[q].pose.f[i][0] === alt[0] && steps[q].pose.f[i][1] === alt[1]; q++) {
        steps[q] = Object.assign({}, steps[q], { pose: Object.assign({}, steps[q].pose, { f: steps[q].pose.f.map((y, w) => (w === i ? neu.concat(y.slice(2)) : y)) }) });
      }
      changed = true;
    }));
    const node = [];
    const pts = [];
    steps.forEach((st, j) => node.push([0, 1].map((i) => {
      const f = st.pose.f[i];
      const pf = j ? steps[j - 1].pose.f[i] : null;
      const neuerPlatz = pf && st.kind === 'move' && (PLATZ_NEU[id] || []).some(([rx, sd]) => sd === 'LR'[i] && rx.test(`${st.stance} #${st.n}`));
      if (pf && pf[0] === f[0] && pf[1] === f[1] && !neuerPlatz) return node[j - 1][i];
      pts.push([f[0], f[1]]);
      return pts.length - 1;
    })));
    for (let pass = 0; pass < 60; pass++) {
      let over = false;
      steps.forEach((st, j) => {
        const f = st.pose.f;
        if (st.kind !== 'move' || !f[0][3] || !f[1][3]) return;
        if (KOSADACHI.test(st.stance) && S.kosa) {
          const nx = node[j + 1];
          const bleibt = [0, 1].map((i) => !!nx && nx[i] === node[j][i]);
          const i = bleibt[0] !== bleibt[1] ? (bleibt[0] ? 1 : 0) : f[0][3] < f[1][3] ? 0 : 1;
          const o = 1 - i;
          const K = E.full(/^hidari/i.test(st.stance) ? mirror(S.kosa) : S.kosa);
          const lexAnk = [[K.L.x, K.L.z], [K.R.x, K.R.z]];
          const rot = cdiv(fwd(-st.pose.body), [0, 1]);
          const A = pts[node[j][o]];
          const ankA = sub([-A[0] * SCALE, A[1] * SCALE], mul(fwd(-f[o][2]), FOOT_MID));
          const c = add(add(ankA, cmul(rot, sub(lexAnk[i], lexAnk[o]))), mul(fwd(-f[i][2]), FOOT_MID));
          const want = [-c[0] / SCALE, c[1] / SCALE];
          if (len(sub(want, pts[node[j][i]])) > 1e-5) {
            pts[node[j][i]] = want;
            over = changed = true;
          }
          return;
        }
        const [a, b] = node[j].map((q) => pts[q]);
        const d = sub(b, a);
        const l = len(d) * SCALE;
        // Renoji-dachi ist ein kurzer Stand: der vordere, leichte Fuß steht nicht so weit weg (nur er rückt heran)
        const reno = /renoji/i.test(st.stance);
        // Tekki: schmalerer Kiba-dachi; der Kreuzschritt bleibt dabei so eng, wie er ist (sonst rückten nur die Plätze im
        // Kiba-dachi zusammen und die Kreuzschritte würden dafür weit)
        const name = `${st.stance} #${st.n}`;
        const eig = (BREITE[id] || []).find(([rx]) => rx.test(name));
        // 'neu': nur der Fuß rückt, der in dieser Bewegung ankommt
        const neu = (e) => {
          if (e && e[2] === 'L') return [1, 0];
          if (e && e[2] === 'R') return [0, 1];
          if (!e || e[2] !== 'neu' || !j) return null;
          const an = [0, 1].filter((i) => node[j][i] !== node[j - 1][i]);
          return an.length === 1 ? (an[0] ? [0, 1] : [1, 0]) : null;
        };
        // 'neben': der ankommende Fuß setzt sich genau neben den stehenden – quer zur Körperrichtung, auf gleicher Höhe
        if (eig && eig[2] === 'neben' && j) {
          const an = [0, 1].filter((i) => node[j][i] !== node[j - 1][i]);
          if (an.length === 1) {
            const i = an[0];
            const r = ((st.pose.body + 90) * Math.PI) / 180;
            const g = (eig[1] / SCALE) * (i ? 1 : -1);
            const s = pts[node[j][1 - i]];
            const want = [s[0] + Math.sin(r) * g, s[1] + Math.cos(r) * g];
            if (len(sub(want, pts[node[j][i]])) > 1e-5) {
              pts[node[j][i]] = want;
              over = changed = true;
            }
            return;
          }
        }
        const lang = (LAENGE[id] || []).find(([rx]) => rx.test(name));
        if (lang && l < lang[1] - 1e-4) {
          const push = mul(d, (lang[1] - l) / l);
          const part = neu(lang) || [0.5, 0.5];
          pts[node[j][0]] = sub(a, mul(push, part[0]));
          pts[node[j][1]] = add(b, mul(push, part[1]));
          over = changed = true;
          return;
        }
        // Zenkutsu-dachi höchstens ZKMAX lang (auch wo die Kata eine eigene Länge hat – Bassai Dai), sonst käme das vordere
        // Knie nicht über den Fuß
        const zk = /zenkutsu/i.test(st.stance) && !/ashi-zenkutsu/i.test(st.stance);
        const max0 = reno ? RENOJI : KOSAST.test(st.stance) ? KOSA : eig ? eig[1] : (KIBA[id] && /kiba/i.test(st.stance) ? KIBA[id] : MAXLEN);
        const kk = /kokutsu/i.test(st.stance);
        // (ein eigener Eintrag in BREITE darf einen Kokutsu-dachi auch länger als KKMAX machen – Heian Sandan 1, 4)
        const max = zk ? Math.min(max0, ZKMAX) : kk && !eig ? Math.min(max0, KKMAX) : max0;
        // ein zu kurzer Zenkutsu-dachi wird länger: beide Plätze rücken je zur Hälfte auseinander
        if (/zenkutsu/i.test(st.stance) && !/ashi-zenkutsu/i.test(st.stance) && l < MINZK - 1e-4) {
          const push = mul(d, (0.5 * (MINZK - l)) / l);
          pts[node[j][0]] = sub(a, push);
          pts[node[j][1]] = add(b, push);
          over = changed = true;
          return;
        }
        if (l <= max + 1e-4) return;
        const cut = mul(d, (l - max) / l);
        // (ein Fuß, der nur über die Ferse dreht, bleibt an seinem Platz)
        const part = reno ? (f[0][3] < f[1][3] ? [1, 0] : [0, 1]) : ferse[j][0] ? [0, 1] : ferse[j][1] ? [1, 0] : neu(eig) || [0.5, 0.5];
        pts[node[j][0]] = add(a, mul(cut, part[0]));
        pts[node[j][1]] = sub(b, mul(cut, part[1]));
        over = changed = true;
      });
      if (!over) break;
    }
    // erst heranziehen (HERAN_ERST): der Fuß setzt sich genau neben den stehenden, der Stand rückt mit
    steps.forEach((st, j) => {
      const he = j && st.kind === 'move' && (HERAN_ERST[id] || []).find(([rx]) => rx.test(`${st.stance} #${st.n}`));
      if (!he) return;
      const i = he[1] === 'R' ? 1 : 0;
      const o = 1 - i;
      const pf = steps[j - 1].pose.f[o];
      const r = ((pf[2] + 90) * Math.PI) / 180;
      const g = (HERAN_NEBEN / SCALE) * (i ? 1 : -1);
      const s = pts[node[j - 1][o]];
      const d = sub([s[0] + Math.sin(r) * g, s[1] + Math.cos(r) * g], pts[node[j][i]]);
      pts[node[j][i]] = add(pts[node[j][i]], d);
      pts[node[j][o]] = add(pts[node[j][o]], d);
      changed = true;
    });
    // (FUSSDREH: nur die Richtung des Fußes in dieser Bewegung, um seine Mitte – sein Platz bleibt; über die Ferse gedreht
    // stand er in der nächsten Bewegung nicht mehr genau dort, und beim Mae-geri von dort sackte die Hüfte ab: Kanku Dai 17)
    const dreh = steps.map((st) => {
      const fd = st.kind === 'move' && st.pose && (FUSSDREH[id] || []).find(([rx]) => rx.test(`${st.stance} #${st.n}`));
      if (!fd) return null;
      changed = true;
      const i = fd[1] === 'R' ? 1 : 0;
      const rel = wrap(st.pose.f[i][2] - st.pose.body);
      return { i, yaw: st.pose.body + Math.sign(rel) * fd[2], knie: fd[3] != null ? Math.sign(rel) * fd[3] : null };
    });
    // (AUSSEN: zuletzt, damit die Regeln oben die übrigen Plätze nicht danach ausrichten)
    steps.forEach((st, j) => {
      const au = st.kind === 'move' && (AUSSEN[id] || []).find(([rx]) => rx.test(`${st.stance} #${st.n}`));
      if (!au) return;
      const i = au[1] === 'R' ? 1 : 0;
      const r = ((st.pose.body + 90) * Math.PI) / 180;
      const g = (au[2] / SCALE) * (i ? 1 : -1);
      const q = node[j][i];
      pts[q] = [pts[q][0] + Math.sin(r) * g, pts[q][1] + Math.cos(r) * g];
      changed = true;
    });
    if (!changed) return steps;
    return steps.map((st, j) => Object.assign({}, st, { pose: Object.assign({}, st.pose, { f: st.pose.f.map((x, i) => pts[node[j][i]].concat(dreh[j] && dreh[j].i === i ? [dreh[j].yaw].concat(x.slice(3)) : x.slice(2))) },
      dreh[j] && dreh[j].knie != null ? { knie: { i: dreh[j].i, rel: -dreh[j].knie } } : {}) }));
  }

  /* ---------- Die ganze Kata ---------- */
  // opt.beat: Abstand zweier Zählzeiten in Sekunden (2 = Training, wie in der Kata-Ansage)
  // Technik der Figur zu einer Bewegung (Eintrag in TECH)
  const techFor = (k, st) => (TECH.find(([rx, , nur]) => rx.test(st.tech) && (!nur || nur.test(`${st.stance} ${st.note || ''} · ${k.name} #${st.n}`))) || [])[1];
  // Bilder des Arm-Ablaufs einer Technik als Anteile der Bewegung (für den Bewegungs-Editor): der Ablauf beginnt bei u0 und
  // endet bei 1; jedes Bild ab „from“ außer dem letzten (das ist die Endstellung)
  function armBilder(tech, u0) {
    const d = tech && tech.def && defOf(tech.def);
    if (!d || d.keys.length < 2) return [];
    const ta = tech.from || 0;
    const tb = tech.bis || d.keys[d.keys.length - 1].t;
    if (tb - ta < 1e-6) return [];
    return [...new Set(d.keys.filter((k) => k.t >= ta - 1e-9 && k.t < tb - 1e-9).map((k) => Math.round((u0 + ((k.t - ta) / (tb - ta)) * (1 - u0)) * 1e4) / 1e4))];
  }
  // Lage des Arm-Ablaufs in der Bewegung (für eingefügte Bilder im Bewegungs-Editor): ab dem Anteil u0 läuft der Ablauf
  // von from bis zu seinem letzten Bild
  function armZeit(tech, u0) {
    const d = tech && tech.def && defOf(tech.def);
    if (!d || d.keys.length < 2) return null;
    return { u0, ta: tech.from || 0, tb: tech.bis || d.keys[d.keys.length - 1].t, def: tech.def, seite: tech.side };
  }
  // Woher die Arme einer Bewegung kommen (für den Bewegungs-Editor): Ablauf, Seite, ob gespiegelt, Optionen
  function quelleOf(tech, side) {
    if (!tech) return null;
    const def = tech.def || tech.ganz || (tech.vor && tech.vor.def) || null;
    const opt = Object.keys(tech).filter((o) => !['def', 'side', 'from', 'bis', 'dur', 'vor'].includes(o));
    return { def, lexikon: !!(def && D[def]), seite: side, gespiegelt: !!(tech.side && side !== tech.side), from: tech.from, tritt: tech.tritt || null, opt };
  }

  // Yoi und Naore (für den Bewegungs-Editor): Ablauf der Haltung bzw. null = Grundhaltung S.hachiji (Fäuste vor den Oberschenkeln)
  const haltung = (def) => ({ def: def || null, lexikon: false, from: 0, opt: [], haltung: true });
  // Ablauf der Yoi- und Naore-Haltung einer Kata (wie in build)
  const yoiDefOf = (k) => (YOI.find(([rx]) => rx.test(k.yoi || '')) || [])[1] || null;
  const naoreDefOf = (k) => {
    const na = NAORE.find(([rx]) => rx.test(k.naore || ''));
    return na ? na[1] : /fäuste vor den oberschenkeln/i.test(k.naore || '') ? null : yoiDefOf(k);
  };

  function build(k, opt) {
    const beat = (opt && opt.beat) || 2;
    stepEase = beat > 1 ? EXPLOSIV : WEICH;
    let steps = shorten(SK.ansageTimeline(k, beat, true), k.id);
    // Kreuzschritt: der kreuzende (leichte) Fuß kommt um KVOR vor den Standfuß; alles danach steht um dasselbe Stück weiter vorn
    let vor = [0, 0];
    steps = steps.map((st) => {
      if (!st.pose) return st;
      const f = st.pose.f.map((x) => [x[0] + vor[0], x[1] + vor[1]].concat(x.slice(2)));
      const via = st.pose.via ? [st.pose.via[0], st.pose.via[1] + vor[0], st.pose.via[2] + vor[1], st.pose.via[3]] : st.pose.via;
      if (st.kind === 'move' && KOSAST.test(st.stance) && KVOR) {
        const b = st.pose.body * RAD;
        const d = [(Math.sin(b) * KVOR) / SCALE, (Math.cos(b) * KVOR) / SCALE];
        const ic = st.pose.f[0][3] < st.pose.f[1][3] ? 0 : 1;
        f[ic][0] += d[0];
        f[ic][1] += d[1];
        vor = add(vor, d);
      }
      return Object.assign({}, st, { pose: Object.assign({}, st.pose, { f }, via ? { via } : {}) });
    });
    const warn = [];
    const segs = [];
    // Armwege ganzer Bewegungen (ARMWEG): { t0, t1, tl }
    const armWege = [];
    const marks = [];
    const ends = steps.map((st) => st.t); // je Ansage: Zeitpunkt, zu dem ihre Bewegung fertig ist (Zählstellung)
    const starts = steps.map((st) => st.t); // je Ansage: Beginn ihrer Bewegung (mit vorlauf vor der Zählzeit)
    const fertig = steps.map((st) => st.t); // dazu das Zurückschnappen danach (schnapp) – so weit spielt ein Schritt von Hand
    // Körperrichtung der Stellung m, fortlaufend gezählt (immer in der Drehrichtung der Kata)
    const turnOf = (m, prev, stance) => {
      const turn = m.turn != null && prev ? -m.turn : prev ? wrap(-m.body - prev.byaw) : -m.body;
      const byaw = prev ? prev.byaw + turn : turn;
      if (Math.abs(wrap(byaw + m.body)) > 1) warn.push(`Drehung passt nicht zur Körperrichtung (${stance})`);
      return byaw;
    };
    const key = (m, stance, prev, up, force) => {
      const byaw = turnOf(m, prev, stance);
      const low = lower(m, stance, warn, k.id, force);
      low.h = height(low, byaw + up.yaw);
      rearLeg(low, byaw + up.yaw, byaw);
      return { low, byaw, up };
    };
    // Übergang der Haltung in d Sekunden (ruhig)
    const calm = (a, b, u0 = 0, u1 = 1) => { const tl = E.timeline([{ t: u0, p: a }, { t: u1, p: b }]); return (u) => upper(tl(u)); };
    const bow = (up) => (u) => M(up, { lean: BOW * (ramp(0.08, 0.38, u) - ramp(0.62, 0.92, u)), nod: 8 * (ramp(0.08, 0.38, u) - ramp(0.62, 0.92, u)) });

    // Rei, Yoi, Naore, Schluss: Die Skizze zeichnet die Füße größer als die Schritte, enge Stände geraten dadurch doppelt so
    // breit. Sie bekommen die Breite der Figur: Yoi und Naore um den Fuß herum, der in die Kata hinein bzw. aus ihr heraus
    // stehen bleibt, die Verbeugung davor und danach mittig darüber
    const n = steps.length;
    // Yoi im Heisoku-dachi (Tekki): Füße geschlossen statt schulterbreit
    const yoiSt = /heisoku/i.test(steps[2].stance || '') ? 'heisoku' : 'hachiji';
    const fix = [[2, 3, yoiSt], [1, 2, 'musubi'], [0, 2, 'musubi'], [n - 2, n - 3, yoiSt], [n - 1, n - 2, 'musubi']];
    const fixed = {};
    fix.forEach(([j, ref, st]) => {
      const m = steps[j].pose;
      const r = fixed[ref] || steps[ref].pose;
      const c = E.full(S[st]);
      const wide = Math.hypot(c.L.x - c.R.x + FOOT_MID * (Math.sin(c.L.yaw * RAD) - Math.sin(c.R.yaw * RAD)), c.L.z - c.R.z) / SCALE;
      const d = sub(m.f[1], m.f[0]);
      const u = mul(d, wide / len(d));
      const pin = [0, 1].find((i) => m.f[i][0] === r.f[i][0] && m.f[i][1] === r.f[i][1]);
      // Bleiben beide Füße in die Kata hinein stehen (Kanku Dai: Yoi, 1 und 2 im selben Stand), gilt ihr Platz dort
      if (j === 2 && [0, 1].every((i) => m.f[i][0] === r.f[i][0] && m.f[i][1] === r.f[i][1])) return;
      let l;
      // Naore mit Drehung auf einem Fuß (Kanku Dai: „auf dem rechten Fuß“): die Skizze zeichnet ihn danach ein Stück
      // daneben – er bleibt, wo er in der letzten Bewegung steht, und der andere Fuß schwingt herum
      const dreh = j === n - 2 && pin == null && /auf dem (linken|rechten) fuß/i.exec(m.h || '');
      if (dreh) l = /^l/i.test(dreh[1]) ? r.f[0].slice(0, 2) : sub(r.f[1], u);
      else if (pin === 0) l = m.f[0].slice(0, 2);
      else if (pin === 1) l = sub(m.f[1], u);
      // Beginnt die Kata mit einem Sprungschritt (Bassai Dai 1), bleibt das Yoi an seinem eigenen Platz – sonst stünde es
      // schon dort, wo der Sprung landet, und die Figur spränge nicht nach vorn
      // (seitlich genau hinter dem Fuß, auf dem die Figur landet: sie springt gerade nach vorn)
      else if (j === 2 && /sprung/i.test(steps[3].pose.h || '')) {
        const lf = steps[3].pose.f.reduce((a, b) => (b[3] > a[3] ? b : a));
        const sq = [Math.cos(m.body * RAD), -Math.sin(m.body * RAD)]; // Körperseite nach rechts auf der Karte
        const mc = mix(m.f[0], m.f[1], 0.5);
        l = sub(add(mc, mul(sq, dot(sub(lf, mc), sq))), mul(u, 0.5));
      }
      else l = sub(mix(r.f[0], r.f[1], 0.5), mul(u, 0.5));
      fixed[j] = Object.assign({}, m, { f: [l.concat(m.f[0].slice(2)), add(l, u).concat(m.f[1].slice(2))] });
    });
    Object.keys(fixed).forEach((j) => (steps[j] = Object.assign({}, steps[j], { pose: fixed[j] })));

    const musubi = upper(S.musubi);
    // Hände im Yoi: Fäuste vor den Oberschenkeln, außer die Kata nennt eine eigene Haltung (YOI)
    const yoiDef = yoiDefOf(k);
    const yoiUp = upper(yoiDef ? defOf(yoiDef).keys[0].p : S.hachiji);
    // Naore: zurück in die Yoi-Haltung – außer die Kata endet anders (Kanku Dai: Fäuste vor den Oberschenkeln)
    const naoreUp = /fäuste vor den oberschenkeln/i.test(k.naore || '') ? upper(S.hachiji) : yoiUp;
    let cur = key(steps[0].pose, 'Musubi-dachi', null, musubi);
    const techOf = (st) => techFor(k, st);
    // Bewegungen mit einem ersten Teil (zuvor): er läuft als eigene Bewegung davor, in derselben Zählzeit
    const lauf = [];
    steps.forEach((st, i) => {
      const tech = st.kind === 'move' ? techOf(st) : null;
      const tm = tech && tech.zuvor && (tech.teil1 ? [null, ...tech.teil1] : /^Teil 1: ([^,]+), (.+)$/.exec(st.note || ''));
      if (!tm) { lauf.push(st); return; }
      const m = st.pose;
      const pv = steps[i - 1].pose;
      const gap = steps[i + 1] ? steps[i + 1].t - st.t : 3;
      const norm = (d) => ((d % 360) + 360) % 360;
      let p1;
      if (tech.zuvor === 'stehen') {
        // Füße und Blick bleiben, wo sie sind – nur die Arme arbeiten (Heian Sandan 18: die Hand greift vor dem Schritt)
        p1 = { f: pv.f, body: pv.body, look: pv.look, turn: 0 };
      } else if (tech.zuvor === 'wende') {
        // auf der Stelle zur Blickrichtung drehen (in der Drehrichtung der Bewegung): der Fuß, der dann vorn steht, zeigt
        // dorthin und trägt, der hintere steht schräg
        const body = m.look != null ? m.look : m.body;
        const turn = m.turn < 0 ? -norm(pv.body - body) : norm(body - pv.body);
        const b = body * RAD;
        const front = (pv.f[1][0] - pv.f[0][0]) * Math.sin(b) + (pv.f[1][1] - pv.f[0][1]) * Math.cos(b) > 0 ? 1 : 0;
        p1 = { f: pv.f.map((x, q) => [x[0], x[1], q === front ? body : norm(body + (q === 1 ? 35 : -35)), q === front ? 0.7 : 0.3]), body, turn };
      } else {
        // Tritt auf halbem Weg der Drehung: das Standbein steht schon am Platz der Bewegung, der Fuß etwas eingedreht
        const s = sideOf(tm[2]) === 'R' ? 0 : 1;
        const turn = m.turn / 2;
        const body = norm(pv.body + turn);
        p1 = { f: [0, 1].map((q) => (q === s ? [m.f[q][0], m.f[q][1], norm(body + (turn < 0 ? -15 : 15)), 1] : [pv.f[q][0], pv.f[q][1], pv.f[q][2], 0])), body, turn };
      }
      const t2 = st.t + Math.min(tech.zeit || 1, 0.45 * gap);
      // (Wende auf der Stelle: die Hüfte bleibt auf der Höhe davor – die Füße stehen ja noch so weit wie zuvor; Bassai Dai 25)
      lauf.push(Object.assign({}, st, { stance: tm[1], tech: tm[2], note: '', pose: p1, slow: false, teil: 1, tiefDavor: tech.zuvor === 'wende' }));
      lauf.push(Object.assign({}, st, { t: t2, pose: Object.assign({}, m, { turn: (m.turn || 0) - p1.turn }), teil: 2, von: st.t }));
    });
    // erster Teil (zuvor): seine Endzeit gehört zur Anzeige der ganzen Bewegung
    let teil1 = null;
    // Körperrichtung am Ende jeder Anzeige (für den Bewegungs-Editor): die Stellung, mit der die nächste beginnt
    const richtung = () => { const lm = marks[marks.length - 1]; if (lm && lm.byaw == null) lm.byaw = cur.byaw; };
    lauf.forEach((st, i) => {
      richtung();
      const next = lauf[i + 1];
      const gap = next ? next.t - st.t : 3;
      if (st.kind === 'name') return;
      if (st.kind === 'cmd' && st.ro === 'Rei' && i < 3) {
        segs.push(segment(cur, cur, { t0: st.t, t1: st.t + Math.min(2.2, gap), arms: bow(musubi) }));
        marks.push({ t: st.t, t1: st.t + 2.2, kan: st.kan, ro: st.ro, text: 'Musubi-dachi' });
        return;
      }
      if (st.kind === 'cmd' && st.ro === 'Yoi') {
        const nk = key(st.pose, st.stance, cur, yoiUp);
        // ohne eigene Haltung: Ablauf YOI_GRUND (Fäuste kreuzen vor dem Körper; die Füße gehen nacheinander, erst der linke)
        const yg = yoiDef ? null : YOI_GRUND[0];
        const dauer = yg ? Math.min(YOI_GRUND[1], gap - 0.4) : 1.5;
        const arms = yg ? ((tl) => (u) => upper(tl(u)))(E.timeline([{ t: 0, p: cur.up }, ...defOf(yg).keys.slice(1)])) : calm(musubi, yoiUp, 0.25, 1);
        // (YOI_GRUND: fließend – der rechte Fuß geht schon los, kurz bevor der linke steht: gleich mit kleinem Vorsprung)
        segs.push(segment(cur, nk, Object.assign({ t0: st.t, t1: st.t + dauer, arms, ease: smooth }, yg ? { gleich: true, vsp: YOI_GRUND[2] } : {})));
        // (cmd, info: Yoi im Bewegungs-Editor – die Haltung ist der Ablauf yoiDef bzw. YOI_GRUND mit seinen Bildern)
        const yInfo = yg
          ? { quelle: haltung(yg), zw: defOf(yg).keys.slice(1, -1).map((q) => st.t + q.t * dauer), arm: { t0: st.t, d: dauer, u0: 0, ta: 0, tb: 1, def: yg } }
          : { quelle: haltung(yoiDef) };
        marks.push({ t: st.t, t1: st.t + dauer, kan: st.kan, ro: st.ro, text: st.stance, cmd: 'Yoi', info: Object.assign({ stand: st.stance, tech: 'Yoi' }, yInfo) });
        cur = nk;
        return;
      }
      if (st.kind === 'cmd' && st.ro === 'Naore') {
        const nk = key(st.pose, st.stance, cur, naoreUp);
        // eigener Ablauf der Arme (NAORE); Drehung auf einem Fuß (Kanku Dai): der andere Fuß wird mit dem Körper herumgetragen
        const na = NAORE.find(([rx]) => rx.test(k.naore || ''));
        const dauer = na ? Math.min(na[2], gap - 0.2) : 1.8;
        const arms = na ? ((tl) => (u) => upper(tl(u)))(E.timeline([{ t: 0, p: cur.up }, ...defOf(na[1]).keys.slice(1)])) : calm(cur.up, naoreUp);
        const mitDreh = /auf dem (linken|rechten) fuß/i.test(st.pose.h || '');
        segs.push(segment(cur, nk, { t0: st.t, t1: st.t + dauer, arms, ease: smooth, mitDreh }));
        // (Naore im Bewegungs-Editor: eigener Ablauf mit seinen Bildern, sonst die Haltung, in die die Arme sinken)
        const naInfo = na
          ? { quelle: haltung(na[1]), zw: defOf(na[1]).keys.slice(1, -1).map((q) => st.t + q.t * dauer), arm: { t0: st.t, d: dauer, u0: 0, ta: 0, tb: 1, def: na[1] } }
          : { quelle: haltung(naoreUp === yoiUp ? yoiDef : null) };
        marks.push({ t: st.t, t1: st.t + dauer, kan: st.kan, ro: st.ro, text: st.stance, cmd: 'Naore', info: Object.assign({ stand: st.stance, tech: 'Naore' }, naInfo) });
        cur = nk;
        return;
      }
      if (st.kind === 'cmd') {
        // Schluss: Füße schließen zum Musubi-dachi, dann Verbeugung
        const nk = key(st.pose, 'Musubi-dachi', cur, musubi);
        segs.push(segment(cur, nk, { t0: st.t, t1: st.t + 1.2, arms: calm(cur.up, musubi), ease: smooth }));
        segs.push(segment(nk, nk, { t0: st.t + 1.4, t1: st.t + 3.6, arms: bow(musubi) }));
        marks.push({ t: st.t, t1: st.t + 3.6, kan: st.kan, ro: st.ro, text: 'Musubi-dachi' });
        cur = nk;
        return;
      }
      // eine Bewegung der Kata
      const m = st.pose;
      const tech = techOf(st);
      const side = sideOf(st.tech, tech && tech.erst);
      // langsame Bewegung (laut Buch): ruhig und gleichmäßig über einen guten Teil der Zeit, ohne Kime
      const yori = /yori-ashi/i.test(m.h || '');
      const sprung = /sprung/i.test(m.h || '');
      // Sprungschritt aus dem aufrechten Stand: etwas mehr Zeit für Absprung und Flug
      const ausStand = sprung && cur.low.h > 0.85;
      const tobi = /tobikomi/i.test(m.h || '') || !!(tech && tech.tobi);
      const d0 = st.slow ? ((tech && tech.anteil) || SLOW) * gap
        : Math.min((tech && tech.dur) || (m.via ? 0.9 : yori ? YORI : tobi ? 0.9 : ausStand ? 1.0 : sprung ? 0.75 : STEP[0] + STEP[1] * Math.abs(m.turn || 0)), (tech && tech.schnapp ? 0.55 : tech && tech.voll ? 1 : 0.85) * gap);
      // (vorlauf: Beginn vor der Zählzeit, nicht bevor die Bewegung davor zu Ende ist)
      const ende0 = segs.length ? Math.max(...segs.map((q) => q.t1)) : 0;
      const vl = tech && tech.vorlauf && !st.slow && !tech.tritt ? Math.max(0, Math.min(tech.vorlauf, st.t - ende0 - 0.1)) : 0;
      const tS = st.t - vl;
      const d = d0 + vl;
      // Blick zur Seite, wenn die Bodenkarte einen nennt (bezogen auf die Körperrichtung)
      // Genau entgegen (Bassai Dai 41: Blick schräg nach links vorn, Fuß und Hand nach rechts hinten) wäre die Seite offen:
      // der Kopf dreht gegen die Drehung des Körpers – sonst drehte er 270° herum und in der nächsten Bewegung im Kreis
      let look = m.look == null ? null : wrap(m.body - m.look);
      if (look === -180 && m.turn > 0) look = 180;
      // (bei zwei Teilen gilt die Anzeige für beide zusammen)
      // info (für den Bewegungs-Editor): Stand, Technik, Herkunft der Arme, Zeit des Ausholens (aus), des ersten Teils (teil1)
      const mark = (t1, extra) => {
        if (st.teil === 1) { teil1 = t1; return; }
        const info = Object.assign({ stand: st.stance, tech: st.tech, quelle: quelleOf(tech, side) }, extra, teil1 != null ? { teil1 } : {});
        teil1 = null;
        marks.push({ t: st.von != null ? st.von : st.t, t1, n: st.n, kan: st.kan, ro: st.ro, text: `${st.stance} · ${st.tech}`, kiai: st.kiai, info });
      };
      if (tech && tech.tritt) {
        // Fußtritt: erst an den Platz und das Knie anziehen (Standfuß rückt, falls nötig, zuerst), dann Tritt und zurück
        // zum angezogenen Knie – dort bleibt das Bein, bis die nächste Bewegung es absetzt
        const tr = TRITT[tech.tritt];
        const ko = sideOf(st.tech);
        const s = other(ko);
        // Hat die Bewegung davor das Knie schon angezogen (eigene Zählzeit, z. B. Heian Yondan 5 → 6), folgt gleich der Tritt
        const ready = cur.knie === tech.tritt + ko;
        const dK = ready ? Math.min(tech.dur * (1 - tr.an), 0.92 * gap) : Math.min(tech.dur, 0.92 * gap);
        const tK = ready ? dK : Math.min(Math.max((1 - tr.an) * dK, tr.kurz), (1 - tr.anMin) * dK);
        const neu = ready ? cur.byaw : turnOf(m, cur, st.stance);
        const byaw = tr.rahmen && !ready ? cur.byaw : neu;
        const ft = m.f[s === 'L' ? 0 : 1];
        const K = ready ? cur.K : kicker(tr, ko, s, [-ft[0] * SCALE, ft[1] * SCALE], wrap(-ft[2] - byaw), byaw);
        // Arme: aus dem Ablauf des Tritts selbst (arme), aus der Technik der Bewegung oder so, wie sie sind
        const before = ready ? cur.arme : cur.up;
        let hand = () => before;
        if (tr.arme) hand = (w) => upper(K.at(w).p);
        else if (tech.def) {
          const tk = track(tech, side);
          const pre = E.timeline([{ t: 0, p: before }, { t: 0.35, p: tk(0) }]);
          hand = ready ? (w) => (w < 0.35 ? upper(pre(w)) : tk((w - 0.35) / 0.65)) : tk;
        }
        const mit = tr.mit || 1;
        // (die Arme laufen in den ersten ANLAUF des Tritts an, statt aus der Ruhe gleich mit vollem Tempo – sonst ruckte der
        // Ellbogen beim Beginn des Tritts, Bassai Dai 28)
        const anlauf = (v) => (v < ANLAUF ? (v * v) / (2 * ANLAUF) : v - ANLAUF / 2) / (1 - ANLAUF / 2);
        const upAt = (u) => K.body(hand(tr.bremst ? 1 - (1 - Math.min(1, u / mit)) ** tr.bremst : anlauf(Math.min(1, u / mit))), K.at(u).p, look);
        const tA = st.t + dK - tK;
        if (!ready) {
          const knee = { low: K.low(0), byaw, up: upAt(0) };
          segs.push(segment(cur, knee, Object.assign({ t0: st.t, t1: tA, arms: calm(cur.up, knee.up), first: s }, tr.fluss ? { ease: (u) => u * u, arms: ((tl) => (u) => upper(tl(u)))(E.timeline([{ t: 0, p: cur.up }, { t: 1, p: knee.up, e: 'in' }])) } : {})));
        }
        segs.push({ t0: tA, t1: st.t + dK, at: (u) => K.pose(u, upAt(u)) });
        mark(st.t + dK, { aus: tA, ausName: 'Knie', tritt: { t0: tA, t1: st.t + dK, s: ko } });
        cur = { low: K.low(1), byaw, up: upAt(1) };
        if (byaw !== neu) cur = reframe(cur, neu);
        return;
      }
      if (tech && tech.ganz) {
        // Ganzer Ablauf des Lexikons samt Beinen (Nidan-geri): Die Bilder werden an die Plätze der Kata gelegt – am Anfang
        // stehen Hüfte und Füße genau im Stand davor, am Ende genau im Stand der Bewegung. Solange ein Fuß am Boden steht,
        // gilt sein Platz; in der Luft geht der Versatz weich vom einen zum anderen über
        const dG = defOf(tech.ganz);
        const tlG = E.timeline(dG.keys, dG.fix);
        const ta = dG.keys[tech.von || 0].t;
        const tb = dG.keys[dG.keys.length - 1].t;
        const get = (u) => { const p = E.full(tlG(lerp(ta, tb, clamp(u)))); return side === tech.side ? p : E.full(flip(p)); };
        const end = upper(get(1));
        const nk = key(m, st.stance, cur, end);
        const [P0, P1] = [still(cur), still(nk)];
        const [p0, p1] = [get(0), get(1)];
        const by = cur.byaw;
        const LUFT = 0.16; // ab dieser Knöchelhöhe ist ein Fuß in der Luft (auf dem Ballen steht er bis 0,15 m)
        let uAb = 1;
        let uAuf = 0;
        for (let i = 0; i <= 200; i++) { const p = get(i / 200); if (p.L.y > LUFT && p.R.y > LUFT) { uAb = Math.min(uAb, i / 200); uAuf = Math.max(uAuf, i / 200); } }
        if (uAb >= uAuf) { uAb = 0; uAuf = 1; }
        const xz = (o) => (Array.isArray(o) ? [o[0], o[2]] : [o.x, o.z]);
        const hy = (o) => (Array.isArray(o) ? o[1] : o.y);
        const lage = (q) => {
          const a = sub(xz(P0[q]), rot2(xz(p0[q]), by));
          const b = sub(xz(P1[q]), rot2(xz(p1[q]), by));
          const [ya, yb] = [hy(P0[q]) - hy(p0[q]), hy(P1[q]) - hy(p1[q])];
          return (p, s) => { const c = add(rot2(xz(p[q]), by), mix(a, b, s)); return [c[0], hy(p[q]) + lerp(ya, yb, s), c[1]]; };
        };
        const ort = { pelvis: lage('pelvis'), L: lage('L'), R: lage('R') };
        // (Vorgabe unter Länge 0,2 weich in die automatische Richtung wie in Figur3D.solve – die Kurve des Lexikons schwingt
        // zwischen zwei Bildern kurz über null hinaus nach hinten, das Knie klappte um: Kanku Dai 65)
        const knie = (F) => {
          const n = (v) => v.map((x) => x / (Math.hypot(...v) || 1));
          const a = n([Math.sin(F.yaw * RAD), 0.15, Math.cos(F.yaw * RAD)]);
          const w = Math.min(1, Math.hypot(...F.kp) / 0.2);
          return w <= 0 ? a : n(mix3(a, n(F.kp), w));
        };
        const vor = E.timeline([{ t: 0, p: cur.up }, { t: 0.15, p: upper(get(0.15)) }]);
        const at = (u) => {
          const p = get(u);
          const s = ramp(uAb, uAuf, u);
          const up = u < 0.15 ? upper(vor(u)) : upper(p);
          const P = { w: p.w };
          UP.forEach((q) => (P[q] = up[q]));
          // (Hände aus dem Rumpf wie in poseAt – sonst sprang die Hikite-Faust danach um 1 cm: Kanku Dai Naore)
          P.hL = clear(P.hL);
          P.hR = clear(P.hR);
          P.yaw = by + up.yaw;
          P.look = by + up.look;
          const pel = ort.pelvis(p, s);
          // Knie: an den Enden wie im Stand der Kata, dazwischen wie im Ablauf
          const we = Math.max(1 - ramp(0, 0.12, u), ramp(0.88, 1, u));
          const K = u < 0.5 ? P0 : P1;
          let h = pel[1];
          const lp = [Math.cos(P.yaw * RAD), -Math.sin(P.yaw * RAD)];
          ['L', 'R'].forEach((q) => {
            const c = ort[q](p, s);
            const dy = lerp(wrap(P0[q].yaw - by - p0[q].yaw), wrap(P1[q].yaw - by - p1[q].yaw), s);
            P[q] = { x: c[0], y: c[1], z: c[2], yaw: by + p[q].yaw + dy, pitch: p[q].pitch, tu: p[q].tu, kp: mix3(rotY(knie(p[q]), by), knie(K[q]), we), sole: rotY(p[q].sole, by) };
            // ein Fuß am Boden: die Hüfte steht nie höher, als das Bein reicht
            if (p[q].y <= LUFT) h = Math.min(h, c[1] + Math.sqrt(Math.max(0.01, LEG * LEG - len(sub([c[0], c[2]], add([pel[0], pel[2]], mul(lp, q === 'L' ? HIP : -HIP)))) ** 2)));
          });
          P.pelvis = [pel[0], h, pel[2]];
          // ein Fuß in der Luft: dorthin, wo das Bein hinreicht
          const J = E.solve(E.full(P));
          ['L', 'R'].forEach((q) => {
            const a = J['ankle' + q];
            if (Math.hypot(a[0] - P[q].x, a[1] - P[q].y, a[2] - P[q].z) > 1e-4) Object.assign(P[q], { x: a[0], y: a[1], z: a[2] });
          });
          return E.full(P);
        };
        segs.push({ t0: st.t, t1: st.t + d, at });
        mark(st.t + d);
        cur = nk;
        return;
      }
      // Knie anziehen als eigene Bewegung: Stand auf einem Bein, und die nächste Bewegung tritt mit dem angehobenen Bein –
      // das Bild ist das angezogene Knie dieses Tritts, die Arme kommen aus der Technik dieser Bewegung (Koshi-kamae)
      const nx = lauf[i + 1];
      const nt = nx && nx.kind === 'move' && /ashi-dachi/i.test(st.stance) ? techOf(nx) : null;
      if (nt && nt.tritt && !TRITT[nt.tritt].arme) {
        const tr = TRITT[nt.tritt];
        const ko = sideOf(nx.tech);
        const s = other(ko);
        const byaw = turnOf(m, cur, st.stance);
        const ft = m.f[s === 'L' ? 0 : 1];
        const K = kicker(tr, ko, s, [-ft[0] * SCALE, ft[1] * SCALE], wrap(-ft[2] - byaw), byaw);
        if (!tech) warn.push(`${st.n}: keine Figur-Technik für „${st.tech}“ – Arme bleiben`);
        const arme = tech ? track(tech, side)(1) : cur.up;
        const knee = { low: K.low(0), byaw, up: K.body(arme, K.at(0).p, look), knie: nt.tritt + ko, K, arme };
        segs.push(segment(cur, knee, { t0: st.t, t1: st.t + d, arms: calm(cur.up, knee.up), first: s }));
        mark(st.t + d);
        cur = knee;
        return;
      }
      if (tech && tech.vor) {
        // Bewegung in zwei Teilen: erst die Technik im Stand davor (Füße schon am Platz), kurz stehen, dann der Stand der
        // Bewegung mit ihrer Technik – die Füße bleiben, nur Gewicht, Hüfte und Fußrichtung wechseln.
        // Steht die Figur davor im Heisoku-dachi (Heian Godan 22 → 23), kommt noch ein Teil davor: Wendung auf der Stelle
        // um eine halbe Drehung, die Arme kreuzen vor der Brust und stehen danach spiegelbildlich – das Ausholen
        const pv = lauf[i - 1];
        // stehend: erst auf dem alten Platz in die Ausholhaltung, dann der Schritt – auch aus dem Heisoku-dachi ohne Wendung
        const st1 = tech.vor.stehend;
        const wende = !st1 && /heisoku/i.test(pv.stance || '') && m.turn;
        // Anteile der Zeit: [Wendung, stehen,] erster Teil, stehen, zweiter Teil
        const total = Math.min(wende ? 2.35 : 1.5, 0.85 * gap);
        const [w0, w1, w2, w3] = wende ? [0.3, 0.36, 0.68, 0.74] : [0, 0, 0.5, 0.6];
        const at = (w) => st.t + w * total;
        const part = (from, tk, dd) => {
          const u0 = clamp(1 - STRIKE / dd, 0.3, 0.8);
          const pre = E.timeline([{ t: 0, p: from }, { t: u0, p: tk(0) }]);
          return (u) => (u < u0 ? upper(pre(u)) : tk((u - u0) / (1 - u0)));
        };
        // Blick: Schaut die Figur vor und nach einem Teil in dieselbe Richtung, bleibt der Kopf dort stehen (er liefe sonst
        // der Drehung der Füße voraus und wieder zurück)
        const steady = (sg) => { const l = [sg.A.byaw + sg.A.up.look, sg.B.byaw + sg.B.up.look]; if (Math.abs(l[1] - l[0]) < 20) sg.lookAbs = l; return sg; };
        let k0 = cur;
        if (wende) {
          // Drehfuß ist das Bein, das am Ende trägt: Er dreht über die Ferse und steht danach schon an seinem Platz der
          // Bewegung – in Teil 1 bleibt er stehen, nur der andere Fuß geht vor. Der andere Fuß dreht mit und steht danach
          // geschlossen neben ihm auf der anderen Seite (die Füße tauschen beim Drehen die Seiten, sonst stünden sie gekreuzt)
          const pf = pv.pose.f;
          const piv = m.f[0][3] >= m.f[1][3] ? 0 : 1;
          const body = (((pv.pose.body + 2 * m.turn) % 360) + 360) % 360;
          const pz = m.f[piv];
          const m0 = { f: [0, 1].map((q) => (q === piv ? [pz[0], pz[1], body, 0.5] : [pz[0] + pf[piv][0] - pf[q][0], pz[1] + pf[piv][1] - pf[q][1], body, 0.5])), body, turn: 2 * m.turn };
          const mir = upper(flip(cur.up));
          const cross = E.timeline([{ t: 0, p: cur.up }, { t: 0.5, p: M(cur.up, { hL: [-0.1, -0.08, 0.22], hR: [0.1, -0.1, 0.25], eL: [0.7, -0.7, 0.2], eR: [-0.7, -0.7, 0.2], yaw: 0, look: (cur.up.look + mir.look) / 2 }) }, { t: 1, p: mir }]);
          k0 = key(m0, 'Heisoku-dachi', cur, mir);
          segs.push(steady(segment(cur, k0, { t0: st.t, t1: at(w0), arms: (u) => upper(cross(u)), teilen: true, ferse: true })));
        }
        const b = m.body * RAD;
        const front = (m.f[1][0] - m.f[0][0]) * Math.sin(b) + (m.f[1][1] - m.f[0][1]) * Math.cos(b) > 0 ? 1 : 0;
        // (der hintere Fuß dreht dabei über die Ferse: sein Knöchel bleibt, wo er im Stand der Bewegung steht)
        const ferse = (x, a) => [x[0] + (Math.sin(a * RAD) - Math.sin(x[2] * RAD)) * (FOOT_MID / SCALE), x[1] + (Math.cos(a * RAD) - Math.cos(x[2] * RAD)) * (FOOT_MID / SCALE)];
        const m1 = { f: m.f.map((x, q) => (q === front ? [x[0], x[1], m.body, 0.7] : ferse(x, m.body + (q === 1 ? 35 : -35)).concat([m.body + (q === 1 ? 35 : -35), 0.3]))), body: m.body, turn: wende ? -m.turn : m.turn };
        const tk1 = track(tech.vor, side);
        const k1 = key(m1, tech.vor.stand, k0, tk1(1));
        // stehend: erst auf dem alten Platz in die Ausholhaltung, nach diesem Anteil der Zeit von Teil 1 kommt der Schritt,
        // und die Arme schlagen mit ihm in Teil 1 (Heian Godan 21, 23). Die Hüfte dreht dabei erst um dreh Grad in die
        // Drehrichtung; den Rest bis Teil 1 läuft sie im Verlauf des Ablaufs (dessen yaw auf diesen Weg gestreckt). Der Blick
        // steht beim Ausholen so weit wie im Ablauf vor der Richtung von Teil 1, von der Seite, aus der die Figur kommt
        // (höchstens so weit, wie er vorher stand).
        // Bilder auf dem Weg in die Ausholhaltung: STEHEND des Ablaufs ([Anteil, Arme] – die linke Hand geht vor dem Körper
        // vorbei statt dicht an der Schulter)
        const tA = st1 ? at(w1) + st1 * (w2 - w1) * total : null;
        if (st1) {
          const A0 = tk1(0);
          const A1 = tk1(1);
          const abs0 = k0.byaw + k0.up.yaw;
          const sg = Math.sign(k1.byaw + A1.yaw - abs0) || 1;
          const y0 = abs0 + sg * (tech.vor.dreh || 0) - k1.byaw;
          // (schaut die Figur schon fast in die neue Richtung – Heisoku-dachi vor 23 –, bleibt der Kopf dort)
          let dl = wrap(k0.byaw + k0.up.look - k1.byaw - A1.look);
          if (Math.abs(dl) > 179) dl = -sg * 180;
          const l0 = A1.look + Math.sign(dl) * Math.min(Math.abs(dl), Math.abs(A0.look - A1.look));
          const strecke = (v, v0, v1, n0) => (Math.abs(v1 - v0) > 1e-6 ? n0 + ((v - v0) * (v1 - n0)) / (v1 - v0) : v);
          const tk1s = (u) => { const a = tk1(u); return Object.assign({}, a, { yaw: strecke(a.yaw, A0.yaw, A1.yaw, y0), look: strecke(a.look, A0.look, A1.look, l0) }); };
          const kA = { low: k0.low, byaw: k0.byaw, up: k0.up };
          const kA1 = Object.assign(reframe(kA, k1.byaw), { up: tk1s(0) });
          const kA0 = reframe(kA1, k0.byaw);
          const gerade = E.timeline([{ t: 0, p: k0.up }, { t: 1, p: kA0.up }]);
          const zw = (defOf(tech.vor.def).STEHEND || []).map(([u, o]) => {
            const mitte = upper(gerade(u));
            return { t: u, e: 'fl', p: upper(side === tech.vor.side ? M(mitte, o) : flip(M(flip(mitte), o))) };
          });
          const arms = zw.length ? ((tl) => (u) => upper(tl(u)))(E.timeline([{ t: 0, p: k0.up }].concat(zw, [{ t: 1, p: kA0.up, e: 'fl' }]))) : calm(k0.up, kA0.up);
          segs.push(segment(k0, kA0, { t0: at(w1), t1: tA, arms }));
          segs.push(steady(segment(kA1, k1, { t0: tA, t1: at(w2), arms: tk1s, teilen: true, ferse: true })));
        } else segs.push(steady(segment(k0, k1, { t0: at(w1), t1: at(w2), arms: part(k0.up, tk1, (w2 - w1) * total), teilen: true, ferse: true })));
        const tk2 = track(tech, side);
        const k2 = key(Object.assign({}, m, { turn: null }), st.stance, k1, tk2(1));
        segs.push(steady(segment(k1, k2, { t0: at(w3), t1: at(1), arms: part(k1.up, tk2, (1 - w3) * total), teilen: true, ferse: true })));
        // Bilder für den Bewegungs-Editor (nur Anzeige): Ende der Wendung, Ausholen und Zwischenbilder beider Teile – sie
        // liegen dort, wo part() die Ausholhaltung bzw. die Bilder der Abläufe erreicht
        const uA = (dd) => clamp(1 - STRIKE / dd, 0.3, 0.8);
        const d1 = (w2 - w1) * total;
        const d2 = (1 - w3) * total;
        const bilder = wende ? [{ name: 'Wendung', t: at(w0) }] : [];
        armBilder(tech.vor, st1 ? 0 : uA(d1)).forEach((u, j) => bilder.push({ name: j ? `Teil 1 Zwischenbild ${j}` : 'Teil 1 Ausholen', t: st1 ? tA + u * (at(w2) - tA) : at(w1) + u * d1 }));
        armBilder(tech, uA(d2)).forEach((u, j) => bilder.push({ name: j ? `Zwischenbild ${j}` : 'Ausholen', t: at(w3) + u * d2 }));
        const az2 = armZeit(tech, uA(d2));
        mark(at(1), { aus: at(w2), ausName: 'Teil 1', bilder, arm: az2 && Object.assign({ t0: at(w3), d: d2 }, az2) });
        cur = k2;
        return;
      }
      const uS = tech && tech.lang ? 0.1 : tech && tech.schlag ? clamp(1 - tech.schlag / d, 0.22, 0.8) : clamp(1 - STRIKE / d, 0.3, 0.8);
      let zw = []; // Bilder des Arm-Ablaufs als Anteile der Bewegung (Ausholen und Zwischenbilder im Editor)
      let az = null; // wo der Arm-Ablauf in der Bewegung liegt (armZeit)
      let arms;
      let end;
      let sammeln = null;
      if (tech && tech.halten) {
        // Oberkörper bleibt im Raum stehen: die Hüftdrehung gleicht die Wendung der Füße aus
        end = M(cur.up, { yaw: cur.up.yaw + (m.turn != null ? m.turn : wrap(m.body + cur.byaw)) });
        // … und zwar im selben Takt wie die Füße, sonst pendelt die Hüfte dazwischen hin und her
        const base = cur.up;
        const y1 = end.yaw;
        const ease = st.slow ? smooth : stepEase;
        arms = (u) => M(base, { yaw: lerp(base.yaw, y1, ease(u)) });
      } else if (tech && tech.bleibt && tech.offen) {
        // die Arme bleiben, der Oberkörper öffnet sich dabei zum Blick hin (sonst dreht der Kopf zu weit über die Schulter)
        const base = cur.up;
        end = M(base, { chest: base.chest + tech.offen });
        arms = (u) => M(base, { chest: lerp(base.chest, end.chest, smooth(u)) });
      } else if (tech && tech.bleibt) {
        end = cur.up;
        arms = () => end;
      } else if (!tech) {
        warn.push(`${st.n}: keine Figur-Technik für „${st.tech}“ – Fäuste an der Hüfte`);
        end = M(cur.up, { hL: [-H.hip[0], H.hip[1], H.hip[2]], hR: H.hip, yaw: 0, chest: 0, lean: 0 });
        arms = calm(cur.up, end);
      } else {
        const tr = track(tech, side);
        end = tr(1);
        if (tech.ruhig) arms = calm(cur.up, end);
        else if (st.slow) {
          // langsam: ruhig in die Ausholhaltung, dann der Ablauf über den Rest (Haltungen ohne Ablauf: einfach hinein)
          const uA = tech.wechsel || tech.standErst || 0.35;
          // zwischen: Zwischenbild auf dem Weg in die Ausholhaltung (Arm sinkt im Bogen, Ellbogen geht mit)
          const zb = tech.zwischen;
          const gerade = zb && E.timeline([{ t: 0, p: cur.up }, { t: 1, p: tr(0), e: 'lin' }]);
          // nennt das Zwischenbild eine Fingerrichtung, die Haltung davor aber keine: dort die tatsächliche Richtung des
          // Unterarms eintragen – sonst blendet die neue Richtung von null aus schlagartig ein und das Handgelenk knickt
          const ab = zb ? M(cur.up, ...['L', 'R'].filter((q) => zb.p['f' + q] && Math.hypot(...(cur.up['f' + q] || [0, 0, 0])) < 0.01).map((q) => ({ ['f' + q]: unterarm(cur.up, q) }))) : cur.up;
          const pre = E.timeline(zb ? [{ t: 0, p: ab }, { t: uA * zb.u, p: M(upper(gerade(zb.u)), zb.p), e: 'fl' }, { t: uA, p: tr(0), e: 'kime' }] : [{ t: 0, p: cur.up }, { t: uA, p: tr(0) }]);
          // Die Hüfte dreht dabei in einem Zug von der alten in die neue Stellung, im Gleichschritt mit der Wendung – nähme
          // sie die Hüftstellung der Ausholhaltung mit, drehte sie erst kräftig gegen die Wendung und dann zurück
          const y0 = cur.up.yaw;
          const y1 = end.yaw;
          // lang: der Ablauf beginnt gleich mit dem Ausholen – steht die Figur davor anders als der Ablauf beginnt (Heian
          // Godan 14 nach dem Gedan-barai), wird der Unterschied im ersten Drittel weich ausgeblendet, statt erst in die
          // Anfangshaltung des Ablaufs zu gehen
          const uP = tech.lang ? 0 : uA;
          if (defOf(tech.def).keys.length > 1) { zw = armBilder(tech, uP); az = armZeit(tech, uP); }
          const t0 = upper(tr(0));
          const c0 = upper(cur.up);
          const vor = (a, f) => {
            const o = {};
            UP.forEach((k) => {
              const [x, p, q] = [a[k], t0[k], c0[k]];
              if (Array.isArray(x) && Array.isArray(p) && Array.isArray(q)) o[k] = x.map((v, i) => v + (q[i] - p[i]) * f);
              else if (typeof x === 'number' && typeof p === 'number' && typeof q === 'number') o[k] = x + (q - p) * f;
            });
            return o;
          };
          const lauf = tech.lang ? (w) => { const a = tr(w); const f = 1 - smooth(clamp(w / 0.35)); return f > 0 ? M(a, vor(a, f)) : a; } : tr;
          // (drehung: die Hüfte ist schon nach diesem Anteil der Bewegung fertig gedreht – Bassai Dai 18)
          const dr = tech.drehung || 1;
          // (standErst: die Hüfte dreht im Raum – nicht nur mit den Füßen – erst zum Teil, den Rest mit den Armen; sw: Wendung
          // der Füße, im Gleichschritt mit dem Stand ausgeglichen)
          const sw = tech.standErst ? (m.turn != null ? m.turn : wrap(m.body + cur.byaw)) : 0;
          arms = defOf(tech.def).keys.length > 1 ? (u) => M(u < uP ? upper(pre(u)) : lauf((u - uP) / (1 - uP)), { yaw: lerp(y0, y1, tech.wechsel ? zweiteilig(tech.wechsel)(u) : smooth(u / dr)) }) : calm(cur.up, end);
          if (tech.standErst) {
            // standErst: das Öffnen beginnt schon, während Stand und Kreuzen noch zu Ende gehen (ab STAND_ERST_VOR des
            // Stand-Teils) – beide Teile überlappen, die Bewegung steht nie still. Die Hüfte dreht ebenso in zwei
            // überlappenden Teilen (standErst)
            const a = tech.standErst;
            const ab = tech.oeffnen || STAND_ERST_VOR * a;
            const t0a = tr(0);
            arms = (u) => {
              const w = auslauf((u - ab) / (1 - ab));
              const c = upper(pre(Math.min(u, a)));
              const o = tr(w);
              const r = {};
              UP.forEach((k) => {
                const [x, y, z] = [c[k], o[k], t0a[k]];
                if (Array.isArray(x) && Array.isArray(y) && Array.isArray(z)) r[k] = x.map((v, i) => v + y[i] - z[i]);
                else if (typeof x === 'number' && typeof y === 'number' && typeof z === 'number') r[k] = x + y - z;
              });
              return M(c, r, { yaw: lerp(y0 + sw, y1, standErst(a, u)) - sw * (1 - smooth(u / a)) });
            };
          }
          // (sinken: Arme und Hüfte sind bei SINKEN_U fertig, die Hüfte sinkt da schon)
          if (tech.sinken) { const a0 = arms; arms = (u) => a0(Math.min(1, u / SINKEN_U)); }
        }
        else if (tech.direkt) {
          // Stoß: Haltung bleibt, bis der Schritt fast steht – dann Hüfte, Stoß und Hikite zusammen
          // (bogen: die arbeitende Hand läuft beim Anteil u des Stoßes durch ihre Lage samt Ellbogenrichtung im Bild bild des
          // Lexikon-Ablaufs, die übrigen Werte gehen gerade weiter – Yama-zuki: im Bogen vor dem Körper statt an der Schulter vorbei)
          const bg = tech.bogen;
          const ks = [{ t: 0, p: cur.up }, { t: uS, p: cur.up }];
          if (bg) {
            const gerade = E.timeline([{ t: 0, p: cur.up }, { t: 1, p: end, e: 'lin' }]);
            const kb = bg.p ? M(defOf(tech.def).keys[defOf(tech.def).keys.length - 1].p, { ['h' + tech.side]: bg.p.h, ['e' + tech.side]: bg.p.e }) : lex().D[tech.def].keys[bg.bild].p;
            const kf = E.full(side === tech.side ? kb : flip(kb));
            ks.push({ t: uS + bg.u * (1 - uS), e: 'in', p: M(upper(gerade(bg.u)), { ['h' + side]: kf['h' + side], ['e' + side]: kf['e' + side] }) });
          }
          const tl = E.timeline(ks.concat([{ t: 1, p: end, e: 'kime' }]));
          arms = (u) => upper(tl(u));
        } else {
          // (hanmi: Haltung davor im Rahmen der Endstellung, die Hüftdrehung des Ablaufs gleicht die Wendung der Füße aus)
          const turn = tech.hanmi ? (m.turn != null ? m.turn : wrap(m.body + cur.byaw)) : 0;
          const pre = E.timeline([{ t: 0, p: turn ? M(cur.up, { yaw: cur.up.yaw + turn }) : cur.up }, { t: uS, p: tr(0) }]);
          // (sammeln: der Ablauf erreicht sein Schlüsselbild bei schon bei uH, hält bis uB und schlägt dann in STRIKE Sekunden)
          let w = (u) => (u - uS) / (1 - uS);
          let uVon = null;
          // (im schnellsten Takt bleibt für die Pause keine Zeit – dort läuft der Ablauf wie ohne sammeln)
          if (tech.sammeln && !st.slow && d >= SAMMELN_MIN) {
            const { bei, pause } = tech.sammeln;
            const uB = clamp(1 - STRIKE / d, uS + 0.3, 0.9);
            const uH = clamp(uB - pause / d, uS + 0.3, uB);
            sammeln = { uH, uB };
            // Bilder für den Bewegungs-Editor dort, wo w die Schlüsselbilder des Ablaufs erreicht (Umkehrung von w)
            // (zum Ausholen hin wird der Arm in der zweiten Hälfte langsam bis zum Stillstand – kein Ruck in die Pause)
            const bremse = (x) => (x < SAMMELN_BREMS ? x : SAMMELN_BREMS + (x - SAMMELN_BREMS) - (x - SAMMELN_BREMS) ** 2 / (2 * (1 - SAMMELN_BREMS))) * (2 / (1 + SAMMELN_BREMS));
            w = (u) => (u < uH ? bei * bremse(clamp((u - uS) / (uH - uS))) : u < uB ? bei : bei + (1 - bei) * ((u - uB) / (1 - uB)));
            uVon = (t) => {
              if (t > bei) return uB + ((t - bei) / (1 - bei)) * (1 - uB);
              let lo = uS;
              let hi = uH;
              for (let j = 0; j < 30; j++) { const mi = (lo + hi) / 2; if (w(mi) < t) lo = mi; else hi = mi; }
              return lo;
            };
          }
          const raw = (u) => (u < uS ? upper(pre(u)) : tr(w(u)));
          const ease = stepEase;
          arms = turn ? (u) => { const a = raw(u); return M(a, { yaw: a.yaw - turn * (1 - ease(u)) }); } : raw;
          zw = armBilder(tech, uS);
          if (uVon) { const ks = defOf(tech.def).keys; zw = ks.slice(0, -1).map((k) => Math.round(uVon(k.t) * 1e4) / 1e4); }
          az = armZeit(tech, uS);
        }
      }
      if (look != null) {
        // der Kopf dreht gleich zu Beginn dorthin
        const from = cur.up.look;
        const raw = arms;
        end = M(end, { look });
        arms = (u) => M(raw(u), { look: lerp(from, look, ramp(0, 0.3, u)) });
      }
      // Weg vor dem Arm-Ablauf (bis zum ersten Bild des Ablaufs): eigene Bilder (vorBilder, im Editor eingefügte Bilder)
      const uE = zw.length ? Math.min(...zw) : az ? az.u0 : 1;
      const vorBis = uE > 0.02 ? uE : null;
      if (vorBis) {
        // (aus TECH nur die genannten Werte der Arme, die übrigen wie gerechnet; aus dem Editor: gerechnet plus Änderung)
        const vb = ((tech && tech.vorBilder) || []).map(([u, p]) => [tech.vorAnteil ? u * vorBis : u, Object.fromEntries(Object.entries(p).filter(([q]) => ARMTEILE.includes(q)))]);
        ((ERSATZ_VOR && ERSATZ_VOR[`${k.id} #${st.n}`]) || []).forEach(({ t, d: dd }) => {
          const u = (t - tS) / d;
          const P = E.full(arms(u));
          addD(P, dd, ARMTEILE);
          vb.push([u, Object.fromEntries(ARMTEILE.map((q) => [q, P[q]]))]);
        });
        if (vb.length) arms = vorWeg(arms, vb, vorBis, tech && tech.vorDurch);
      }
      const nk = key(m, st.stance, cur, end, tech && tech.stand);
      if (st.tiefDavor) {
        // tiefer heißt: wie im Zenkutsu-dachi das hintere Bein gestreckt, die Hüfte rückt nach vorn
        const key0 = nk.low.key;
        nk.low.h = cur.low.h;
        nk.low.key = 'zk';
        rearLeg(nk.low, nk.byaw + end.yaw, nk.byaw);
        nk.low.key = key0;
      }
      const ueber = (UEBER[k.id] || []).find(([rx]) => rx.test(`${st.stance} #${st.n}`));
      if (ueber) {
        const [, s, abst] = ueber;
        const o2 = other(s);
        const an = nk.low.ank[s];
        const zum = sub(nk.low.ank[o2], an);
        const pel = add(an, mul(zum, abst / len(zum)));
        // (so tief, dass das gestreckte Bein den Boden noch erreicht)
        const r = Math.max(0, len(zum) - abst - HIP);
        const h = Math.min(nk.low.h, nk.low[o2].y + Math.sqrt(Math.max(0, LEG * LEG - r * r)));
        nk.low = Object.assign({}, nk.low, { pel, h, w: s === 'L' ? [0.95, 0.05] : [0.05, 0.95] });
      }
      if (st.slow && tech && tech.sinken) nk.low = Object.assign({}, nk.low, { h: nk.low.h - tech.sinken });
      if (tech && tech.tiefer) nk.low = Object.assign({}, nk.low, { h: nk.low.h - tech.tiefer });
      if (tech && tech.vorn) nk.low = Object.assign({}, nk.low, { pel: add(nk.low.pel, mul(fwd(nk.byaw), tech.vorn)) });
      // (zaehl: Zählzeit, zu der der Abschnitt gehört, auch wenn er mit vorlauf schon davor beginnt)
      const o = { t0: tS, t1: tS + d, arms, zaehl: st.t };
      if (tech && tech.direkt && tech.hikiteBleibt) o.halteHand = { s: side === 'R' ? 'L' : 'R', uS };
      if (st.slow) o.ease = tech && tech.wechsel ? zweiteilig(tech.wechsel) : smooth;
      // standErst: die Beine laufen wie eine langsame Bewegung, nur im ersten Teil der Zeit (poseAt: standZeit)
      if (st.slow && tech && tech.standErst) o.standZeit = tech.standErst * (tech.sinken ? SINKEN_U : 1);
      if (st.slow && tech && tech.sinken) o.sinken = tech.sinken;
      if (st.slow && tech && tech.aufrichten) o.aufrichten = tech.aufrichten;
      if (st.slow && tech && tech.mitte) o.mitte = true;
      if (st.slow && tech && tech.gleitZeit) o.gleitZeit = tech.gleitZeit;
      if (st.slow && tech && tech.tiefBis) o.tiefBis = tech.tiefBis;
      if (st.slow && tech && tech.knieVorn) o.knieVorn = true;
      // Wechseln beide Füße den Platz, geht zuerst der, mit dem die Füße dazwischen näher beieinander stehen (Heian Sandan 19:
      // erst der rechte neben den linken, dann der linke hinaus); beim Yori-ashi gleiten beide zugleich
      const gap2 = (a, b) => len(sub(a.low.L.c, b.low.R.c));
      if (gap2(cur, nk) < gap2(nk, cur) - 1e-6) o.first = 'R';
      o.teilen = true;
      if (yori) o.gleich = true;
      const vor = yori && (VORSPRUNG[k.id] || []).find(([rx]) => rx.test(`${st.stance} #${st.n}`));
      if (vor) o.vsp = vor[1];
      // Sprungschritt: beide Füße sind unterwegs, der tragende landet zuerst
      if (sprung) o.sprung = nk.low.w[0] > nk.low.w[1] ? 'L' : 'R';
      if (tobi) o.tobi = true;
      // Fumikomi: der Fuß, der den Platz wechselt, kommt mit dem Knie hoch und stampft auf
      // (Hinweis „Fumikomi“ der Kata oder „stampft“ in der Fußarbeit)
      if (/fumikomi/i.test(st.note || '') || /stampft/i.test(m.h || '')) o.hoch = true;
      if (o.hoch && tech && tech.kniehoch) o.knieVor = true;
      // Kreuzschritt zur Seite: der Fuß kreuzt vor dem Standfuß; aus dem Kreuzschritt heraus geht der hintere Fuß hinten vorbei
      if (KOSAST.test(st.stance)) o.kreuz = 1;
      else if (lauf[i - 1] && KOSAST.test(lauf[i - 1].stance || '')) o.kreuz = -1;
      // Namigaeshi: der Fuß des Zwischenschritts (via) wird hochgerissen
      if (/namigaeshi/i.test(st.note || '')) o.welle = true;
      if (tech && tech.heran) o.heran = tech.heran;
      if (sammeln && !st.slow) {
        // die Beine sind am Ende des Ausholens auf halbem Weg (Fuß am Standfuß), halten dort und gehen ab uS weiter
        const { uH, uB } = sammeln;
        let lo = 0;
        let hi = 1;
        for (let j = 0; j < 30; j++) { const mi = (lo + hi) / 2; if (stepEase(mi) < 0.5) lo = mi; else hi = mi; }
        const gm = lo;
        // (die Beine gehen schon in der zweiten Hälfte der Pause wieder los – Hüfte und Fuß führen den Block, und der weite
        // Weg in den Stand bekommt etwas mehr Zeit als der Arm)
        o.beinZeit = (u) => (u < uH ? gm * smooth(u / uH) : u < uB ? gm : gm + (1 - gm) * clamp((u - uB) / (1 - uB)));
        // die Wendung ist mit dem Ausholen schon fertig: in der Pause steht die Hüfte gerade zur neuen Richtung
        o.drehZeit = (u) => smooth(clamp(u / uH));
      }
      if (tech && tech.absetzen) o.absetzen = true;
      if (tech && tech.spaet) o.spaet = true;
      if ((ERST_SETZEN[k.id] || []).some((rx) => rx.test(`${st.stance} #${st.n}`))) o.erst = true;
      const he = (HERAN_ERST[k.id] || []).find(([rx]) => rx.test(`${st.stance} #${st.n}`));
      if (he) o.heranErst = he[2];
      // langsam gleitender Fuß (wirkt nur, wenn genau ein Fuß den Platz wechselt)
      if (st.slow && !o.hoch && !sprung && !yori && !GLEITEN_NICHT.test(m.h || '')) o.gleiten = true;
      const seg = segment(cur, nk, o);
      // bleibt der Oberkörper stehen, bleibt auch der Blick, wo er ist
      if (tech && tech.halten && Math.abs(nk.byaw + nk.up.look - cur.byaw - cur.up.look) < 20) seg.lookAbs = [cur.byaw + cur.up.look, nk.byaw + nk.up.look];
      // blickt der Kopf schon dorthin, wohin sich der Körper wendet (Bassai Dai 41 → 42), läuft er nicht noch voraus
      else if (Math.abs(nk.byaw - cur.byaw) >= 90 - 1e-6 && Math.abs(nk.byaw + nk.up.look - cur.byaw - cur.up.look) < 20) seg.lookAbs = [cur.byaw + cur.up.look, nk.byaw + nk.up.look];
      if (m.via) {
        const s = m.via[0] ? 'R' : 'L';
        seg.via = { s, c: [-m.via[1] * SCALE, m.via[2] * SCALE], rel: wrap(-m.via[3] + m.body) };
        // Namigaeshi: der Fuß kommt knapp bis zur Mitte zwischen beiden Füßen, etwas vor der Standlinie – aus dem Stand der
        // Figur gerechnet (der Punkt der Skizze gälte nur für ihren breiteren Stand)
        if (o.welle) {
          seg.welle = true;
          const a = cur.low[s].c;
          seg.via.c = add(mix(a, cur.low[other(s)].c, 0.45), mul(fwd(nk.byaw), 0.16));
        }
      }
      segs.push(seg);
      mark(tS + d, Object.assign({ zw: zw.map((u) => tS + u * d), arm: az && Object.assign({ t0: tS, d }, az), vorBis }, vl ? { start: tS } : {}));
      cur = nk;
      if (tech && tech.schnapp) {
        // kurz stehen lassen, dann zurück – das zählt nicht mehr zur Bewegung (ends: der Treffer)
        const t0 = st.t + d + Math.min(0.1, 0.08 * gap);
        // zurück auf derselben Bahn wie zum Treffer, nur rückwärts (nicht auf dem kürzesten Weg quer hinüber)
        const tr = track(tech, side);
        const mitBlick = (p) => (look == null ? p : M(p, { look }));
        const rest = { low: nk.low, byaw: nk.byaw, up: mitBlick(tr(0)) };
        segs.push(Object.assign(segment(nk, rest, { t0, t1: t0 + Math.min(0.28, 0.3 * gap), arms: (u) => mitBlick(tr(1 - smooth(u))) }), { nach: true }));
        if (st.teil !== 1) marks[marks.length - 1].info.zurueck = t0 + Math.min(0.28, 0.3 * gap);
        cur = rest;
      }
    });
    richtung();
    // Armwege (ARMWEG): über die ganze Bewegung, wie der Bewegungs-Editor sie zeigt (von ihrem Beginn bis zur Zählstellung)
    marks.forEach((mk) => {
      const aw = mk.n != null && ((ERSATZ_WEG && ERSATZ_WEG[`${k.id} #${mk.n}`]) || ARMWEG[`${k.id} #${mk.n}`]);
      if (!aw || armWege.some((w) => w.n === mk.n)) return;
      const tl = E.timeline(wegKeys(aw));
      armWege.push({ n: mk.n, t0: mk.info && mk.info.start != null ? mk.info.start : mk.t, t1: mk.t1, tl, aw, mk });
    });
    steps.forEach((st, i) => segs.forEach((sg) => {
      const z = sg.zaehl != null ? sg.zaehl : sg.t0;
      if (z < st.t - 1e-9 || (i + 1 < steps.length && z >= steps[i + 1].t - 1e-9)) return;
      if (!sg.nach) ends[i] = Math.max(ends[i], sg.t1);
      starts[i] = Math.min(starts[i], sg.t0);
      fertig[i] = Math.max(fertig[i], sg.t1);
    }));
    const dur = segs[segs.length - 1].t1 + 1;
    function grund(t) {
      let i = 0;
      while (i + 1 < segs.length && segs[i + 1].t0 <= t) i++;
      const sg = segs[i];
      const u = clamp((t - sg.t0) / (sg.t1 - sg.t0));
      return sg.at ? sg.at(u) : poseAt(sg, u);
    }
    // Körperwerte eines Armwegs (koerper): Abweichungen von der gerechneten Stellung zu den Zeiten der Bilder, dazwischen
    // weich ein- und ausgeblendet (einmal gerechnet, beim ersten Gebrauch)
    function koerperWeg(w) {
      if (w.kw) return w.kw;
      const { rotate, move } = SK.fig3dPose;
      const by = w.mk.byaw || 0;
      const Pe = E.full(grund(w.t1));
      const c = [(Pe.L.x + Pe.R.x) / 2, (Pe.L.z + Pe.R.z) / 2];
      const a = by * RAD;
      const welt = (v) => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)];
      const tk = (te) => w.t0 + wegUZ(w.aw, w.t1 - w.t0, te / w.aw.dur) * (w.t1 - w.t0);
      w.kw = w.aw.koerper.map(([te, o]) => {
        const B = E.full(move(rotate(grund(tk(te)), -by, c), -c[0], -c[1]));
        const r = { t: tk(te) };
        if (o.yaw != null) { r.yaw = wrap(o.yaw - B.yaw); r.yawW = o.yaw + by; }
        if (o.pelvis) r.pel = welt([o.pelvis[0] - B.pelvis[0], 0, o.pelvis[1] - B.pelvis[2]]);
        if (o.hoehe != null) r.hoe = o.hoehe - B.pelvis[1];
        if (o.kL) r.kL = welt(o.kL);
        if (o.kR) r.kR = welt(o.kR);
        if (o.fL != null) r.fL = o.fL;
        if (o.fR != null) r.fR = o.fR;
        if (o.huefte != null) r.hueft = o.huefte + by;
        r.leer = !Object.keys(o).length;
        r.nul = Object.keys(o).filter((q) => o[q] === null).map((q) => (q === 'pelvis' ? 'pel' : q === 'hoehe' ? 'hoe' : q));
        return r;
      });
      return w.kw;
    }
    // Nach einem Armweg: Unterschied seiner Endhaltung zur gerechneten (Arme), voll bis zum Beginn der nächsten
    // Bewegung, mit ihr weich ausgeblendet (einmal gerechnet)
    function nachWeg(w) {
      if (w.nach) return w.nach;
      const A = E.full(w.tl(1));
      A.hL = clear(A.hL, w.aw.seitlich);
      A.hR = clear(A.hR, w.aw.seitlich);
      const G = E.full(grund(w.t1));
      const d = {};
      ARMTEILE.forEach((q) => { if (Array.isArray(A[q]) && Array.isArray(G[q])) d[q] = A[q].map((x, i) => x - G[q][i]); else if (typeof A[q] === 'number' && typeof G[q] === 'number') d[q] = A[q] - G[q]; });
      const nm = marks[marks.indexOf(w.mk) + 1];
      const a = nm ? (nm.info && nm.info.start != null ? nm.info.start : nm.t) : w.t1 + 1;
      return (w.nach = { d, a, e: Math.max(a + 0.05, nm ? nm.t1 : a + 1) });
    }
    // Am Anfang eines Armwegs: Unterschied der Stellung, in der die Figur ankommt (gerechnet), zu seinem ersten Bild (Arme) –
    // sonst sprangen die Arme, wenn das erste Bild nicht genau passte (Heian Godan 23: linker Ellbogen 7 cm); e: Zeit des
    // zweiten Bildes (einmal gerechnet)
    function anfangWeg(w) {
      if (w.vor) return w.vor;
      const vorher = armWege.find((v) => v !== w && Math.abs(v.t1 - w.t0) < 1e-6);
      const G = E.full(vorher ? E.full(vorher.tl(1)) : grund(w.t0));
      // (wirkt ein Armweg davor noch nach – nachWeg –, kommt die Figur mit dessen Endhaltung an: Bassai Dai 25 → 26)
      const nach = !vorher && armWege.find((v) => v !== w && v.t1 < w.t0 && nachWeg(v).e > w.t0);
      if (nach) {
        const { d, a, e } = nachWeg(nach);
        const g = 1 - smooth(clamp((w.t0 - a) / (e - a)));
        Object.keys(d).forEach((q) => (G[q] = Array.isArray(d[q]) ? G[q].map((x, i) => x + d[q][i] * g) : G[q] + d[q] * g));
      }
      const A = E.full(w.tl(0));
      A.hL = clear(A.hL, w.aw.seitlich);
      A.hR = clear(A.hR, w.aw.seitlich);
      const d = {};
      ARMTEILE.forEach((q) => { if (Array.isArray(A[q]) && Array.isArray(G[q])) d[q] = G[q].map((x, i) => x - A[q][i]); else if (typeof A[q] === 'number' && typeof G[q] === 'number') d[q] = G[q] - A[q]; });
      const k1 = w.aw.keys[1] ? w.aw.keys[1][0] / w.aw.dur : 1;
      return (w.vor = { d, e: w.t0 + Math.max(1e-3, wegUZ(w.aw, w.t1 - w.t0, k1)) * (w.t1 - w.t0) });
    }
    function pose(t) {
      const P = grund(t);
      const aw = armWege.find((w) => t >= w.t0 && t <= w.t1);
      if (!aw) {
        const wn = armWege.find((w) => t > w.t1 && t < nachWeg(w).e);
        if (!wn) return P;
        const { d, a, e } = nachWeg(wn);
        const g = 1 - smooth(clamp((t - a) / (e - a)));
        const o = Object.assign({}, E.full(P));
        Object.keys(d).forEach((q) => (o[q] = Array.isArray(d[q]) ? o[q].map((x, i) => x + d[q][i] * g) : o[q] + d[q] * g));
        return o;
      }
      const A = E.full(aw.tl(wegU(aw.aw, aw.t1 - aw.t0, (t - aw.t0) / (aw.t1 - aw.t0))));
      const o = Object.assign({}, P);
      ARMTEILE.forEach((q) => (o[q] = A[q]));
      o.hL = clear(o.hL, aw.aw.seitlich);
      o.hR = clear(o.hR, aw.aw.seitlich);
      // am Anfang: Unterschied zur Stellung, in der die Figur ankommt, bis zum zweiten Bild weich ausgeblendet
      const { d: d0, e: e0 } = anfangWeg(aw);
      const g0 = 1 - smooth(clamp((t - aw.t0) / (e0 - aw.t0)));
      if (g0 > 0) Object.keys(d0).forEach((q) => (o[q] = Array.isArray(d0[q]) ? o[q].map((x, i) => x + d0[q][i] * g0) : o[q] + d0[q] * g0));
      if (!aw.aw.koerper) return o;
      const Pf = E.full(P);
      const kw = koerperWeg(aw);
      // je Wert die beiden Bilder davor und danach, die ihn nennen (ein leeres Bild: dort gilt die gerechnete Stellung)
      const um = (q) => {
        const hat = kw.filter((r) => r.leer || r[q] != null || r.nul.includes(q));
        let j = 0;
        while (j + 1 < hat.length && hat[j + 1].t <= t) j++;
        const k0 = hat[j];
        const k1 = hat[Math.min(j + 1, hat.length - 1)];
        const u = k1.t > k0.t ? clamp((t - k0.t) / (k1.t - k0.t)) : 0;
        return { k0, k1, u, v: q[0] === 'f' ? u : smooth(u) };
      };
      // (Füße linear zwischen den Bildern, sonst stockte ihre Drehung an jedem Bild)
      const mix = (q) => { const { k0, k1, v } = um(q); return (k0[q] != null ? k0[q] : 0) * (1 - v) + (k1[q] != null ? k1[q] : 0) * v; };
      // (nennen beide Bilder eine Hüftdrehung, läuft sie direkt von der einen zur anderen – als Abstand zur gerechneten
      // Drehung überblendet, die darunter weiterläuft, pendelte die Hüfte hin und her: Heian Godan 13, bis 12°)
      if (kw.some((r) => r.yaw != null)) {
        // (dort gleichmäßig von Bild zu Bild, damit sie an keinem Bild anhält – mehrere Bilder ergeben so eine weiche Kurve)
        const { k0, k1, u } = um('yaw');
        o.yaw = k0.yawW != null && k1.yawW != null && k1 !== k0 ? Pf.yaw + wrap(k0.yawW + (k1.yawW - k0.yawW) * u - Pf.yaw) : Pf.yaw + mix('yaw');
      }
      // Hüfte allein (huefte): die Schultern bleiben, wo sie gerechnet stehen
      if (kw.some((r) => r.hueft != null)) {
        const { k0, k1, v } = um('hueft');
        // (vor dem ersten und nach dem letzten Bild gilt die gerechnete Drehung)
        if ((k0.hueft != null || k1.hueft != null) && t >= k0.t) {
          const fest = (k) => (k.hueft != null ? k.hueft : k.yawG != null ? k.yawG : (k.yawG = E.full(grund(k.t)).yaw));
          const a0 = fest(k0);
          const y = o.yaw != null ? o.yaw : Pf.yaw;
          const d = wrap(a0 + wrap(fest(k1) - a0) * v - y);
          o.yaw = y + d;
          o.chest = (o.chest != null ? o.chest : Pf.chest) - d;
        }
      }
      if (kw.some((r) => r.pel)) {
        const { k0, k1, v } = um('pel');
        const d0 = k0.pel || [0, 0, 0];
        const d1 = k1.pel || [0, 0, 0];
        o.pelvis = Pf.pelvis.map((x, q) => x + d0[q] * (1 - v) + d1[q] * v);
      }
      if (kw.some((r) => r.hoe != null)) {
        o.pelvis = (o.pelvis || Pf.pelvis).slice();
        o.pelvis[1] += mix('hoe');
      }
      ['L', 'R'].forEach((s) => {
        let F = Pf[s];
        // Knie: Richtung zum Knie (wie der Editor sie angibt), mit der gerechneten Richtung überblendet
        const q = 'k' + s;
        if (kw.some((r) => r[q])) {
          const { k0, k1, v } = um(q);
          const g = (k0[q] ? 1 - v : 0) + (k1[q] ? v : 0);
          const ziel = k0[q] && k1[q] ? k0[q].map((x, i) => x * (1 - v) + k1[q][i] * v) : k0[q] || k1[q];
          if (ziel) {
            const yw = F.yaw * RAD;
            const kp0 = Math.hypot(...F.kp) > 0.01 ? F.kp : [Math.sin(yw), 0.15, Math.cos(yw)];
            F = Object.assign({}, F, { kp: kp0.map((x, i) => x * (1 - g) + ziel[i] * g) });
          }
        }
        // Fuß: dreht um so viele Grad weiter (fL, fR), damit er in der Richtung des Knies bleibt
        if (kw.some((r) => r['f' + s] != null)) F = Object.assign({}, F, { yaw: F.yaw + mix('f' + s) });
        if (F !== Pf[s]) o[s] = F;
      });
      return o;
    }
    // Zählzeit zum Zeitpunkt t (für Anzeige und Sprünge)
    const markAt = (t) => { let i = -1; while (i + 1 < marks.length && marks[i + 1].t <= t) i++; return i; };
    // Tiefste Hüfthöhe, die zum Zeitpunkt t gewollt sein kann (für die Prüfung): 0,6 m, in einem tieferen Stand (Ude-tate) weniger
    const tief = (t) => {
      let i = 0;
      while (i + 1 < segs.length && segs[i + 1].t0 <= t) i++;
      const sg = segs[i];
      return sg.A ? Math.min(0.6, sg.A.low.h - 0.06, sg.B.low.h - 0.06) : 0.6;
    };
    // Blickpunkt der Kamera bei langsam gleitendem Fuß: Folgte sie der Hüfte, die dabei aufs Standbein geht, wanderte der
    // Standfuß durchs Bild – am Anfang sogar weiter als der gleitende Fuß. Stattdessen bleibt sie stehen, wo sie vor der
    // Bewegung war (ohne Schwenk). Sobald der Fuß angekommen ist, holt sie ruhig und gleichmäßig auf, bis dorthin, wo sie
    // am Ende der nächsten Bewegung ohnehin stünde: Kommt die Figur zurück (Bassai Dai 35, 37 stampfen an die alte Stelle),
    // bewegt sie sich kaum; wandert die Figur weiter (Tekki Shodan 8 nach dem Kreuzschritt), holt sie nicht erst in der
    // schnellen Bewegung auf einmal auf – das sah aus, als spränge das Bild.
    // glatt(t): der gewöhnliche (geglättete) Blickpunkt
    const ruhe = segs.filter((sg) => sg.gleiten).map((sg) => {
      const i = segs.indexOf(sg);
      const vor = segs[i - 1];
      const nach = segs[i + 1];
      // (stehen bleibt sie, sobald die Bewegung davor fertig ist)
      return { a: vor ? Math.min(vor.t1, sg.t0) : sg.t0, e: sg.t0 + GL_FUSS[1] * (sg.t1 - sg.t0), g: nach ? nach.t1 + KAM_VORAUS : sg.t1 + KAM_ZURUECK };
    });
    const blick = (t, glatt) => {
      const r = ruhe.filter((x) => x.a < t).pop();
      if (!r || t >= r.g) return glatt(t);
      if (!r.H) r.H = blick(r.a, glatt);
      if (t <= r.e) return r.H;
      if (!r.G) r.G = glatt(r.g);
      return mix(r.H, r.G, ramp(r.e, r.g, t));
    };
    return { kata: k, beat, dur, pose, blick, marks, markAt, ends, starts, fertig, warn, tief, lines: k.ansage.lines.map((l) => [-l[0] * SCALE, l[1] * SCALE, -l[2] * SCALE, l[3] * SCALE]) };
  }

  // Prüfung des fertigen Ablaufs: jedes Bild rechenbar, Füße am Boden erreichen ihren Platz, keine Sprünge
  function check(anim, fps = 60) {
    const out = [];
    let prev = null;
    let low = 0;
    let lowAt = 0;
    for (let i = 0; i <= anim.dur * fps; i++) {
      const t = i / fps;
      const P = anim.pose(t);
      const J = E.solve(P);
      const flat = JSON.stringify(J);
      if (/null|NaN/.test(flat)) { out.push(`${t.toFixed(2)} s: Bild nicht rechenbar`); break; }
      ['L', 'R'].forEach((s) => {
        const miss = Math.hypot(J['ankle' + s][0] - P[s].x, J['ankle' + s][1] - P[s].y, J['ankle' + s][2] - P[s].z);
        if (miss > 0.004) out.push(`${t.toFixed(2)} s: Fuß ${s} erreicht seinen Platz nicht (${Math.round(miss * 1000)} mm)`);
      });
      if (prev) {
        ['fistL', 'fistR', 'ankleL', 'ankleR', 'pel', 'head'].forEach((q) => {
          const v = Math.hypot(J[q][0] - prev[q][0], J[q][1] - prev[q][1], J[q][2] - prev[q][2]) * fps;
          // Fäuste und ein Fuß in der Luft (Tritt) dürfen schnell sein, alles andere nicht (Tritt im schnellsten Takt, wenn das
          // Knie schon in der Zählzeit davor angezogen wurde – Heian Yondan 6, 9: gut 30 m/s). Ein Fuß am Boden etwas mehr als
          // Hüfte und Kopf: der größte Schritt im schnellsten Takt (Heian Sandan 9, gut 2 m in 0,3 s) kommt auf 14 m/s
          const fast = q.startsWith('fist') || (q.startsWith('ankle') && Math.max(J[q][1], prev[q][1]) > 0.15);
          if (v > (fast ? (q.startsWith('ankle') ? 34 : 28) : q.startsWith('ankle') ? 16 : 12)) out.push(`${t.toFixed(2)} s: ${q} springt (${v.toFixed(1)} m/s)`);
        });
      }
      const min = anim.tief ? anim.tief(t) : 0.6;
      if (min - P.pelvis[1] > low) { low = min - P.pelvis[1]; lowAt = P.pelvis[1]; }
      prev = J;
    }
    if (low > 0) out.push(`Hüfte sinkt bis ${lowAt.toFixed(2)} m (Stand der Karte zu lang für die Beine)`);
    return out;
  }

  /* ---------- Momentaufnahme für den Bewegungs-Editor ---------- */
  // Bewegung n des fertigen Ablaufs als wenige Bilder: Start (Stellung davor), Ausholen bzw. Knie bzw. Teil 1, Ende (die
  // Zählzeit) und, falls die Technik zurückschnappt, Zurück. Die Figur steht dabei im Körperrahmen der Endstellung: Mitte
  // zwischen den Knöcheln am Nullpunkt, Körperrichtung nach vorn (+z) – wie die Posen in js/figur-posen.js. Arme, Hüftdrehung,
  // Oberkörper und Blick sind damit genau die Werte der Abläufe; Füße und Hüfte liegen relativ zur Endstellung.
  const standOf = (stance) => (STAND.find(([rx]) => rx.test(stance || '')) || [])[1] || null;
  // (n: Nummer der Bewegung oder 'Yoi' bzw. 'Naore')
  function moment(anim, n) {
    const mk = anim.marks.find((m) => (typeof n === 'string' ? m.cmd === n : m.n === n));
    if (!mk) return null;
    const I = mk.info || {};
    // (vorlauf: die Bewegung beginnt schon vor ihrer Zählzeit)
    const t0 = I.start != null ? I.start : mk.t;
    const fr = [{ name: 'Start', t: t0 }];
    const add1 = (name, t) => { if (t != null && t > t0 + 0.02 && t < mk.t1 - 0.02) fr.push({ name, t }); };
    add1('Teil 1', I.teil1);
    add1(I.ausName || 'Ausholen', I.aus);
    (I.zw || []).forEach((t, i) => add1(i ? `Zwischenbild ${i}` : 'Ausholen', t));
    (I.bilder || []).forEach((b) => add1(b.name, b.t));
    // Tritt: das Bild, in dem der Fuß am weitesten von der Hüfte weg ist
    if (I.tritt) {
      let best = null;
      for (let i = 1; i < 40; i++) {
        const t = I.tritt.t0 + ((I.tritt.t1 - I.tritt.t0) * i) / 40;
        const J = E.solve(anim.pose(t));
        const a = J['ankle' + I.tritt.s];
        const dd = Math.hypot(a[0] - J.pel[0], a[1] - J.pel[1], a[2] - J.pel[2]);
        if (!best || dd > best.d) best = { t, d: dd };
      }
      if (best) add1('Tritt', best.t);
    }
    // Armweg (ARMWEG): jedes seiner Bilder ist ein Bild des Editors (sonst zöge ein unsichtbares Bild die Arme)
    const armweg = ARMWEG[`${anim.kata.id} #${n}`];
    if (armweg) {
      armweg.keys.forEach(([te]) => {
        const t = t0 + wegUZ(armweg, mk.t1 - t0, te / armweg.dur) * (mk.t1 - t0);
        if (!fr.some((f) => Math.abs(f.t - t) < 0.015)) add1('Armweg', t);
      });
    }
    fr.sort((a, b) => a.t - b.t);
    fr.push({ name: 'Ende', t: mk.t1, ende: true });
    if (I.zurueck) fr.push({ name: 'Zurück', t: I.zurueck });
    const { rotate, move } = SK.fig3dPose;
    const Pe = E.full(anim.pose(mk.t1));
    const c = [(Pe.L.x + Pe.R.x) / 2, (Pe.L.z + Pe.R.z) / 2];
    const byaw = mk.byaw || 0;
    const at = (t) => E.full(move(rotate(anim.pose(t), -byaw, c), -c[0], -c[1]));
    // Zeit t der Kata → Zeit im Arm-Ablauf (null: davor bzw. ohne Ablauf) – für Bilder, die der Editor einfügt
    const armT = (t) => {
      const a = I.arm;
      if (!a) return null;
      const u = (t - a.t0) / a.d;
      if (u < a.u0 - 1e-6 || u > 1 + 1e-6) return null;
      return Math.round((a.ta + ((u - a.u0) / (1 - a.u0 || 1)) * (a.tb - a.ta)) * 1000) / 1000;
    };
    // Armweg der ganzen Bewegung (ARMWEG): er ersetzt dort die Arme des Ablaufs – eingefügte Bilder gehören dann in ihn
    const wegId = `${anim.kata.id} #${n}`;
    const weg = ARMWEG[wegId];
    // Zeit t der Kata → Sekunden im Armweg (wie im Eintrag in ARMWEG, bei dessen Dauer dur)
    const wegT = weg ? (t) => Math.round(wegU(weg, mk.t1 - t0, (t - t0) / (mk.t1 - t0)) * weg.dur * 1000) / 1000 : null;
    // Zeit t der Kata → Anteil der Bewegung, wenn t auf dem Weg vor dem Arm-Ablauf liegt (vorBilder), sonst null
    const vorU = (t) => {
      if (weg || I.vorBis == null) return null;
      const u = (t - t0) / (mk.t1 - t0);
      return u > 1e-3 && u < I.vorBis - 1e-3 && armT(t) == null ? Math.round(u * 1e4) / 1e4 : null;
    };
    // Eingefügte Bilder des Editors als echte Bilder: liste = [{ t: Zeit der Kata, d: Änderung gegenüber der App (Arme,
    // Hüfte, Oberkörper, Blick; Rahmen der Endstellung, Seite der Bewegung) }]. Im Arm-Ablauf bekommt der Ablauf an der
    // Stelle armT(t) ein zusätzliches Bild (Pose des Ablaufs dort plus Änderung, Übergang fließend); hat die Bewegung einen
    // Armweg, kommt das Bild in ihn (nur die Arme); davor (vorU) wird es eines der vorBilder (nur die Arme). Die Kata wird
    // damit neu gerechnet – so, wie das Bild danach in die App käme. Ergebnis: at wie oben (Füße unverändert) oder null
    const neu = (ersatz, weg2, vor) => {
      let an;
      ERSATZ = ersatz;
      ERSATZ_WEG = weg2;
      ERSATZ_VOR = vor;
      try { an = build(anim.kata, { beat: anim.beat }); } finally { ERSATZ = null; ERSATZ_WEG = null; ERSATZ_VOR = null; }
      return (t) => E.full(move(rotate(an.pose(t), -byaw, c), -c[0], -c[1]));
    };
    const mitBildern = (liste) => {
      if (!liste.length) return null;
      if (weg) {
        const tlW = E.timeline(wegKeys(weg));
        // (als Bilder mit ausgeschriebenem Übergang, Zeit in Sekunden des Armwegs)
        const keys = wegKeys(weg).map((k) => Object.assign({}, k, { t: k.t * weg.dur }));
        liste.forEach(({ t, d }) => {
          const te = wegT(t);
          const P = E.full(tlW(te / weg.dur));
          addD(P, d, ARMTEILE);
          const p = {};
          ARMTEILE.forEach((q) => (p[q] = P[q]));
          const j = keys.findIndex((k) => Math.abs(k.t - te) < 1e-3);
          if (j >= 0) keys[j] = Object.assign({}, keys[j], { p: Object.assign({}, keys[j].p, p) });
          else bildEin(keys, te, p);
        });
        return neu(null, { [wegId]: Object.assign({}, weg, { keys: keys.map((k) => [k.t, k.p, k.e].concat(k.teil ? [k.teil] : [])) }) }, null);
      }
      const vor = liste.filter(({ t }) => vorU(t) != null);
      const abl = liste.filter(({ t }) => armT(t) != null);
      if (!vor.length && !abl.length) return null;
      let ersatz = null;
      const a = I.arm;
      const d0 = abl.length && a && a.def ? defOf(a.def) : null;
      if (d0 && d0.keys) {
        const tl = E.timeline(d0.keys);
        const flipped = a.seite && I.quelle && I.quelle.seite !== a.seite;
        const keys = d0.keys.map((k) => Object.assign({}, k));
        abl.forEach(({ t, d }) => {
          const u = (t - a.t0) / a.d;
          const x = a.ta + ((u - a.u0) / (1 - a.u0 || 1)) * (a.tb - a.ta);
          let P = E.full(tl(x));
          if (flipped) P = E.full(flip(P));
          addD(P, d);
          if (flipped) P = E.full(flip(P));
          const p = upper(P);
          const j = keys.findIndex((k) => Math.abs(k.t - x) < 1e-3);
          if (j >= 0) keys[j] = Object.assign({}, keys[j], { p: Object.assign({}, keys[j].p, p) });
          else bildEin(keys, x, p);
        });
        ersatz = { [a.def]: Object.assign({}, d0, { keys }) };
      }
      return neu(ersatz, null, vor.length ? { [wegId]: vor } : null);
    };
    // Übergang je eingefügtem Bild (Zeiten der Kata ts), wie mitBildern ihn setzt (bildEin) – für die Ausgabe des Editors:
    // „fl“ oder „io, teil [0, 0.4]; Bild danach (t = …) teil [0.4, 1]“ (null: nicht im Ablauf bzw. Armweg)
    const einbau = (ts) => {
      const r3 = (v) => Math.round(v * 1000) / 1000;
      const d0 = !weg && I.arm && I.arm.def ? defOf(I.arm.def) : null;
      const keys = weg ? wegKeys(weg).map((k) => Object.assign({}, k, { t: k.t * weg.dur })) : d0 && d0.keys ? d0.keys.map((k) => Object.assign({}, k)) : null;
      const zu = (t) => (weg ? wegT(t) : armT(t));
      if (!keys) return ts.map(() => null);
      ts.filter((t) => t != null && zu(t) != null).forEach((t) => { if (!keys.some((k) => Math.abs(k.t - zu(t)) < 1e-3)) bildEin(keys, zu(t), {}); });
      return ts.map((t) => {
        const x = t == null ? null : zu(t);
        const j = x == null ? -1 : keys.findIndex((k) => Math.abs(k.t - x) < 1e-6);
        if (j < 0) return null;
        const X = keys[j];
        const B = keys[j + 1];
        if (!X.teil) return `Übergang ${X.e}`;
        return `Übergang ${X.e}, teil [${r3(X.teil[0])}, ${r3(X.teil[1])}]${B && B.teil ? `; Bild danach (t = ${r3(B.t)}) teil [${r3(B.teil[0])}, ${r3(B.teil[1])}]` : ''}`;
      });
    };
    return { kata: anim.kata, n, beat: anim.beat, kan: mk.kan, ro: mk.ro, kiai: !!mk.kiai, stand: I.stand, standFigur: standOf(I.stand), tech: I.tech, quelle: I.quelle, frames: fr, t0: fr[0].t, t1: fr[fr.length - 1].t, byaw: wrap(byaw), at, armT: weg ? () => null : armT, wegT, vorU, mitBildern, einbau };
  }
  // Wo ein Ablauf in den Kata vorkommt (freigegebene und Vorschau): „Heian Shodan 9“ …
  function nutzung(def) {
    const out = [];
    KATA.concat(VORSCHAU).forEach((id) => {
      const k = SK.kata[id];
      if (!k || !k.ansage) return;
      SK.ansageTimeline(k, 2, true).forEach((st) => {
        if (st.kind !== 'move') return;
        const t = techFor(k, st);
        if (t && (t.def === def || t.ganz === def || (t.vor && t.vor.def === def))) out.push(`${k.name} ${st.n}`);
      });
      if (def && (yoiDefOf(k) || YOI_GRUND[0]) === def) out.push(`${k.name} Yoi`);
      if (def && naoreDefOf(k) === def) out.push(`${k.name} Naore`);
    });
    return out;
  }

  /* ---------- Bühne für den Kata-Trainer ---------- */
  // Freigegebene Kata: Ablauf von Hand durchgesehen, alle Stände und Techniken haben eine Figur (validate.js prüft das)
  const KATA = ['heian-shodan', 'heian-nidan', 'heian-sandan', 'heian-yondan', 'heian-godan', 'tekki-shodan', 'bassai-dai', 'kanku-dai'];
  // Vorschau: Kata, an denen gerade gebaut wird – nur im Bearbeiten-Modus (Einstellungen) im Kata-Trainer zu sehen, mit dem
  // Etikett „Figur · Vorschau“; zum Freigeben von hier nach KATA
  const VORSCHAU = ['jion'];
  const bearbeiten = () => !!(SK.poseEditor && SK.poseEditor.enabled());
  const vorschau = (k) => VORSCHAU.includes(k.id) && !KATA.includes(k.id);
  const can = (k) => (KATA.includes(k.id) || (vorschau(k) && bearbeiten())) && !!k.ansage && E.ok();
  // Kamera (die erste gilt beim Start): yaw 0 = von vorne (die Figur schaut am Anfang zur Kamera), 180 = von hinten (links bleibt links)
  const CAMS = [
    ['Von vorne', { yaw: -22, pitch: 16, dist: 6.2 }],
    ['Von hinten', { yaw: 158, pitch: 20, dist: 6.2 }],
    ['Von der Seite', { yaw: -90, pitch: 12, dist: 6.4 }],
    ['Von oben', { yaw: 180, pitch: 78, dist: 7.2 }],
  ];
  // Bildpunkte je Bild: in Bewegung nach der Einstellung „Bildqualität“ (Figur3D.quality, bei „automatisch“ nach der
  // gemessenen Bildrate), im Stand scharf; PX_STILL nur bei „flüssig“ (wie früher)
  const PX_STILL = 1000000;

  // Liefert die Bühne: node (Leinwand, kleine Karte, Kamera-Knopf) und die Steuerung. Die Zeit t läuft in Sekunden wie in
  // SK.ansageTimeline(k, beat, true); gerechnet wird erst mit dem ersten beat().
  function stage(k) {
    const { el } = SK.util;
    const cv = el('canvas', { class: 'ans-fig-cv', role: 'img', 'aria-label': `${k.name} als 3D-Figur` });
    const mapCv = el('canvas', { class: 'ans-fig-map', width: '192', height: '192', 'aria-hidden': 'true' });
    const camBtn = el('button', { class: 'ans-fig-cam', type: 'button', title: 'Blickwinkel wechseln' });
    const zoomBtn = (d, text, label) => el('button', { type: 'button', 'data-zoom': String(d), text, 'aria-label': label, title: label, onclick: () => setZoom(zoom + d * ZOOM_STEP) });
    const zoomBar = el('div', { class: 'ans-fig-zoom', role: 'group', 'aria-label': 'Zoom' }, zoomBtn(-1, '−', 'Weiter weg (ganzer Bereich)'), zoomBtn(1, '+', 'Näher heran (folgt der Figur)'));
    const node = el('div', { class: 'ans-fig', hidden: true }, cv, mapCv, el('div', { class: 'ans-fig-bar' }, camBtn, zoomBar));
    const ctx = cv.getContext('2d');
    const mg = mapCv.getContext('2d');
    const anims = new Map();
    let anim = null;
    let camIdx = 0;
    const cam = Object.assign({ fov: 30 }, CAMS[0][1]);
    let t = 0;
    let t0 = 0;
    let tEnd = 0;
    // Zeitlupe: der Ablauf eines Takts läuft lupe-mal langsamer ab. Außen (Ansage) zählt die gedehnte Zeit, innen t die des
    // Ablaufs – so bleibt jede Bewegung samt Kime gleich, nur langsamer.
    let lupe = 1;
    let clock = 0;
    let moving = false;
    let dann = null; // danach gleich weiter: [a, b] (run mit drittem Wert)
    let drag = null;
    let rough = false;
    let raf = 0;
    let on = false;
    // Zoom: 0 = ganzer Bereich der Kata (Kamera steht still über seiner Mitte), darunter noch weiter weg, 1 = nah an der
    // Figur (Kamera folgt ihr), darüber noch näher.
    // zoomShown läuft dem Wert weich nach.
    let zoom = 1;
    let zoomShown = 1;
    // Sprung in der Zeit (Durchschalten mit den Pfeiltasten überspringt die Pausen, in denen die Kamera der Figur nachgeht;
    // Sprung zu einer Zählzeit): die Kamera gleitet in KAM_WEICH Sekunden an die neue Stelle, statt mit dem Bild zu springen
    let camC = null;
    let camVon = null;
    let camT0 = 0;
    let camSprung = false;
    const springe = (neu) => { if (Math.abs(neu - t) > KAM_SPRUNG) camSprung = true; };
    let area = null;
    const pts = new Map();
    let pinch = 0;

    // Blickpunkt: Hüfte der Figur, über gut eine Sekunde geglättet (rein aus dem Zeitpunkt – auch beim Springen ruhig)
    function glatt(at) {
      let x = 0;
      let z = 0;
      for (let i = -3; i <= 3; i++) {
        const P = anim.pose(clamp(at + i * 0.22, 0, anim.dur));
        x += P.pelvis[0] / 7;
        z += P.pelvis[2] / 7;
      }
      return [x, z];
    }
    // (beim langsamen Heranziehen am Boden bleibt sie stehen – anim.blick)
    const center = (at) => anim.blick(at, glatt);
    // Bereich, den die Figur in der Kata durchläuft: Linien der Bodenkarte und Weg der Hüfte, mit Rand für Arme und
    // Füße am Boden, dazu Kopfhöhe über dem Weg. c, r: Mitte und Radius (für den Boden).
    function areaOf(a) {
      const flat = [];
      a.lines.forEach((l) => flat.push([l[0], l[1]], [l[2], l[3]]));
      const path = [];
      for (let u = 0; u <= a.dur; u += 0.5) { const P = a.pose(u); path.push([P.pelvis[0], P.pelvis[2]]); }
      const pts3 = [];
      [...flat, ...path].forEach(([x, z]) => [[0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]].forEach(([dx, dz]) => pts3.push([x + dx, 0, z + dz])));
      path.forEach(([x, z]) => pts3.push([x, 1.85, z]));
      const xs = pts3.map((p) => p[0]);
      const zs = pts3.map((p) => p[2]);
      const c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2];
      const r = Math.max(...pts3.map((p) => Math.hypot(p[0] - c[0], p[2] - c[1])));
      return { c, r, pts3, key: '', fit: null };
    }
    // Übersicht: Blickpunkt und Abstand, bei denen der ganze Bereich möglichst groß und mittig ins Bild passt
    function overview(v, w, h) {
      const key = `${w}x${h}:${v.yaw.toFixed(1)}:${v.pitch.toFixed(1)}`;
      if (area.key === key) return area.fit;
      let target = [area.c[0], 0.9, area.c[1]];
      let dist = 10;
      const extent = (d) => {
        const C = E.camera(Object.assign({}, v, { target, dist: d }), w, h);
        let x0 = 1e9;
        let x1 = -1e9;
        let y0 = 1e9;
        let y1 = -1e9;
        for (const p of area.pts3) {
          const q = [p[0] - C.ro[0], p[1] - C.ro[1], p[2] - C.ro[2]];
          if (q[0] * C.cw[0] + q[1] * C.cw[1] + q[2] * C.cw[2] < 0.3) return null;
          const [x, y] = C.project(p);
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
        return { C, x0, x1, y0, y1 };
      };
      for (let pass = 0; pass < 3; pass++) {
        let lo = 1.5;
        let hi = 80;
        for (let i = 0; i < 22; i++) {
          const m = (lo + hi) / 2;
          const e = extent(m);
          if (e && e.x1 - e.x0 <= w * 0.94 && e.y1 - e.y0 <= h * 0.9) hi = m; else lo = m;
        }
        dist = hi;
        // Bild des Bereichs in die Mitte schieben
        const e = extent(dist);
        if (!e) break;
        const k = (2 * dist) / (e.C.f * h);
        const sx = ((e.x0 + e.x1) / 2 - w / 2) * k;
        const sy = (h / 2 - (e.y0 + e.y1) / 2) * k;
        target = target.map((t, i) => t + e.C.cu[i] * sx + e.C.cv[i] * sy);
      }
      area.key = key;
      area.fit = { target, dist };
      return area.fit;
    }
    const ZOOM_MIN = -2;
    const ZOOM_MAX = 1.6;
    const ZOOM_STEP = 0.25;
    function setZoom(z) {
      zoom = clamp(z, ZOOM_MIN, ZOOM_MAX);
      zoomBar.querySelector('[data-zoom="-1"]').disabled = zoom <= ZOOM_MIN;
      zoomBar.querySelector('[data-zoom="1"]').disabled = zoom >= ZOOM_MAX;
      request();
    }
    const grounded = (J, s) => J['ankle' + s][1] < 0.09;
    function draw() {
      const cw = cv.clientWidth;
      const ch = cv.clientHeight;
      if (!on || !anim || !cw || !ch) return;
      const zooming = Math.abs(zoom - zoomShown) > 0.003;
      zoomShown = zooming ? zoomShown + (zoom - zoomShown) * 0.25 : zoom;
      let c = center(t);
      if (camSprung && camC) { camVon = camC; camT0 = performance.now(); }
      camSprung = false;
      if (camVon) {
        const f = (performance.now() - camT0) / 1000 / KAM_WEICH;
        if (f >= 1) camVon = null;
        else c = mix(camVon, c, smooth(f));
      }
      camC = c;
      const fast = moving || !!drag || zooming || !!camVon;
      const still = E.quality.still();
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5, Math.sqrt((fast ? E.quality.moving() : still == null ? PX_STILL : still) / (cw * ch)));
      const w = Math.max(120, Math.round(cw * dpr));
      const h = Math.max(120, Math.round(ch * dpr));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      const P = anim.pose(t);
      const J = E.solve(P);
      // im Hochformat weiter weg, damit auch ein breiter Stand ganz ins Bild passt; im Querformat (PC, Vollbild) näher
      // heran, dort ist seitlich genug Platz und die Figur füllt die Höhe besser
      const near = 1 - 0.2 * clamp((w / h - 1) / 0.5, 0, 1);
      const close = Math.max(cam.dist * near, (4.9 * h) / w);
      // Zwischen Übersicht und Nähe: Blickpunkt wandert von der Mitte des Bereichs zur Figur, der Abstand gleichmäßig
      // (im Verhältnis) vom ganzen Bereich bis nah heran
      const u = smooth(clamp(zoomShown));
      const ov = overview(cam, w, h);
      const all = Math.max(close, ov.dist);
      const near3 = [c[0], 0.78, c[1]];
      // Boden: in der Übersicht über den ganzen Bereich, nah nur um die Figur
      // unter 0 noch weiter weg (bis 4× so weit wie die Übersicht), der Boden wächst mit
      const far = Math.pow(2, Math.max(0, -zoomShown));
      const off = Math.hypot(ov.target[0] - area.c[0], ov.target[2] - area.c[1]);
      const floor = [lerp(area.r + off, 1.1, u), lerp((area.r + off) * far + 1.2, 2.3, u)];
      const dist = zoomShown < 0 ? all * far : all * Math.pow(close / all, zoomShown);
      const view = Object.assign({}, cam, { target: ov.target.map((x, i) => lerp(x, near3[i], u)), dist, floor });
      const decals = ['L', 'R'].filter((s) => grounded(J, s)).map((s) => ({ heel: J['heel' + s], toe: J['toe' + s], w: P.w[s === 'L' ? 0 : 1], a: 1, side: s }));
      ctx.clearRect(0, 0, w, h);
      E.draw(ctx, w, h, P, view, { mode: 0, style: 0, decals });
      rough = fast;
      mini(J);
    }
    // Kleine Karte: Embusen von oben (vorne ist oben, links ist links), Füße und Blickrichtung
    function mini(J) {
      const S = mapCv.width;
      const ext = anim.lines.reduce((a, l) => [Math.min(a[0], l[0], l[2]), Math.max(a[1], l[0], l[2]), Math.min(a[2], l[1], l[3]), Math.max(a[3], l[1], l[3])], [1e9, -1e9, 1e9, -1e9]);
      const sc = S / (Math.max(ext[1] - ext[0], ext[3] - ext[2]) + 1.4);
      const X = (x) => S / 2 - (x - (ext[0] + ext[1]) / 2) * sc;
      const Y = (z) => S / 2 - (z - (ext[2] + ext[3]) / 2) * sc;
      mg.clearRect(0, 0, S, S);
      mg.lineCap = 'round';
      mg.strokeStyle = '#b9b2a6';
      mg.lineWidth = 2.5;
      anim.lines.forEach((l) => { mg.beginPath(); mg.moveTo(X(l[0]), Y(l[1])); mg.lineTo(X(l[2]), Y(l[3])); mg.stroke(); });
      ['L', 'R'].forEach((s) => {
        const a = J['heel' + s];
        const b = J['toe' + s];
        mg.strokeStyle = grounded(J, s) ? '#1f2328' : '#9a948a';
        mg.lineWidth = 7;
        mg.beginPath();
        mg.moveTo(X(a[0]), Y(a[2]));
        mg.lineTo(X(b[0]), Y(b[2]));
        mg.stroke();
      });
      const hx = X(J.head[0]);
      const hy = Y(J.head[2]);
      mg.fillStyle = '#c62828';
      mg.beginPath();
      mg.moveTo(hx - J.hf[0] * 20, hy - J.hf[2] * 20);
      mg.lineTo(hx + J.hl[0] * 7, hy + J.hl[2] * 7);
      mg.lineTo(hx - J.hl[0] * 7, hy - J.hl[2] * 7);
      mg.fill();
    }
    // Ein Bild je Bildwechsel des Browsers; die Zeit läuft nach der Uhr (Echtzeit, auch wenn ein Bild länger dauert)
    function frame(now) {
      raf = 0;
      if (!on || !node.isConnected) return;
      if (moving) {
        t = Math.min(tEnd, t0 + (now - clock) / 1000 / lupe);
        if (t >= tEnd && dann) { springe(dann[0] / lupe); t0 = t = dann[0] / lupe; tEnd = dann[1] / lupe; clock = now; dann = null; }
        else if (t >= tEnd) moving = false;
      }
      draw();
      if (moving) E.quality.tick(now, cv.width * cv.height);
      if (moving || rough || camVon || Math.abs(zoom - zoomShown) > 0.003) request();
    }
    function request() {
      if (!raf && on) raf = requestAnimationFrame(frame);
    }
    function setCam(i) {
      camIdx = i % CAMS.length;
      Object.assign(cam, CAMS[camIdx][1]);
      camBtn.textContent = `Blick: ${CAMS[camIdx][0].replace(/^Von (der )?/, '')}`;
      camBtn.setAttribute('aria-label', `Blickwinkel: ${CAMS[camIdx][0]} – wechseln`);
      request();
    }
    camBtn.addEventListener('click', () => setCam(camIdx + 1));
    // Drehen mit Finger oder Maus: waagerecht dreht, senkrecht neigt (am Handy scrollt senkrecht die Seite).
    // Zwei Finger zoomen, ebenso Mausrad, − + und Doppelklick (wechselt zwischen ganzem Bereich und Nähe).
    const spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    cv.addEventListener('pointerdown', (ev) => {
      pts.set(ev.pointerId, [ev.clientX, ev.clientY]);
      cv.setPointerCapture(ev.pointerId);
      if (pts.size === 2) { pinch = spread(); drag = null; } else if (pts.size === 1) drag = [ev.clientX, ev.clientY];
    });
    cv.addEventListener('pointermove', (ev) => {
      if (pts.has(ev.pointerId)) pts.set(ev.pointerId, [ev.clientX, ev.clientY]);
      if (pts.size === 2 && pinch > 10) {
        const d = spread();
        setZoom(zoom + Math.log(d / pinch) * 1.6);
        pinch = d;
        return;
      }
      if (!drag) return;
      cam.yaw -= (ev.clientX - drag[0]) * 0.45;
      cam.pitch = clamp(cam.pitch + (ev.clientY - drag[1]) * 0.35, -2, 86);
      drag = [ev.clientX, ev.clientY];
      request();
    });
    const drop = (ev) => { pts.delete(ev.pointerId); pinch = 0; drag = null; request(); };
    cv.addEventListener('pointerup', drop);
    cv.addEventListener('pointercancel', drop);
    cv.addEventListener('wheel', (ev) => {
      ev.preventDefault();
      setZoom(zoom - clamp(ev.deltaY * (ev.deltaMode ? 30 : 1), -120, 120) * 0.003);
    }, { passive: false });
    cv.addEventListener('dblclick', () => setZoom(zoom < 0.5 ? 1 : 0));
    if (window.ResizeObserver) new ResizeObserver(() => request()).observe(node);
    // Start: von vorne und nah an der Figur (Wunsch des Nutzers)
    setZoom(1);
    setCam(0);

    return {
      node,
      // Ansicht ein- oder ausschalten (aus: es wird nichts gerechnet)
      on(v) { on = !!v; node.hidden = !on; if (on) request(); },
      // Takt der Ansage (Sekunden je Bewegung): Ablauf dafür rechnen bzw. aus dem Vorrat nehmen; f > 1 spielt ihn f-mal
      // langsamer ab (Zeitlupe). Alle Zeiten unten sind dann die gedehnten der Ansage.
      beat(b, f = 1) {
        if (!anims.has(b)) anims.set(b, build(k, { beat: b }));
        // (anderer Takt: anderer Ablauf, die Kamera gleitet hinüber)
        if (anim && anims.get(b) !== anim) camSprung = true;
        anim = anims.get(b);
        lupe = f;
        if (!area) area = areaOf(anim);
      },
      // Zeitpunkt, zu dem die Bewegung der Ansage i fertig ist
      end: (i) => anim.ends[i] * lupe,
      // Zeitpunkt, zu dem die Bewegung der Ansage i beginnt (Weiterschalten; mit vorlauf vor ihrer Zählzeit)
      start: (i) => anim.starts[i] * lupe,
      // … samt Zurückschnappen danach (Uraken in Heian Sandan) – Ende einer von Hand weitergeschalteten Bewegung
      fertig: (i) => anim.fertig[i] * lupe,
      // ab Zeitpunkt a in Echtzeit laufen, bis b (ohne b: bis zum Schluss); mit weiter = [a2, b2] danach ohne Halt von a2 bis b2
      // (die Wartezeit dazwischen fällt weg)
      run(a, b, weiter) { springe(a / lupe); t0 = t = a / lupe; tEnd = b == null ? anim.dur : b / lupe; dann = weiter || null; clock = performance.now(); moving = tEnd > t0 || !!dann; E.quality.begin(); request(); },
      // Standbild zum Zeitpunkt a
      show(a) { springe(a / lupe); t = a / lupe; moving = false; dann = null; request(); },
      freeze() { moving = false; dann = null; request(); },
      time: () => t * lupe,
      zoom: (z) => (z == null ? zoom : setZoom(z)),
      // gerechneter Ablauf des gewählten Takts (für den Bewegungs-Editor)
      anim: () => anim,
    };
  }

  SK.kataFigur = { build, check, SCALE, KATA, VORSCHAU, can, vorschau, stage, moment, nutzung, defOf };
})();
