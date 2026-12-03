# Buch-Register: „Karate-Do Kata Vol. 1“ (JKA) – und Hangetsu aus Vol. 2

Nachschlagewerk zum Buch, damit Fragen ohne das PDF beantwortet werden können. Es enthält **Fakten, Seitenangaben und
Zusammenfassungen in eigenen Worten**, keine Abschriften: Formulierungen, Fotos und Gestaltung des Buches sind
urheberrechtlich geschützt und gehören nicht ins Repo. Für den genauen Wortlaut einer Stelle oder Details auf Fotos
braucht es weiterhin das PDF.

- **Ablauf je Kata** (Stand, Technik, Fußarbeit, Richtung): Tabellen unten, erzeugt aus den App-Daten
  (`data/kata-*.js`, Felder `seq` und `ansage`) mit `node tools/register-tabellen.js`. Bei Änderungen an den Kata-Daten
  das Skript erneut laufen lassen.
- **Fußstellungen als Koordinaten** (Lage, Zehenrichtung, Gewicht jedes Fußes nach den Fußskizzen des Buches):
  `ansage` in `data/kata-*.js`. Die Zuordnung je Bild steht in `tools/kata-pdf/spec/*.py`.
- **Fußskizzen unter den einzelnen Bewegungen** (Zehenrichtungen, Lage der Füße zueinander, Fußarbeit laut Text) und
  der Abgleich mit der Kata-Ansage der App: `docs/fussskizzen.md`.
- **Begriffe** mit Buchseite: `data/glossary.js`.
- **Fragen** zum Buch: `data/kata-*.js` (Feld `questions`), jeweils mit gedruckter Buchseite (`SK.bookSrc`).

## Seitenzählung

Das PDF hat 176 Scan-Seiten. Ab Scan-Seite 6 zeigt jede eine gedruckte Doppelseite:
**Scan-Seite n = Buchseiten 2·(n−5) und 2·(n−5)+1** (z. B. Scan 39 = S. 68–69). In der App rechnet das
`SK.bookPages(n)` um. Scan 1–2: Titel, 3: Vorwort, 4: „Content and Guidance“ (S. ii–iii), 5: Inhaltsverzeichnis.

Technischer Hinweis: Im PDF liegt jedes Scan-Bild verschoben auf der Seite, beim normalen Anzeigen fehlt ein großer
Teil. Die Werkzeuge in `tools/kata-pdf/` lesen deshalb die eingebetteten Bilder direkt (`scans.py`).

| Kapitel | Buchseiten | Scan-Seiten | Fußskizze (Scan) |
|---|---|---|---|
| Vorwort (Foreword) | i | 3 | – |
| Content and Guidance | ii–iii | 4 | – |
| Heian Shodan | 2–23 | 6–16 | 16 |
| Heian Nidan | 24–49 | 17–29 | 29 |
| Heian Sandan | 50–69 | 30–39 | 39 |
| Heian Yondan | 70–97 | 40–53 | 53 |
| Heian Godan | 98–122 | 54–66 | 65–66 |
| Tekki Shodan | 123–147 | 66–78 | 77–78 |
| Bassai Dai | 148–191 | 79–100 | 99–100 |
| Kanku Dai | 192–254 | 101–132 | 130–132 |
| Jion | 255–301 | 132–155 | 154–155 |
| Enpi | 302–338 | 156–174 | 173–174 |
| Anhang (Trefferzonen) | 339 | 174 | – |
| Nachwort, Übersetzerhinweis | 340–341 | 175 | – |
| Impressum | – | 176 | – |

## Allgemeine Kapitel

### Vorwort (Scan 3)
- Vom JKA-Shihan-Kai (Vorsitz Motokuni Sugiura), datiert August 1994.
- Anlass: Nach „Karate-Do Kyohan“ und „Best Karate“ gab es viele unterschiedliche Auslegungen der 15 Shotokan-Kata; die
  Kata sollten einheitlich festgelegt werden. Die Arbeit begann im April 1993 bei den Instruktoren der JKA-Zentrale,
  der Shihan-Kai genehmigte das Ergebnis im September 1993.
- Die japanische Reihe umfasst fünf Bände mit allen JKA-Kata; sie ist offizielles Lehrbuch des Shihan-Kai und Grundlage
  für die Bewertung bei Kata-Wettkämpfen in Japan.
- Die englische Ausgabe „Volume 1“ fasst die japanischen Bände 1 und 2 zusammen: Heian Shodan bis Godan, Tekki Shodan,
  Bassai Dai, Kanku Dai, Jion, Enpi. Sie sollte ab dem Shoto Cup 2003 für Kata-Wettkämpfe gelten.
- Zielgruppe: Wettkämpfer, Kampfrichter, Trainer und Prüflinge bei Kyu- und Dan-Prüfungen.

### Content and Guidance (Scan 4, S. ii–iii)
1. **Verglichene Quellen:** Karate-Do Kyohan (Funakoshi, 1941, und die Übersetzung von Tsutomu Ohshima, 1973),
   „Karate Kata Heian 1–5, Tekki 1“ (Nakayama, 1968–70), Best Karate (Nakayama, 1977), Karate-Do Shusei
   (Karateklub der Keio-Universität, 1936), Rentan Goshin Karate-Jutsu (Funakoshi, 1925).
2. Ziel des Karate ist **Kime**; es entsteht nur durch intensives Üben.
3. Eine Kata besteht aus Techniken, Ständen, **Enbusen** (Ablauflinie), Bewegungszahl und drei Kernelementen:
   **Krafteinsatz, Zusammenziehen und Strecken des Körpers, Tempowechsel**. Eine Kata endet am Ausgangspunkt, und am
   Ende kommen alle Körperteile im selben Augenblick zur Ruhe.
4. Nach jeder Bewegung folgt eine Fußskizze, am Ende jeder Kata eine Übersicht aller Fußstellungen und des Enbusen.
5. **Begriffe:**
   - *Tsuki / Uchi:* bei Tsuki wirkt die Kraft in Richtung des gestreckten Unterarms, bei Uchi im rechten Winkel dazu.
   - *Enpi* = jede Ellbogentechnik. Zu Tsuki gehören Yoko-, Ushiro- und Otoshi-enpi, zu Uchi Tate-, Mae-, Mawashi- und
     Furi-enpi.
   - *Keage / Kekomi:* bei Kekomi wird der Unterschenkel gestreckt, bei Keage arbeitet er im rechten Winkel.
   - *Oi-zuki / Gyaku-zuki:* bei Oi-zuki sind Schlaghand und vorderer Fuß auf derselben Seite, bei Gyaku-zuki auf
     entgegengesetzten Seiten.
   - *Uchi-uke / Soto-uke:* Uchi-uke blockt mit der Außenseite des Unterarms von innen nach außen, Soto-uke mit der
     Innenseite von außen nach innen.
   - *Ashi-zenkutsu* ist kürzer und schmaler als Zenkutsu-dachi (Beispiel: Heian Nidan 16 und 19). Bei *Hizakutsu*
     geht die Technik in eine andere Richtung als beim Zenkutsu-dachi (Beispiel: Heian Yondan 11).
6. Am Ende des Buches steht ein Körperschema mit den Trefferzonen Jodan, Chudan, Gedan.
7. Oi-zuki heißt auch **Jun-zuki**.

### Anhang: Trefferzonen (Scan 174, S. 339)
Körperschema mit Zonen und Fachwörtern:
- **Jodan (Gesichtshöhe):** Schläfe (Kasumi, Komekami), Bereich zwischen Oberlippe und Nase (Jinchu, Bika), Kinn
  (Mikazuki, Shita-ago).
- **Chudan (Brusthöhe):** Solarplexus (Suigetsu, Mizo-ochi), freie Rippen (Denko), Bereich unter den freien Rippen
  (Inazuma), zusammen Hibara.
- **Gedan (Unterbauch):** Bereich direkt unter dem Nabel (Myojo, Heso-no-shita).
- **Arm und Hand:** Oberarm (Jowan), Ellbogen (Hiji), Unterarm (Zenwan), Handfläche (Tesho, Shusho), Handrücken
  (Shuhai, Teko).
- **Bein (Jyoshi, Kashi):** Oberschenkel (Daitai), Knie (Hiza), Wade (Katai), Fußrücken (Sokuhai, Sokko),
  Fußsohle (Sokutei).

### Nachwort, Übersetzerhinweis, Impressum (Scan 175–176)
- Nachwort: Kata lassen sich mit Worten allein schwer beschreiben; das Buch versteht sich als Leitfaden und Grundlage.
  Mitglieder des Komitees: Hiroshi Shoji, Masaaki Ueki, Masahiko Tanaka, Takeshi Oishi, Norihiko Ida,
  Yoshiharu Osaka.
- Übersetzer: Sotaro Tanaka und Kinta Saeki.
- Erschienen im Februar 2003, © Japan Karate Association, herausgegeben vom JKA-Shihan-Kai (Tokio), betreut von
  Motokuni Sugiura.

## Die Kata

Richtungen in den Tabellen: „vorne“ = Shomen (Blickrichtung bei Yoi), „Start“ = Ura-shomen (Rückseite), „links“ und
„rechts“ von Yoi aus gesehen. Die Richtung bezeichnet die Körper- bzw. Angriffsrichtung am Ende der Bewegung.
Die Spalte „Scan-S.“ nennt die Scan-Seite mit dem Buchtext zur Bewegung.

### Heian Shodan (S. 2–23, Scan 6–16)
- 21 Bewegungen, Kiai bei 9 und 17. Yoi: Hachiji-dachi. Enbusen-Skizze: I-Form (Grundlinie, Mittellinie, obere
  Querlinie), Scan 16.
<!-- buch:heian-shodan -->
- Hinweise im Buch (aus `buch` in den Kata-Daten, nur aus dem JKA-Buch):
  - 1 (Scan 6): Gedan-barai: die Faust endet etwa anderthalb Fäuste über dem Knie.
  - 4 (Scan 7): Den rechten Fuß einen halben Schritt zurückziehen und dabei das Handgelenk eindrehen – wie um sich aus
    dem Griff eines Gegners am Handgelenk zu befreien. Danach schlägt die Faust in großem Kreis an der Stirn vorbei
    bis auf Schulterhöhe.
  - 7 (Scan 8): Age-uke: das Handgelenk etwa eine Faust vor der Stirn, der Unterarm parallel zur Stirn und leicht
    schräg.
  - 7 (Scan 8): Sinn: Einen rechten Jodan-zuki mit dem linken Handgelenk abwehren, das Handgelenk des Gegners greifen
    und nach außen drehen und mit dem rechten Unterarm von unten gegen seinen rechten Ellbogen schlagen.
  - 17 (Scan 12): Bei drei gleichen Bewegungen braucht es einen Unterschied: die erste und die letzte stärker als die
    mittlere – die 17 also kräftiger und mit etwas breiterem Stand als 15 und 16 (nach Karate-Do Kyohan).
  - 18 (Scan 13): Shuto: vier gestreckte Finger und ein gebeugter Daumen, eng zusammen, Handfläche und Handgelenk
    gerade. Der Ellbogen bleibt in der Linie der Körperseite, die Armunterseite gespannt – Kraft aus der
    Gegenbewegung: Ellbogen nach innen, Fingerspitzen nach außen. Suigetsu (auch Mizo-ochi) ist der Solarplexus direkt
    unter dem Brustbein.
  - 18 (Scan 13): Der Körper zeigt nach vorne, nur das Gesicht dreht zur Seite. Das Gewicht liegt auf dem hinteren
    Bein, der vordere Fuß berührt den Boden nur leicht – mit dem Gefühl, seine Zehen zurückzuziehen (nach Karate-Do
    Kyohan).
<!-- /buch -->

<!-- ablauf:heian-shodan -->
| Nr | Stand | Technik | Fußarbeit | Richtung | Scan-S. |
|---|---|---|---|---|---|
| 1 | Hidari Zenkutsu-dachi | Hidari Sokumen Hidari Gedan-barai | Blick nach links, linker Fuß gleitet nach links | links, Wendung ¼ links herum | 6 |
| 2 | Migi Zenkutsu-dachi | Migi Chudan Oi-zuki | Rechter Fuß gleitet vor | links | 6 |
| 3 | Migi Zenkutsu-dachi | Migi Gedan-barai | Rechter Fuß gleitet zurück, Wendung rechts herum | rechts, Wendung ½ rechts herum | 7 |
| 4 | Migi Zenkutsu-dachi | Migi Kentsui Tate-mawashi-uchi | Rechter Fuß zieht einen halben Schritt heran und geht wieder vor | rechts | 7 |
| 5 | Hidari Zenkutsu-dachi | Hidari Chudan Oi-zuki | Linker Fuß gleitet vor | rechts | 7 |
| 6 | Hidari Zenkutsu-dachi | Hidari Gedan-barai | Linker Fuß gleitet nach links auf die Mittellinie, Blick nach vorne | vorne, Wendung ¼ links herum | 8 |
| 7 | Migi Zenkutsu-dachi | Migi Jodan Age-uke | Rechter Fuß gleitet vor | vorne | 8 |
| 8 | Hidari Zenkutsu-dachi | Hidari Jodan Age-uke | Linker Fuß gleitet vor | vorne | 9 |
| 9 | Migi Zenkutsu-dachi | Migi Jodan Age-uke – **Kiai** | Rechter Fuß gleitet vor – Kiai | vorne | 9 |
| 10 | Hidari Zenkutsu-dachi | Hidari Gedan-barai | Rechtes Bein trägt, linker Fuß schwingt nach rechts, ¾ Drehung links herum | rechts, Wendung ¾ links herum | 10 |
| 11 | Migi Zenkutsu-dachi | Migi Chudan Oi-zuki | Rechter Fuß gleitet vor | rechts | 10 |
| 12 | Migi Zenkutsu-dachi | Migi Gedan-barai | Rechter Fuß gleitet zurück, Wendung rechts herum | links, Wendung ½ rechts herum | 10 |
| 13 | Hidari Zenkutsu-dachi | Hidari Chudan Oi-zuki | Linker Fuß gleitet vor | links | 11 |
| 14 | Hidari Zenkutsu-dachi | Hidari Gedan-barai | Linker Fuß gleitet auf die Mittellinie, Blick zum Start | Start, Wendung ¼ links herum | 11 |
| 15 | Migi Zenkutsu-dachi | Migi Chudan Oi-zuki | Rechter Fuß gleitet vor | Start | 11 |
| 16 | Hidari Zenkutsu-dachi | Hidari Chudan Oi-zuki | Linker Fuß gleitet vor | Start | 12 |
| 17 | Migi Zenkutsu-dachi | Migi Chudan Oi-zuki – **Kiai** | Rechter Fuß gleitet vor – Kiai | Start | 12 |
| 18 | Migi Kokutsu-dachi | Hidari Shuto Chudan-uke | Rechtes Knie bleibt gebeugt, linker Fuß schwingt nach links, ¾ Drehung links herum | links, Wendung ¾ links herum | 13 |
| 19 | Hidari Kokutsu-dachi | Migi Shuto Chudan-uke | Rechter Fuß gleitet schräg nach vorne links | links vorne, Wendung ⅛ rechts herum | 14 |
| 20 | Hidari Kokutsu-dachi | Migi Shuto Chudan-uke | Linkes Knie bleibt gebeugt, rechter Fuß schwingt nach rechts, Drehung rechts herum | rechts, Wendung ⅜ rechts herum | 14 |
| 21 | Migi Kokutsu-dachi | Hidari Shuto Chudan-uke | Linker Fuß gleitet schräg nach vorne rechts | rechts vorne, Wendung ⅛ links herum | 15 |
<!-- /ablauf -->

### Heian Nidan (S. 24–49, Scan 17–29)
- 26 Bewegungen, Kiai bei 11 und 26. Yoi: Hachiji-dachi. Enbusen: I-Form, Scan 29.
<!-- buch:heian-nidan -->
- Hinweise im Buch (aus `buch` in den Kata-Daten, nur aus dem JKA-Buch):
  - 1, 4 (Scan 17, 18): Die Arme bilden ein Rechteck. Sinn: einen Jodan-zuki mit dem Unterarmrücken zur Seite
    abwehren.
  - 2, 5 (Scan 17, 18): Beide Unterarme drehen nach außen wie eine Schere. Sinn: einen Jodan-zuki mit dem Unterarm zur
    Seite ablenken und zugleich mit Kentsui im Kreis gegen den Ellbogen des Gegners schlagen.
  - 3, 6 (Scan 18, 19): Sinn: einen Chudan-zuki mit dem Unterarm abwehren und Chudan zurückstoßen.
  - 7 (Scan 19): Den hinteren Fuß zur Körpermitte ziehen und eine feste Achse aus Kopf, Hüfte und linkem Bein bilden,
    dann die Hüfte drehen und den Trittfuß an die Innenseite des Knies setzen (nach Best Karate). Uraken und Tritt
    gleichzeitig; die Faust bleibt stehen, der Fuß kehrt schnell ans Knie zurück.
  - 11 (Scan 21): Der linke Unterarm neigt sich bis waagerecht – mit dem Gefühl, mit der Handfläche das Handgelenk
    eines Chudan-zuki niederzudrücken. Shihon-nukite heißt hier auch Tate-nukite.
  - 16, 19 (Scan 24, 25): Ashi-zenkutsu in Gyaku-hanmi: der Abstand der Füße ist etwa halb so groß wie im
    Zenkutsu-dachi.
  - 17, 20 (Scan 24, 25): Das Knie zum Ellbogen heben und vor der Faust mit dem Fußballen (Koshi) treten, den Fuß
    schnell zurückziehen.
<!-- /buch -->

<!-- ablauf:heian-nidan -->
| Nr | Stand | Technik | Fußarbeit | Richtung | Scan-S. |
|---|---|---|---|---|---|
| 1 | Migi Kokutsu-dachi | Hidari Haiwan Hidari Sokumen Jodan Yoko-uke | Blick nach links, linker Fuß gleitet nach links | links, Wendung ¼ links herum | 17 |
| 2 | Migi Kokutsu-dachi | Hidari Jodan Soto-nagashi-uke + Migi Kentsui Soto-mawashi-uchi – fließend weiter | Stand bleibt, nur die Arme wechseln | links | 17 |
| 3 | Migi Kokutsu-dachi | Saken Hidari Sokumen Chudan-zuki | Stand bleibt | links | 18 |
| 4 | Hidari Kokutsu-dachi | Migi Haiwan Migi Sokumen Jodan Yoko-uke | Füße bleiben am Platz: Blick nach rechts, Gewicht aufs linke Bein, beide Füße drehen im Uhrzeigersinn | rechts, Wendung ½ rechts herum | 18 |
| 5 | Hidari Kokutsu-dachi | Migi Jodan Soto-nagashi-uke + Hidari Kentsui Soto-mawashi-uchi – fließend weiter | Stand bleibt, nur die Arme wechseln | rechts | 18 |
| 6 | Hidari Kokutsu-dachi | Uken Migi Sokumen Chudan-zuki | Stand bleibt | rechts | 19 |
| 7 | Hidari Ashi-dachi | Migi Uraken Jodan Yoko-mawashi-uchi + Migi Yoko-geri-keage | Linker Fuß rückt einen halben Schritt heran unter den Körper, beide Füße zeigen nach rechts, Blick zum Start; rechter Fuß tritt Yoko-geri-keage zur rechten Seite (Richtung Start) | rechts, Blick Start | 19 |
| 8 | Migi Kokutsu-dachi | Hidari Shuto Chudan-uke | Blick nach links zur Vorderseite, rechter Fuß setzt hinten ab, linker Fuß vorne auf der Mittellinie | vorne, Wendung ¼ links herum | 20 |
| 9 | Hidari Kokutsu-dachi | Migi Shuto Chudan-uke | Rechter Fuß gleitet vor | vorne | 20 |
| 10 | Migi Kokutsu-dachi | Hidari Shuto Chudan-uke | Linker Fuß gleitet vor | vorne | 21 |
| 11 | Migi Zenkutsu-dachi | Sasho Chudan Osae-uke + Migi Chudan Shihon-nukite – **Kiai** | Hüfte nach vorne, rechter Fuß gleitet vor – Kiai | vorne | 21 |
| 12 | Migi Kokutsu-dachi | Hidari Shuto Chudan-uke | Rechtes Knie bleibt gebeugt, linker Fuß schwingt nach rechts, ¾ Drehung links herum | rechts, Wendung ¾ links herum | 22 |
| 13 | Hidari Kokutsu-dachi | Migi Shuto Chudan-uke | Rechter Fuß gleitet schräg nach vorne rechts (Richtung Start) | rechts hinten, Wendung ⅛ rechts herum | 22 |
| 14 | Hidari Kokutsu-dachi | Migi Shuto Chudan-uke | Linkes Knie bleibt gebeugt, rechter Fuß schwingt nach links, Drehung rechts herum | links, Wendung ⅜ rechts herum | 23 |
| 15 | Migi Kokutsu-dachi | Hidari Shuto Chudan-uke | Linker Fuß gleitet schräg nach vorne links (Richtung Start) | links hinten, Wendung ⅛ links herum | 23 |
| 16 | Hidari Ashi-zenkutsu | Migi Chudan Uchi-uke (Gyaku-hanmi) | Rechtes Bein trägt, linker Fuß rückt nach links auf die Mittellinie – Gyaku-hanmi Richtung Start | Start, Wendung ⅛ links herum | 24 |
| 17 | Hidari Ashi-dachi | Migi Chudan Mae-geri-keage – fließend weiter | Gewicht aufs linke Bein, rechtes Knie hoch, Mae-geri-keage | Start | 24 |
| 18 | Migi Zenkutsu-dachi | Saken Chudan-zuki | Rechter Fuß setzt nach dem Tritt vorne ab | Start | 25 |
| 19 | Migi Ashi-zenkutsu | Hidari Chudan Uchi-uke (Gyaku-hanmi) | Rechter Fuß gleitet etwas zurück – kürzerer Migi-ashi-zenkutsu (Gyaku-hanmi), die Arme wechseln | Start | 25 |
| 20 | Migi Ashi-dachi | Hidari Chudan Mae-geri-keage – fließend weiter | Gewicht aufs rechte Bein, linkes Knie hoch, Mae-geri-keage | Start | 25 |
| 21 | Hidari Zenkutsu-dachi | Uken Chudan-zuki | Linker Fuß setzt nach dem Tritt vorne ab | Start | 26 |
| 22 | Migi Zenkutsu-dachi | Migi Chudan Morote-uke | Rechter Fuß gleitet vor | Start | 26 |
| 23 | Hidari Zenkutsu-dachi | Hidari Gedan-barai | Rechtes Knie bleibt gebeugt, linker Fuß schwingt nach links, ¾ Drehung links herum | links, Wendung ¾ links herum | 27 |
| 24 | Migi Zenkutsu-dachi | Migi Jodan Age-uke | Rechter Fuß gleitet schräg nach vorne links | links vorne, Wendung ⅛ rechts herum | 27 |
| 25 | Migi Zenkutsu-dachi | Migi Gedan-barai | Linkes Bein trägt, rechter Fuß gleitet nach rechts, Drehung rechts herum | rechts, Wendung ⅜ rechts herum | 27 |
| 26 | Hidari Zenkutsu-dachi | Hidari Jodan Age-uke – **Kiai** | Linker Fuß gleitet schräg nach vorne rechts – Kiai | rechts vorne, Wendung ⅛ links herum | 28 |
<!-- /ablauf -->

### Heian Sandan (S. 50–69, Scan 30–39)
- 20 Bewegungen, Kiai bei 10 und 20. Yoi: Hachiji-dachi. Enbusen: T-Form, Scan 39.
<!-- buch:heian-sandan -->
- Hinweise im Buch (aus `buch` in den Kata-Daten, nur aus dem JKA-Buch):
  - 8 (Scan 33): Der linke Unterarm neigt sich bis waagerecht – mit dem Gefühl, mit der Handfläche das Handgelenk
    eines Chudan-zuki niederzudrücken. Shihon-nukite heißt hier auch Tate-nukite.
  - 9 (Scan 33): Den rechten Arm eindrehen, als würde er vom Gegner gegriffen und verdreht.
  - 11 (Scan 34): Gesicht, Hände und Füße bewegen sich gemeinsam und langsam.
  - 12 (Scan 35): Das Stampfen soll den Oberschenkel des Gegners brechen, der Ellbogen trifft zugleich den Solarplexus
    (nach Karate-Do Kyohan); nach Best Karate eine Abwehr eines Fußangriffs mit dem Ellbogen (Taisoku-uke).
  - 13 (Scan 35): Mit leicht gebeugtem Ellbogen und der Faust auf Schulterhöhe trifft der Faustrücken Jinchu (nach
    Karate-Do Kyohan) – die Stelle direkt unter der Nase, wo Oberkiefer und Nasenknorpel zusammentreffen (nach Best
    Karate).
  - 18 (Scan 37): Die rechte Faust öffnen, als würde man den Gegner greifen und heranziehen.
  - 20 (Scan 38): Yori-ashi: der linke Fuß spannt und stößt ab, beide Füße gleiten nach rechts, der Stand bleibt
    unverändert; Migi-e heißt „nach rechts“ (nach Karate-Do Kyohan).
<!-- /buch -->

<!-- ablauf:heian-sandan -->
| Nr | Stand | Technik | Fußarbeit | Richtung | Scan-S. |
|---|---|---|---|---|---|
| 1 | Migi Kokutsu-dachi | Hidari Sokumen Hidari Chudan Uchi-uke | Blick nach links, linker Fuß tritt nach links | links, Wendung ¼ links herum | 30 |
| 2 | Heisoku-dachi | Migi Chudan Uchi-uke + Hidari Gedan-uke – fließend weiter | Rechter Fuß wird zum linken herangezogen | links | 30 |
| 3 | Heisoku-dachi | Hidari Chudan Uchi-uke + Migi Gedan-uke | Füße bleiben stehen, nur die Arme wechseln | links | 31 |
| 4 | Hidari Kokutsu-dachi | Migi Chudan Uchi-uke | Linkes Bein trägt, linker Fuß dreht auf der Stelle nach vorne, rechter Fuß tritt nach rechts | rechts, Wendung ½ rechts herum | 31 |
| 5 | Heisoku-dachi | Hidari Chudan Uchi-uke + Migi Gedan-uke – fließend weiter | Linker Fuß wird zum rechten herangezogen | rechts | 31 |
| 6 | Heisoku-dachi | Migi Chudan Uchi-uke + Hidari Gedan-uke | Füße bleiben stehen, nur die Arme wechseln | rechts | 32 |
| 7 | Migi Kokutsu-dachi | Hidari Chudan Morote-uke | Linker Fuß tritt nach vorne, rechter Fuß bleibt quer stehen | vorne, Wendung ¼ links herum | 32 |
| 8 | Migi Zenkutsu-dachi | Sasho Chudan Osae-uke + Migi Chudan Shihon-nukite | Rechter Fuß tritt vor | vorne | 33 |
| 9 | Kiba-dachi | Hidari Kentsui Chudan Uchi-mawashi-uchi – fließend weiter | Linker Fuß tritt vor, Drehung mit dem Rücken nach vorne in Kiba-dachi – Blick nach vorne | rechts, Blick vorne, Wendung ¾ links herum | 33 |
| 10 | Migi Zenkutsu-dachi | Migi Chudan Oi-zuki – **Kiai** | Rechter Fuß tritt vor, Körper wieder nach vorne | vorne, Wendung ¼ links herum | 34 |
| 11 | Heisoku-dachi | Ryoken Ryokoshi-kamae – langsam | Langsam: linker Fuß zum rechten, Blick zum Start | Start, Wendung ½ links herum | 34 |
| 12 | Kiba-dachi | Migi Furi-enpi (Migi Ashi Fumikomi) | Rechtes Knie hoch, Fumikomi Richtung Start | rechts, Blick Start, Wendung ¼ links herum | 35 |
| 13 | Kiba-dachi | Migi Uraken Migi Sokumen Tate-mawashi-uchi | Füße bleiben stehen | rechts, Blick Start | 35 |
| 14 | Kiba-dachi | Hidari Furi-enpi (Hidari Ashi Fumikomi) | Linkes Knie hoch, Fumikomi Richtung Start | links, Blick Start, Wendung ½ rechts herum | 36 |
| 15 | Kiba-dachi | Hidari Uraken Hidari Sokumen Tate-mawashi-uchi | Füße bleiben stehen | links, Blick Start | 36 |
| 16 | Kiba-dachi | Migi Furi-enpi (Migi Ashi Fumikomi) | Rechtes Knie hoch, Fumikomi Richtung Start | rechts, Blick Start, Wendung ½ links herum | 36 |
| 17 | Kiba-dachi | Migi Uraken Migi Sokumen Tate-mawashi-uchi | Füße bleiben stehen | rechts, Blick Start | 36 |
| 18 | Hidari Zenkutsu-dachi | Hidari Chudan Oi-zuki | Linker Fuß tritt Richtung Start vor – über die Grundlinie hinaus | Start, Wendung ¼ rechts herum | 37 |
| 19 | Kiba-dachi | Uken Hidari Kata-ue Koho-tsukiage + Hidari Ushiro-enpi | Rechter Fuß tritt neben den linken, linker Fuß gleitet nach links – Kiba-dachi zur Vorderseite | vorne, Wendung ½ links herum | 37 |
| 20 | Kiba-dachi | Saken Migi Kata-ue Koho-tsukiage + Migi Ushiro-enpi (Migi-e Yori-ashi) – **Kiai** | Yori-ashi nach rechts: beide Füße gleiten, der Stand bleibt | vorne | 38 |
<!-- /ablauf -->

### Heian Yondan (S. 70–97, Scan 40–53)
- 27 Bewegungen, Kiai bei 13 und 25. Yoi: Hachiji-dachi. Enbusen: I-Form, Scan 53.
<!-- buch:heian-yondan -->
- Hinweise im Buch (aus `buch` in den Kata-Daten, nur aus dem JKA-Buch):
  - 1, 2 (Scan 40, 41): Hände und Füße bewegen sich vom Anfang bis zum Ende gemeinsam und langsam.
  - 3 (Scan 41): Beide Fäuste kräftig nach unten vor den Unterbauch strecken, die rechte oben: das Schienbein des
    tretenden Beins nahe dem Knöchel stoppen, sobald der Tritt beginnt. Nach Best Karate heißt die Technik Ryoken
    Gedan Juji-uke.
  - 7, 10 (Scan 43, 44): Die Hand öffnen, als würde man den Gegner greifen und heranziehen. Sasho-ni bzw. Usho-ni: der
    Ellbogen schlägt in die linke bzw. rechte Handfläche.
  - 13 (Scan 45): Die linke Hand zur Faust machen und zur Hüfte zurückziehen, als würde man den Gegner greifen und
    heranziehen. Nach Best Karate anderthalb Sprungschritte nach vorne.
  - 14, 18 (Scan 46, 48): Langsam und kraftvoll, mit dynamischer Spannung. Sobald die Arme gekreuzt sind (rechte Faust
    oben, Handrücken außen), ziehen sie auseinander (nach Karate-Do Kyohan).
  - 17, 21 (Scan 47, 49): Ren-zuki: die beiden Fauststöße schnell hintereinander.
  - 25 (Scan 51): Aus dem Kokutsu-dachi von 24 direkt den Kopf des Gegners herunterziehen – keinen Zenkutsu-dachi
    bilden und nicht anhalten, wenn die Hände vor das Gesicht gehen. Die Fäuste greifen den Hinterkopf des Gegners.
<!-- /buch -->

<!-- ablauf:heian-yondan -->
| Nr | Stand | Technik | Fußarbeit | Richtung | Scan-S. |
|---|---|---|---|---|---|
| 1 | Migi Kokutsu-dachi | Hidari Haiwan Hidari Sokumen Jodan Yoko-uke (mit offenen Händen, langsam) – langsam | Langsam: linker Fuß gleitet nach links | links, Wendung ¼ links herum | 40 |
| 2 | Hidari Kokutsu-dachi | Migi Haiwan Migi Sokumen Jodan Yoko-uke (mit offenen Händen, langsam) – langsam | Langsam: Füße bleiben am Platz, Blick nach rechts, Gewicht aufs linke Bein, Füße drehen im Uhrzeigersinn | rechts, Wendung ½ rechts herum | 41 |
| 3 | Hidari Zenkutsu-dachi | Gedan Kosa-uke | Rechtes Bein trägt, linker Fuß gleitet nach vorne auf die Mittellinie | vorne, Wendung ¼ links herum | 41 |
| 4 | Hidari Kokutsu-dachi | Migi Chudan Morote-uke | Rechter Fuß gleitet vor | vorne | 42 |
| 5 | Migi Ashi-dachi | Ryoken Migi Koshi-kamae – fließend weiter | Blick nach links, Gewicht aufs rechte Bein, linke Fußsohle an das rechte Knie | vorne, Blick links | 42 |
| 6 | Migi Ashi-dachi | Hidari Uraken Jodan Yoko-mawashi-uchi + Hidari Yoko-geri-keage – fließend weiter | Stand bleibt: Yoko-geri-keage nach links | vorne, Blick links | 43 |
| 7 | Hidari Zenkutsu-dachi | Sasho-ni Migi Mae-enpi | Linker Fuß setzt nach links ab | links, Wendung ¼ links herum | 43 |
| 8 | Hidari Ashi-dachi | Ryoken Hidari Koshi-kamae – fließend weiter | Blick nach rechts, linker Fuß rückt einen halben Schritt heran, rechte Fußsohle an das linke Knie | vorne, Blick rechts, Wendung ¼ rechts herum | 43 |
| 9 | Hidari Ashi-dachi | Migi Uraken Jodan Yoko-mawashi-uchi + Migi Yoko-geri-keage – fließend weiter | Stand bleibt: Yoko-geri-keage nach rechts | vorne, Blick rechts | 44 |
| 10 | Migi Zenkutsu-dachi | Usho-ni Hidari Mae-enpi | Rechter Fuß setzt nach rechts ab | rechts, Wendung ¼ rechts herum | 44 |
| 11 | Hidari Hizakutsu | Sasho Jodan-uke + Migi Shuto Jodan Soto-mawashi-uchi (zuvor Hidari Shuto Gedan-barai) | Füße bleiben am Platz, Hüfte und Blick nach vorne | vorne, Wendung ¼ links herum | 44 |
| 12 | Hidari Ashi-dachi | Migi Jodan Mae-geri-keage | Hüfte über den linken Fuß, rechtes Knie hoch, Mae-geri-keage nach vorne | vorne | 45 |
| 13 | Migi Ashi-mae Kosa-dachi | Migi Uraken Tate-mawashi-uchi – **Kiai** | Sprungschritt nach vorne: rechter Fuß landet und trägt, linker Fuß steht gekreuzt dahinter auf dem Ballen – Kiai | vorne | 45 |
| 14 | Migi Kokutsu-dachi | Ryoken Chudan Kakiwake-uke – langsam | Rechtes Bein trägt, linker Fuß gleitet von hinten schräg nach rechts hinten, Drehung links herum | rechts hinten, Wendung ⅝ links herum | 46 |
| 15 | Hidari Ashi-dachi | Migi Jodan Mae-geri-keage | Hüfte über den linken Fuß, rechtes Knie hoch, Mae-geri-keage | rechts hinten | 46 |
| 16 | Migi Zenkutsu-dachi | Uken Chudan-zuki – fließend weiter | Rechter Fuß setzt nach dem Tritt vorne ab | rechts hinten | 47 |
| 17 | Migi Zenkutsu-dachi | Saken Chudan-zuki (Ren-zuki) | Stand bleibt | rechts hinten | 47 |
| 18 | Hidari Kokutsu-dachi | Ryoken Chudan Kakiwake-uke – langsam | Linkes Bein trägt, rechter Fuß gleitet schräg nach links hinten | links hinten, Wendung ¼ rechts herum | 48 |
| 19 | Migi Ashi-dachi | Hidari Jodan Mae-geri-keage | Hüfte über den rechten Fuß, linkes Knie hoch, Mae-geri-keage | links hinten | 48 |
| 20 | Hidari Zenkutsu-dachi | Saken Chudan-zuki – fließend weiter | Linker Fuß setzt nach dem Tritt vorne ab | links hinten | 49 |
| 21 | Hidari Zenkutsu-dachi | Uken Chudan-zuki (Ren-zuki) | Stand bleibt | links hinten | 49 |
| 22 | Migi Kokutsu-dachi | Hidari Chudan Morote-uke | Rechtes Bein trägt, linker Fuß rückt nach links auf die Mittellinie, Blick zum Start | Start, Wendung ⅛ links herum | 49 |
| 23 | Hidari Kokutsu-dachi | Migi Chudan Morote-uke | Rechter Fuß gleitet vor | Start | 50 |
| 24 | Migi Kokutsu-dachi | Hidari Chudan Morote-uke | Linker Fuß gleitet vor | Start | 50 |
| 25 | Hidari Ashi-dachi | Migi Hiza-tsuchi (Ryoken Migi Hiza-ryogawa) – **Kiai** | Linkes Bein trägt, rechtes Knie hoch, beide Fäuste kommen neben dem Knie herunter – Kiai | Start | 51 |
| 26 | Migi Kokutsu-dachi | Hidari Shuto Chudan-uke | Wendung links herum zur Vorderseite, rechter Fuß setzt hinten ab | vorne, Wendung ½ links herum | 51 |
| 27 | Hidari Kokutsu-dachi | Migi Shuto Chudan-uke | Rechter Fuß gleitet vor | vorne | 52 |
<!-- /ablauf -->

### Heian Godan (S. 98–122, Scan 54–66)
- 23 Bewegungen, Kiai bei 12 und 19. Yoi: Hachiji-dachi. Enbusen: T-Form, Scan 65–66.
<!-- buch:heian-godan -->
- Hinweise im Buch (aus `buch` in den Kata-Daten, nur aus dem JKA-Buch):
  - Ganze Kata: Heian hieß früher Pin An. Wer die fünf Heian beherrscht, gewinnt die Sicherheit, sich verteidigen zu
    können – darin liegt ihr Sinn („Frieden, Ruhe“) (nach Karate-Do Kyohan).
  - 3, 6 (Scan 55, 56): Gesicht, Hände und Füße gemeinsam und langsam. Der Unterarm liegt vor dem Solarplexus,
    parallel zur Brust und etwa zwei Fäuste entfernt; die Faust ist etwas tiefer als der Ellbogen.
  - 8 (Scan 57): Beide Fäuste kräftig nach unten vor den Unterbauch: das Schienbein des tretenden Beins nahe dem
    Knöchel stoppen, sobald der Tritt beginnt.
  - 9 (Scan 57): Abwehr eines rechten Jodan-zuki; nach Best Karate Ryosho Jodan Juji-uke. Der Stand bleibt ein linker
    Zenkutsu-dachi, der vordere Fuß darf aber etwas zurückgezogen werden.
  - 10 (Scan 58): Osae-uke gegen einen linken Chudan-zuki: die Hände gehen gekreuzt nach unten, mit dem Gefühl, den
    linken Handballen (Teisho) gegen den rechten zu drücken.
  - 11 (Scan 58): Der Saken Chudan-zuki geht auch als Abwehr und Stoß zugleich mit demselben Arm (Uke-zuki).
  - 12 (Scan 58): 11 und 12 schnell und fließend, wie eine einzige Ausführung.
  - 13 (Scan 59): Der Richtungswechsel schnell, Füße und Hände folgen natürlich, die Hüfte bleibt beim Drehen auf
    gleicher Höhe.
  - 14 (Scan 59): Die Hände langsam und kraftvoll zurückziehen wie beim Spannen eines Bogens. Mit dem Gefühl, einen
    Chudan-Angriff von links mit dem Handgelenk abzuhaken (nach Karate-Do Kyohan).
  - 14, 15, 16 (Scan 59, 60): Die linke Hand bewegt sich von 14 bis 16 nicht; in 15 tritt der Fuß in die Handfläche,
    ohne dass sie sich bewegt.
  - 18 (Scan 61): Das Gewicht auf dem leicht gebeugten rechten Bein, der Oberkörper leicht nach rechts geneigt, eine
    gerade Linie von der rechten Faust bis zu den linken Zehen. Der in 17 zusammengezogene Körper streckt sich
    plötzlich – Tai-no-shinshuku, Zusammenziehen und Strecken des Körpers (nach Karate-Do Kyohan).
  - 19 (Scan 62): Abstoß vom rechten Fuß, Drehung nach links; der Sprung soll Höhe und Weite haben (nach Karate-Do
    Kyohan).
  - 20 (Scan 62): Dieser Zenkutsu-dachi hat keine Breite.
  - 22 (Scan 63): Diese Bewegung langsam ausführen.
<!-- /buch -->

<!-- ablauf:heian-godan -->
| Nr | Stand | Technik | Fußarbeit | Richtung | Scan-S. |
|---|---|---|---|---|---|
| 1 | Migi Kokutsu-dachi | Hidari Sokumen Hidari Chudan Uchi-uke – fließend weiter | Blick nach links, linker Fuß gleitet nach links | links, Wendung ¼ links herum | 54 |
| 2 | Migi Kokutsu-dachi | Migi Chudan Gyaku-zuki | Stand bleibt | links | 54 |
| 3 | Heisoku-dachi | Hidari Zenwan Mizunagare-no-kamae – langsam | Langsam: linker Fuß bleibt, rechter Fuß schließt heran, Blick nach rechts | vorne, Blick rechts, Wendung ¼ rechts herum | 55 |
| 4 | Hidari Kokutsu-dachi | Migi Sokumen Migi Chudan Uchi-uke – fließend weiter | Linker Fuß bleibt, rechter Fuß gleitet nach rechts | rechts, Wendung ¼ rechts herum | 55 |
| 5 | Hidari Kokutsu-dachi | Hidari Chudan Gyaku-zuki | Stand bleibt | rechts | 55 |
| 6 | Heisoku-dachi | Migi Zenwan Mizunagare-no-kamae – langsam | Langsam: rechter Fuß bleibt, linker Fuß schließt heran, Blick nach vorne | vorne, Wendung ¼ links herum | 56 |
| 7 | Hidari Kokutsu-dachi | Migi Chudan Morote-uke | Rechter Fuß gleitet nach vorne | vorne | 56 |
| 8 | Hidari Zenkutsu-dachi | Gedan Kosa-uke – fließend weiter | Rechtes Bein trägt, linker Fuß gleitet vor | vorne | 57 |
| 9 | Hidari Zenkutsu-dachi | Kaisho Jodan Kosa-uke | Stand bleibt | vorne | 57 |
| 10 | Hidari Zenkutsu-dachi | Ryosho Juji Chudan Osae-uke | Stand bleibt | vorne | 58 |
| 11 | Hidari Zenkutsu-dachi | Saken Chudan-zuki – fließend weiter | Stand bleibt | vorne | 58 |
| 12 | Migi Zenkutsu-dachi | Migi Chudan Oi-zuki – **Kiai** | Hüfte nach vorne, rechter Fuß gleitet vor – Kiai | vorne | 58 |
| 13 | Kiba-dachi | Migi Sokumen Migi Gedan-barai | Linkes Bein trägt, rechter Fuß geht Richtung Start, Drehung links herum in Kiba-dachi – Blick zum Start | rechts, Blick Start, Wendung ¾ links herum | 59 |
| 14 | Kiba-dachi | Hidari Tekubi Hidari Sokumen Chudan Kake-uke – langsam | Langsam: Stand bleibt, Blick nach vorne, Hände wie beim Bogenspannen zurückziehen | rechts, Blick vorne | 59 |
| 15 | Hidari Ashi-dachi | Sasho-ni Migi Chudan Mikazuki-geri | Linkes Bein trägt, Hüfte dreht links herum, Mikazuki-geri in die linke Hand | vorne, Wendung ¼ links herum | 60 |
| 16 | Kiba-dachi | Sasho-ni Migi Mae-enpi | Rechter Fuß setzt nach dem Tritt vorne ab – Kiba-dachi | links, Wendung ¼ links herum | 60 |
| 17 | Migi Ashi-mae Kosa-dachi | Migi Sokumen Chudan Morote-uke | Rechtes Knie bleibt gebeugt, linker Fuß kreuzt hinter die rechte Ferse | links, Blick vorne | 61 |
| 18 | Hidari Ashi-mae Renoji-dachi | Uken Uho-tsukiage | Blick zum Start, linkes Bein streckt nach links Richtung Start aus (Renoji-dachi) | links, Blick Start | 61 |
| 19 | Migi Ashi-mae Kosa-dachi | Gedan Kosa-uke (Tobikomi (Sprung)) – **Kiai** | Sprung (Tobikomi) Richtung Start mit Kiai, halbe Drehung links herum, Landung im Kreuzstand | rechts, Wendung ½ links herum | 62 |
| 20 | Migi Zenkutsu-dachi | Migi Chudan Morote-uke (Zenkutsu-dachi ohne Breite) | Rechter Fuß gleitet nach rechts Richtung Start | Start, Wendung ¼ rechts herum | 62 |
| 21 | Migi Kokutsu-dachi | Migi Sokumen Jodan Uchi-uke + Hidari Sokumen Gedan-uke (Teil 1: Hidari Ashi-zenkutsu, Sasho Jodan Nagashi-uke + Migi Shuto Gedan-uchikomi) | Füße drehen auf der Stelle, Blick nach links zur Vorderseite, linker Fuß rückt etwas zurück, Gewicht nach hinten aufs rechte Bein | vorne, Wendung ½ links herum | 63 |
| 22 | Heisoku-dachi | Jotai sonomama (Oberkörper unverändert) – langsam | Langsam: Oberkörper bleibt, linker Fuß schließt an den rechten, Füße zeigen nach rechts | rechts, Blick vorne, Wendung ¼ rechts herum | 63 |
| 23 | Hidari Kokutsu-dachi | Hidari Sokumen Jodan Uchi-uke + Migi Sokumen Gedan-uke (Teil 1: Migi Ashi-zenkutsu, Usho Jodan Nagashi-uke + Hidari Shuto Gedan-uchikomi) | Gewicht bleibt links: linker Fuß rückt beim Querdrehen über die Ferse etwas nach links, rechter Fuß gleitet nach vorne | vorne, Wendung ¼ links herum | 64 |
<!-- /ablauf -->

### Tekki Shodan (S. 123–147, Scan 66–78)
- 29 Bewegungen, Kiai bei 15 und 29. Yoi: Heisoku-dachi, linke Hand auf dem rechten Handrücken. Enbusen: eine gerade
  Linie, Scan 77–78. Die Skizze zeigt die Namigaeshi-Bewegungen 11, 13, 25, 27 in zwei Bildern (Fuß angehoben, Fuß
  wieder unten).
<!-- buch:tekki-shodan -->
- Hinweise im Buch (aus `buch` in den Kata-Daten, nur aus dem JKA-Buch):
  - Ganze Kata: Tekki hieß früher Naihanchi. Die Kata ist durch ihren Stand geprägt: die Oberschenkelinnenseiten
    spannen wie beim Reiten, beide Füße drücken von der Außenkante der Sohle nach innen – daher der Name Tekki (nach
    Karate-Do Kyohan).
  - 1 (Scan 66): Der Oberkörper bleibt, der Blick geht nach rechts; die Hüfte absenken und den linken Fuß sanft über
    den rechten kreuzen, alle Zehen auf einer Linie.
  - 2 (Scan 67): Hände und Füße gemeinsam, groß und kräftig. Mit dem Gefühl, einen Angriff von rechts mit dem
    Handgelenk abzuhaken (nach Karate-Do Kyohan). Variante: mit dem Handrücken (Haishu – offene Hand, vier gestreckte
    Finger, gebeugter Daumen) auf den Solarplexus schlagen.
  - 3, 17 (Scan 67, 73): Mit großer Kraft schlagen: die Handfläche trifft den Ellbogen mit dem Gefühl, den Gegner zu
    greifen und heranzuziehen.
  - 4, 14, 18, 28 (Scan 67, 71, 73, 76): Fäuste und Blick scharf wechseln.
  - 5, 19 (Scan 68, 73): Der andere Ellbogen ist gespannt; mit dem Unterarm abwehren und zugleich schlagen. Die Faust
    beginnt die Gedan-Abwehr vor der Gegenschulter (nach Karate-Do Kyohan).
  - 6, 20 (Scan 68, 74): Kagi-zuki: die Faust mit einer Drehung scharf hochziehen; Armunterseite, Ellbogen und
    Handgelenke fest. Der Unterarm liegt vor dem Solarplexus, parallel zur Brust und etwa zwei Fäuste entfernt – wie
    im Mizunagare-no-kamae.
  - 7, 21 (Scan 68, 74): Langsam und verstohlen.
  - 8, 22 (Scan 69, 74): Blick, Abwehr und Stampfen gleichzeitig.
  - 9 (Scan 69): Mit dem Gefühl, die Faust des Gegners zu drücken, festzuhalten und heranzuziehen, während der linke
    Faustrücken Jinchu trifft (nach Karate-Do Kyohan).
  - 23 (Scan 75): Die rechte Faust, die Jinchu trifft, bleibt gerade (nach Karate-Do Kyohan).
  - 10, 12, 24, 26 (Scan 70, 75, 76): Den Kopf scharf drehen.
  - 11, 13, 25, 27 (Scan 70, 71, 75, 76): Namigaeshi: den Fuß federnd hoch zum Unterbauch ziehen, bis die Sohle nach
    oben zeigt – mit dem Gefühl, einen tretenden Fuß mit der Sohle wegzufegen.
  - 11 (Scan 70): Mit der Sohle den tretenden Fuß fegen, dann auf den Fuß des Gegners stampfen und zugleich die Faust
    mit dem linken Handgelenk abwehren (nach Karate-Do Kyohan).
  - 13 (Scan 71): Den Tritt von rechts wegfegen, dann auf den Fuß des Gegners stampfen und zugleich einen
    Chudan-Angriff mit der linken Hand abwehren (nach Karate-Do Kyohan).
  - 15 (Scan 72): Einer der Doppelfauststöße (Morote-zuki): die linke Faust drängt einen Angriff nach außen und trifft
    zugleich Chudan, die rechte schützt die Brust und ist schlagbereit. Tatsächlich kann der Oberkörper weiter nach
    links drehen, um mit der rechten Faust Chudan anzugreifen (nach Karate-Do Kyohan).
  - 16 (Scan 72): Mit dem Gefühl, einen Angriff von links mit dem Handgelenk abzuhaken (nach Karate-Do Kyohan). Nach
    Funakoshis Unterricht wurde früher so abgewehrt: die rechte Faust zur Hüfte, die linke Hand am gestreckten Arm
    öffnen und den Unterarm mit lockerem Ellbogen langsam nach außen drehen.
<!-- /buch -->

<!-- ablauf:tekki-shodan -->
| Nr | Stand | Technik | Fußarbeit | Richtung | Scan-S. |
|---|---|---|---|---|---|
| 1 | Hidari Ashi-mae Kosa | Kao Migi-muki (Blick nach rechts) (linker Fuß kreuzt vor dem rechten) | Blick nach rechts, linker Fuß kreuzt vor dem rechten nach rechts | vorne, Blick rechts | 66 |
| 2 | Kiba-dachi | Migi Tekubi Migi Sokumen Chudan Kake-uke (Migi Ashi Fumikomi) | Rechter Fuß stampft nach rechts (Fumikomi) – Kiba-dachi | vorne, Blick rechts | 67 |
| 3 | Kiba-dachi | Migi Sokumen Hidari Mae-enpi (Usho Hidari Hiji-ate) | Stand bleibt | vorne, Blick rechts | 67 |
| 4 | Kiba-dachi | Kao Hidari-muki Ryoken Migi Koshi-kamae | Stand bleibt, Blick nach links | vorne, Blick links | 67 |
| 5 | Kiba-dachi | Hidari Sokumen Hidari Gedan-barai | Stand bleibt | vorne, Blick links | 68 |
| 6 | Kiba-dachi | Uken Kagi-zuki | Stand bleibt | vorne, Blick links | 68 |
| 7 | Migi Ashi-mae Kosa | Rechter Fuß kreuzt langsam vor dem linken – langsam | Langsam: rechter Fuß kreuzt vor dem linken nach links | vorne, Blick links | 68 |
| 8 | Kiba-dachi | Migi Chudan Uchi-uke (Hidari Ashi Fumikomi, Kao Shomen-muki) | Linker Fuß stampft nach links (Fumikomi) – Kiba-dachi, Blick nach vorne | vorne | 69 |
| 9 | Kiba-dachi | Hidari Uraken Jodan-uchi + Migi Zenwan Mune-mae Suihei-kamae (Teil 1: Hidari Haiwan Jodan Uchi-nagashi-uke + Migi Gedan-uke) | Stand bleibt | vorne | 69 |
| 10 | Kiba-dachi | Kao Hidari-muki (Blick nach links) | Stand bleibt, Blick nach links | vorne, Blick links | 70 |
| 11 | Kiba-dachi | Hidari Zenwan Hidari Sokumen Chudan-uke (Hidari Ashi Namigaeshi) | Linker Fuß hebt nach innen hoch (Namigaeshi) und setzt wieder ab | vorne, Blick links | 70 |
| 12 | Kiba-dachi | Kao Migi-muki (Blick nach rechts) | Stand bleibt, Blick nach rechts | vorne, Blick rechts | 70 |
| 13 | Kiba-dachi | Hidari Zenwan Migi Sokumen Chudan-uke (Migi Ashi Namigaeshi) | Rechter Fuß hebt nach innen hoch (Namigaeshi) und setzt wieder ab | vorne, Blick rechts | 71 |
| 14 | Kiba-dachi | Kao Hidari-muki Ryoken Migi Koshi-kamae | Stand bleibt, Blick nach links | vorne, Blick links | 71 |
| 15 | Kiba-dachi | Saken Hidari Sokumen Chudan-zuki + Uken Kagi-zuki – **Kiai** | Stand bleibt – Kiai | vorne, Blick links | 72 |
| 16 | Kiba-dachi | Hidari Tekubi Hidari Sokumen Chudan Kake-uke – langsam | Langsam: Stand bleibt | vorne, Blick links | 72 |
| 17 | Kiba-dachi | Hidari Sokumen Migi Mae-enpi (Sasho Migi Hiji-ate) | Stand bleibt | vorne, Blick links | 73 |
| 18 | Kiba-dachi | Kao Migi-muki Ryoken Hidari Koshi-kamae | Stand bleibt, Blick nach rechts | vorne, Blick rechts | 73 |
| 19 | Kiba-dachi | Migi Sokumen Migi Gedan-barai | Stand bleibt | vorne, Blick rechts | 73 |
| 20 | Kiba-dachi | Saken Kagi-zuki | Stand bleibt | vorne, Blick rechts | 74 |
| 21 | Hidari Ashi-mae Kosa | Linker Fuß kreuzt langsam vor dem rechten – langsam | Langsam: linker Fuß kreuzt vor dem rechten nach rechts | vorne, Blick rechts | 74 |
| 22 | Kiba-dachi | Hidari Chudan Uchi-uke (Migi Ashi Fumikomi, Kao Shomen-muki) | Rechter Fuß stampft nach rechts (Fumikomi) – Kiba-dachi, Blick nach vorne | vorne | 74 |
| 23 | Kiba-dachi | Migi Uraken Jodan-uchi + Hidari Zenwan Mune-mae Suihei-kamae (Teil 1: Migi Haiwan Jodan Uchi-nagashi-uke + Hidari Gedan-uke) | Stand bleibt | vorne | 75 |
| 24 | Kiba-dachi | Kao Migi-muki (Blick nach rechts) | Stand bleibt, Blick nach rechts | vorne, Blick rechts | 75 |
| 25 | Kiba-dachi | Migi Zenwan Migi Sokumen Chudan-uke (Migi Ashi Namigaeshi) | Rechter Fuß hebt nach innen hoch (Namigaeshi) und setzt wieder ab | vorne, Blick rechts | 75 |
| 26 | Kiba-dachi | Kao Hidari-muki (Blick nach links) | Stand bleibt, Blick nach links | vorne, Blick links | 76 |
| 27 | Kiba-dachi | Migi Zenwan Hidari Sokumen Chudan-uke (Hidari Ashi Namigaeshi) | Linker Fuß hebt nach innen hoch (Namigaeshi) und setzt wieder ab | vorne, Blick links | 76 |
| 28 | Kiba-dachi | Kao Migi-muki Ryoken Hidari Koshi-kamae | Stand bleibt, Blick nach rechts | vorne, Blick rechts | 76 |
| 29 | Kiba-dachi | Uken Migi Sokumen Chudan-zuki + Saken Kagi-zuki – **Kiai** | Stand bleibt – Kiai | vorne, Blick rechts | 76 |
<!-- /ablauf -->

### Bassai Dai (S. 148–191, Scan 79–100)
- 42 Bewegungen, Kiai bei 19 und 42. Yoi: Heisoku-dachi, rechte Faust in der leicht gebeugten linken Hand (nicht
  umgreifen). Enbusen: T-Form, Scan 99–100. Die Skizze zeigt 25 und 28 in zwei Bildern.
<!-- buch:bassai-dai -->
- Hinweise im Buch (aus `buch` in den Kata-Daten, nur aus dem JKA-Buch):
  - Ganze Kata: Yoi: die linke Hand ist leicht gebeugt und umgreift die rechte Faust nicht (nach Karate-Do Kyohan).
  - 1 (Scan 79): Sprungschritt nach vorne in den Kosa-dachi; die Mittelfingerspitze der linken Hand liegt an der
    Innenseite des rechten Handgelenks. Der Oberkörper halb seitlich (Hanmi). Sinn: der Gegner wird schon beim Ansatz
    seines Angriffs gestoppt – darum keine ausholende Abwehr.
  - 3 (Scan 80): Die rechte Faust des Gegners wird zuerst mit der linken Hand abgewehrt – ungünstig, weil er linke
    Faust und linken Fuß frei hat –, dann wechselt die Abwehr zur rechten Hand, der günstigen Seite. Dieser Wechsel
    kehrt in der Kata oft wieder und gibt das Gefühl, eine Festung zu durchbrechen („Bassai“). Die Faust geht unter
    dem anderen Arm außen am Ellbogen vorbei, die Handgelenke zeichnen ein Kreuz (nach Karate-Do Kyohan).
  - 4 (Scan 81): Aus der Abwehrstellung zieht die rechte Faust direkt zur rechten Hüfte.
  - 6 (Scan 82): Den rechten Fuß zum linken und dann im Halbkreis nach rechts führen, Fuß und Faust zusammen, ohne die
    Hüfthöhe zu ändern; den Fuß hinter die Ferse des Standbeins des Gegners setzen. Sinn: einen Tritt von rechts
    schöpfend abwehren (Sukui-uke), den Arm bis waagerecht heben, als höbe man das Bein des Gegners, und nach innen
    drehen, um ihn aus dem Gleichgewicht zu bringen.
  - 8, 9, 10, 12 (Scan 83, 84): Der Hachiji-dachi ist etwas breiter als üblich.
  - 8 (Scan 83): Schnell und doch geschmeidig.
  - 9 (Scan 83): Langsam und kraftvoll. Sinn: einen rechten Chudan-zuki mit der linken Hand in der Schulterbeuge des
    Gegners abwehren – eigentlich mit dem linken Fuß zwischen seine Beine tretend.
  - 10, 12 (Scan 83, 84): Die Faust zurückziehen mit dem Gefühl, den Gegner zu greifen und heranzuziehen.
  - 18 (Scan 87): Langsam und kraftvoll. Einen Chudan-zuki mit der linken Schwerthand abwehren und sofort mit der
    rechten Hand von unten den Arm greifen. In der Kata bleibt die linke Hand stehen; tatsächlich kann auch sie vor
    der rechten greifen, sodass die Abwehr zur rechten Hand wechselt (nach Funakoshis Unterricht). Beide Füße flach am
    Boden, die Fersen nach außen drücken (nach Best Karate).
  - 19 (Scan 88): Arme und Bein enden gleichzeitig und mit großer Kraft. Die Fäuste nebeneinander hochziehen, als
    griffe man eine stoßende Faust und zöge sie heran. Das rechte Knie möglichst bis vor das Gesicht, den Fuß auf Höhe
    der Hände, und schräg nach unten treten (nach Best Karate).
  - 22 (Scan 89): Nicht langsam, sondern in normalem Tempo; Arme und Füße gleichzeitig, der Oberkörper frontal, nicht
    im Hanmi. Mit dem Gefühl, einen doppelten Jodan-Stoß mit beiden Handgelenken abzuwehren (nach Karate-Do Kyohan).
  - 23 (Scan 90): Der rechte Fuß stampft nicht, er gleitet. 22 und 23 ohne Pause, Hände und Füße enden zusammen. Die
    Fäuste auseinanderreißen, aber nicht zu weit – sonst kann der Gegner mit derselben Technik kontern. Hasami-uchi:
    beide Seiten des Bauches wie mit einer Zange treffen.
  - 25 (Scan 91): Teil 1 schnell, Teil 2 langsam und kraftvoll, Hände und Füße enden zusammen.
  - 26 (Scan 91): Schnell und fließend, Beine und Arme enden zusammen.
  - 27 (Scan 92): Die Hände langsam und kraftvoll zurückziehen wie beim Spannen eines Bogens.
  - 28 (Scan 92): In die linke Handfläche treten, ohne dass sie sich bewegt; den Fuß vorne in den Kiba-dachi absetzen
    und mit dem rechten Ellbogen in die linke Hand schlagen. Sasho-ni: das Ziel ist die linke Handfläche.
  - 29 (Scan 93): Diese Haltung schützt den Solarplexus.
  - 32 (Scan 93): Schnell, der Oberkörper halb seitlich (Hanmi).
  - 33 (Scan 94): Yama-zuki („Bergfauststoß“) – nach der Form des Schriftzeichens für Berg (山). Variante: einen
    rechten Jodan-zuki mit dem linken Unterarm von innen ablenken, zugleich mit der linken Faust Jinchu und mit der
    rechten Faust (Ura-zuki) den Unterbauch unter dem Nabel (Myojo) treffen, die rechte Schulter nach innen (Irimi).
    Nach Karate-Do Kyohan gegen einen Gegner, der einen an den Haaren packt.
  - 34, 36 (Scan 94, 95): Der Oberkörper nicht im Hanmi, sondern frontal zur Rückseite (Ura-shomen); Hände und Füße
    langsam und gleichzeitig.
  - 35, 37 (Scan 95, 96): Den Fuß fest aufsetzen, als träte man auf den vorderen Fuß des Gegners.
  - 38, 39 (Scan 96, 97): Mit der Hüftdrehung das tretende Bein mit der Innenseite des Handgelenks am Knöchel
    abwehren.
  - 38 (Scan 96): Den Ellbogen als Drehpunkt nehmen und den Unterarm schnell nach außen drehen; die Faust bleibt dabei
    tiefer als der Ellbogen – sonst gerät der Arm in den Weg des Tritts, so aber wird das Bein nach außen gelenkt.
  - 41 (Scan 98): Langsam und kraftvoll. Sinn: das in 40 abgewehrte rechte Handgelenk greifen und den Gegner aus dem
    Gleichgewicht ziehen. Nach Karate-Do Kyohan: in 40 den linken Fuß zur Körpermitte, den rechten nach vorn gleiten
    (linker Kokutsu-dachi, rechter Shuto-uke); in 41 auf dem linken Bein schräg nach links blicken und um 90° drehen,
    linke Hand und linker Fuß bleiben an ihrem Platz.
<!-- /buch -->

<!-- ablauf:bassai-dai -->
| Nr | Stand | Technik | Fußarbeit | Richtung | Scan-S. |
|---|---|---|---|---|---|
| 1 | Migi Ashi-mae Kosa-dachi | Sasho Soede Migi Chudan Uchi-uke | Sprungschritt nach vorne: rechtes Knie hoch, dann weiter, kraftvoller Stampfschritt – rechtes Bein trägt, linker Fuß kreuzt hinter die rechte Ferse | vorne | 79 |
| 2 | Hidari Zenkutsu-dachi | Hidari Chudan Uchi-uke – fließend weiter | Rechtes Bein trägt, linker Fuß gleitet nach hinten – Wendung links herum Richtung Start | Start, Wendung ½ links herum | 80 |
| 3 | Hidari Zenkutsu-dachi | Migi Chudan Uchi-uke | Stand bleibt | Start | 80 |
| 4 | Migi Zenkutsu-dachi | Hidari Chudan Soto-uke – fließend weiter | Linkes Bein trägt, Oberkörper dreht rechts herum zur Vorderseite – rechter Fuß vorne | vorne, Wendung ½ rechts herum | 81 |
| 5 | Migi Zenkutsu-dachi | Migi Chudan Uchi-uke | Stand bleibt | vorne | 81 |
| 6 | Migi Zenkutsu-dachi | Migi Chudan Soto-uke (zuvor Migi Gedan Sukui-uke) – fließend weiter | Linkes Bein trägt, rechter Fuß gleitet nach rechts | rechts, Wendung ¼ rechts herum | 82 |
| 7 | Migi Zenkutsu-dachi | Hidari Chudan Uchi-uke | Stand bleibt | rechts | 82 |
| 8 | Hachiji-dachi | Ryoken Migi Koshi-kamae | Rechtes Bein trägt, Blick nach vorne, linker Fuß zieht heran – Hachiji-dachi | vorne, Wendung ¼ links herum | 83 |
| 9 | Hachiji-dachi | Hidari Tate-shuto Chudan-uke – langsam | Langsam: Stand bleibt | vorne | 83 |
| 10 | Hachiji-dachi | Uken Chudan-zuki – fließend weiter | Stand bleibt | vorne | 83 |
| 11 | Hidari Hizakutsu | Migi Chudan Uchi-uke | Füße bleiben, Hüfte dreht nach links (Hizakutsu) | vorne | 84 |
| 12 | Hachiji-dachi | Saken Chudan-zuki – fließend weiter | Füße bleiben, linkes Bein streckt sich wieder | vorne | 84 |
| 13 | Migi Hizakutsu | Hidari Chudan Uchi-uke | Füße bleiben, Hüfte dreht nach rechts (Hizakutsu) | vorne | 85 |
| 14 | Hidari Kokutsu-dachi | Migi Shuto Chudan-uke | Linker Fuß bleibt, rechter Fuß gleitet nach links vorne auf die Mittellinie | vorne | 85 |
| 15 | Migi Kokutsu-dachi | Hidari Shuto Chudan-uke | Linker Fuß gleitet vor | vorne | 86 |
| 16 | Hidari Kokutsu-dachi | Migi Shuto Chudan-uke | Rechter Fuß gleitet vor | vorne | 86 |
| 17 | Migi Kokutsu-dachi | Hidari Shuto Chudan-uke | Rechter Fuß gleitet einen Schritt zurück | vorne | 87 |
| 18 | Hidari Ashi-zenkutsu | Ryosho Chudan Tsukami-uke – langsam | Langsam: Füße bleiben, Gewicht nach vorne (Ashi-zenkutsu) | vorne | 87 |
| 19 | Hidari Ashi-dachi | Ryosho Tsukamiyose + Migi Sokuto Gedan-kekomi – **Kiai** | Linkes Bein trägt, Hüfte dreht links herum, rechter Fuß tritt Gedan-kekomi – Kiai | links, Blick vorne, Wendung ¼ links herum | 88 |
| 20 | Migi Kokutsu-dachi | Hidari Shuto Chudan-uke | Tretfuß zurückziehen, Blick nach links zum Start, rechter Fuß setzt hinten ab | Start, Wendung ¼ links herum | 88 |
| 21 | Hidari Kokutsu-dachi | Migi Shuto Chudan-uke | Rechter Fuß gleitet vor Richtung Start | Start | 89 |
| 22 | Heisoku-dachi | Morote Jodan Age-uke – fließend weiter | Linker Fuß bleibt, rechter Fuß schließt heran | Start | 89 |
| 23 | Migi Zenkutsu-dachi | Ryo-kentsui Chudan Hasami-uchi | Linker Fuß bleibt, rechter Fuß gleitet vor | Start | 90 |
| 24 | Migi Zenkutsu-dachi | Uken Chudan-zuki (Yori-ashi) | Yori-ashi: beide Füße gleiten vor, Stand bleibt | Start | 90 |
| 25 | Heisoku-dachi | Migi Sokumen Jodan Uchi-uke + Hidari Sokumen Gedan-uke (Teil 1: Hidari Ashi-zenkutsu, Sasho Jodan Nagashi-uke + Migi Shuto Gedan-uchikomi) – langsam | Rechtes Bein trägt, Drehung links herum zur Vorderseite (Teil 1: tiefer Zenkutsu-dachi), dann linker Fuß zieht heran zum rechten (Heisoku-dachi) | rechts, Blick vorne, Wendung ¼ links herum | 91 |
| 26 | Kiba-dachi | Migi Sokumen Migi Gedan-barai – fließend weiter | Rechter Fuß stampft zur Vorderseite – Kiba-dachi | links, Blick vorne, Wendung ½ links herum | 91 |
| 27 | Kiba-dachi | Hidari Tekubi Hidari Sokumen Chudan Kake-uke – langsam | Langsam: Stand bleibt, Blick nach links | links, Blick Start | 92 |
| 28 | Kiba-dachi | Sasho-ni Migi Mae-enpi (Teil 1: Hidari Ashi-dachi, Sasho-ni Migi Chudan Mikazuki-geri) | Mikazuki-geri mit rechts in die linke Hand, rechter Fuß setzt ab – Kiba-dachi | rechts, Wendung ½ links herum | 92 |
| 29 | Kiba-dachi | Migi Gedan-uke + Hidari Zenwan Mune-mae-kamae | Stand bleibt | rechts | 93 |
| 30 | Kiba-dachi | Hidari Gedan-uke + Migi Zenwan Mune-mae-kamae | Stand bleibt | rechts | 93 |
| 31 | Kiba-dachi | Migi Gedan-uke + Hidari Zenwan Mune-mae-kamae | Stand bleibt | rechts | 93 |
| 32 | Migi Ashi-zenkutsu | Ryoken Hidari Koshi-kamae | Füße drehen im Uhrzeigersinn: rechtes Knie gebeugt, linkes Bein gestreckt (Ashi-zenkutsu) | Start, Wendung ¼ rechts herum | 93 |
| 33 | Migi Ashi-zenkutsu | Saken Jodan Uken Gedan Yama-zuki | Stand bleibt | Start | 94 |
| 34 | Heisoku-dachi | Ryoken Migi Koshi-kamae – langsam | Langsam: rechter Fuß schließt neben den linken | Start | 94 |
| 35 | Hidari Ashi-zenkutsu | Uken Jodan Saken Gedan Yama-zuki | Linkes Knie hoch, linker Fuß stampft auf – Ashi-zenkutsu | Start | 95 |
| 36 | Heisoku-dachi | Ryoken Hidari Koshi-kamae – langsam | Langsam: linker Fuß schließt neben den rechten | Start | 95 |
| 37 | Migi Ashi-zenkutsu | Saken Jodan Uken Gedan Yama-zuki | Rechtes Knie hoch, rechter Fuß stampft auf – Ashi-zenkutsu | Start | 96 |
| 38 | Hidari Hizakutsu | Migi Gedan Sukui-uke | Rechtes Bein trägt, Blick zur Vorderseite, Drehung links herum, linker Fuß gleitet nach links (Hizakutsu) | links, Blick vorne, Wendung ¾ links herum | 96 |
| 39 | Migi Hizakutsu | Hidari Gedan Sukui-uke | Füße bleiben, Hüfte dreht nach rechts (Hizakutsu) | rechts, Blick vorne, Wendung ½ rechts herum | 97 |
| 40 | Hidari Kokutsu-dachi | Migi Shuto Chudan-uke | Linker Fuß zieht unter den Körper, rechter Fuß gleitet schräg nach rechts vorne | rechts vorne, Wendung ⅛ links herum | 97 |
| 41 | Migi-te Migi-ashi Uho-e | Rechte Hand und rechter Fuß nach rechts (90°-Drehung) – langsam | Langsam: linkes Bein trägt, Blick schräg nach links vorne, Drehung um 90° im Uhrzeigersinn, rechter Fuß und rechte Hand nach rechts | rechts hinten, Blick links vorne, Wendung ¼ rechts herum | 98 |
| 42 | Migi Kokutsu-dachi | Hidari Shuto Chudan-uke – **Kiai** | Blick schräg nach links vorne, Drehung links herum: rechter Fuß zieht zur Mitte zurück, linker Fuß gleitet schräg nach links vorne | links vorne, Wendung ½ links herum | 98 |
<!-- /ablauf -->

### Kanku Dai (S. 192–254, Scan 101–132)
- 65 Bewegungen, Kiai bei 15 und 65. Yoi: Hachiji-dachi, offene Hände vor dem Unterbauch, rechte Fingerspitzen auf den
  linken. Enbusen: I-Form, Scan 130–132.
<!-- buch:kanku-dai -->
- Hinweise im Buch (aus `buch` in den Kata-Daten, nur aus dem JKA-Buch):
  - Ganze Kata: Yoi: Finger und Daumen beider Hände gestreckt und geschlossen, die Daumen leicht gespreizt;
    Fingerspitzen und Daumen der rechten Hand liegen auf denen der linken (nach Karate-Do Kyohan).
  - Ganze Kata: Naore: Hände und Füße langsam und gleichzeitig, ohne die Hüfthöhe zu ändern. Die Arme schließen sich
    in einem langsamen großen Kreis – umgekehrt zum Öffnen am Anfang (nach Best Karate).
  - 1 (Scan 101): Die Hände langsam vor und über die Stirn heben – mit dem Gefühl, durch die Öffnung zwischen den
    Händen in den Himmel zu schauen. Früher hieß die Kata Kushanku; den Namen Kanku („in den Himmel schauen“) bekam
    sie wegen dieser Bewegung (nach Erinnerungen an Funakoshis Unterricht).
  - 2 (Scan 101): Die Hände reißen auseinander und ziehen einen großen Kreis. Die Folge steht dafür, keine Waffen zu
    tragen; wie Sonne und Schatten, Yin und Yang gehören beide Teile zusammen (nach Karate-Do Kyohan).
  - 3 (Scan 102): Die linke Hand bleibt offen und wehrt einen Jodan-Angriff mit dem Handgelenkrücken ab; die rechte
    Speerhand liegt vor der Brust, etwas höher als sonst die Schwerthand (nach Karate-Do Kyohan).
  - 5 (Scan 103): Langsam und kraftvoll. Die linke Hand fährt unter den rechten Arm, als stütze sie den Ärmel eines
    Kimonos, und streckt sich auf gleicher Höhe mit dem Gefühl eines Schlages nach vorn; die rechte Faust kommt
    kreisend zur Hüfte, als trüge sie etwas unter dem Arm. Die rechte Hand hält den Arm des Gegners am Körper, der
    linke Arm wehrt einen Angriff von vorne ab (nach Karate-Do Kyohan).
  - 6, 8 (Scan 103, 104): Der Hachiji-dachi ist etwas breiter als üblich. Die Faust zurückziehen mit dem Gefühl, den
    Gegner zu greifen und heranzuziehen.
  - 15 (Scan 107): Der linke Unterarm neigt sich bis waagerecht – mit dem Gefühl, mit der Handfläche das Handgelenk
    eines Chudan-zuki niederzudrücken. Shihon-nukite heißt hier auch Tate-nukite.
  - 16 (Scan 108): Geht die linke Hand zur Stirn, startet die rechte Schwerthand vor der Stirn; zieht die linke zur
    Hüfte zurück (Hikite), kommt die rechte vom Ohr im Kreis nach vorn.
  - 16, 17, 21, 22, 36, 37 (Scan 108, 110, 111, 117): Sinn: einen Jodan-Angriff auf die rechte Gesichtsseite mit der
    linken Hand am Handgelenk und zugleich mit der rechten am Unterarm abwehren, dann den Arm des Gegners festhalten,
    verdrehen und gegen das Ellbogengelenk treten. Dieselbe Verbindung steht in 16–17, 21–22, 36–37 und in Heian
    Yondan 11–12.
  - 18, 23 (Scan 109, 111): Hände und Füße enden gleichzeitig. Früher landete der Tretfuß mit Richtungswechsel im
    Kokutsu-dachi, die linke Schwerthand vor der rechten Schulter, die rechte schlug Gedan (nach Karate-Do Kyohan).
  - 19, 24 (Scan 109, 112): Auch im Kokutsu-dachi möglich (nach Karate-Do Kyohan).
  - 20, 25 (Scan 110, 112): Langsam und kraftvoll. Früher mit der linken Faust Chudan, der Arm waagerecht (nach
    Karate-Do Kyohan).
  - 28, 31 (Scan 113, 114): Die Hand öffnen, als würde man den Gegner greifen und heranziehen. Sasho-ni bzw. Usho-ni:
    der Ellbogen schlägt in die linke bzw. rechte Handfläche.
  - 38 (Scan 118): Die linke Hand zur Faust machen und zur Hüfte zurückziehen, als würde man den Gegner greifen und
    heranziehen. Nach Best Karate anderthalb Sprungschritte nach vorne.
  - 39 (Scan 118): Der Ellbogen bleibt, die rechte Faust geht unter dem linken Ellbogen hindurch und steigt im Bogen
    zum Uchi-uke (nach Best Karate).
  - 41, 50 (Scan 119, 122): Ren-zuki: die beiden Fauststöße schnell hintereinander.
  - 42 (Scan 119): Rechter Ellbogen und rechtes Knie möglichst nah beieinander. Variante: einen rechten Chudan-zuki
    von hinten mit der linken Hand abwehren, greifen und verdrehen, mit dem rechten Knie stoßen und zugleich mit
    Ura-zuki gegen das Kinn.
  - 43 (Scan 120): Ude-tate: das linke Bein gestreckt, der linke Fuß flach am Boden, die Ferse nicht anheben; etwa
    vier Meter vorausblicken. Beide Hände dürfen auch flach am Boden liegen (Uchi-hachiji). In 42 richtet sich der
    Oberkörper für den Ura-zuki auf, in 43 fällt er schnell ab. Das plötzliche Absinken soll den Gegner überraschen –
    eine Besonderheit von Kanku Dai (nach Karate-Do Kyohan).
  - 44 (Scan 120): Die Hüfte tiefer als im normalen Kokutsu-dachi. Die rechte Schwerthand unter Brustwarzenhöhe, die
    Handfläche oben (nach Karate-Do Kyohan).
  - 54 (Scan 124): Der linke Unterarm neigt sich bis waagerecht – mit dem Gefühl, mit der Handfläche das Handgelenk
    eines Chudan-zuki niederzudrücken. Shihon-nukite heißt hier auch Tate-nukite.
  - 55 (Scan 124): Den rechten Arm nach außen drehen, als würde er vom Gegner gegriffen und verdreht – entgegengesetzt
    zur Drehung in Heian Sandan.
  - 56 (Scan 125): Yori-ashi: mit einem Fuß abstoßen und beide Füße zusammen in eine Richtung gleiten; Hidari-e heißt
    „nach links“. Nach Karate-Do Kyohan auch als Angriff möglich: die linke Faust schlägt von der rechten Schulter als
    Uraken Jodan zur linken Gesichtsseite.
  - 57 (Scan 125): Die linke Handfläche schlägt gegen den rechten Ellbogen mit dem Gefühl, den Gegner zu greifen und
    heranzuziehen. Früher im linken Ashi-zenkutsu (nach Karate-Do Kyohan).
  - 58 (Scan 125): Früher im rechten Ashi-zenkutsu (nach Karate-Do Kyohan).
  - 59, 60 (Scan 126): Sinn: in 59 kommt der Gegner von rechts mit einem Tritt des linken Beins, der rechte Arm wehrt
    ab; in 60 folgt ein Tritt des rechten Beins, der linke Unterarm wehrt ab.
  - 60 (Scan 126): Die linke Faust schwingt von über dem Kopf in großem Kreis nach unten; die Innenseite des Unterarms
    fegt das tretende Bein außen nach außen. Die rechte Faust schwingt nur als Reaktion hoch und hat keine eigene
    Technikbedeutung. Die Körperdrehung muss sehr schnell sein. Variante: das linke Knie hoch und schnell stampfen.
  - 61 (Scan 127): Die rechte Faust mit dem Gefühl eines Schlages abwärts unter die linke bringen.
  - 62 (Scan 127): Der Hachiji-dachi ist etwas breiter als üblich.
  - 62, 63, 64 (Scan 127, 128): Sinn: in 62 einen rechten Jodan-zuki mit Kaisho Jodan Kosa-uke abwehren; in 63 auf dem
    rechten Bein im Uhrzeigersinn drehen und den linken Fuß nah an den Gegner bringen; in 64 sein Handgelenk
    festhalten, nach innen drehen und über die rechte Schulter hebeln.
  - 64 (Scan 128): Langsam, die Arme eng am Körper. Nach Best Karate gingen 63 und 64 in einem Zug; da sich die
    Abwehrhaltung beim Drehen dann leicht verschiebt, werden sie in zwei Zählzeiten ausgeführt.
  - 65 (Scan 128): Hände und Füße enden gleichzeitig. Die linke Hand zur Hüfte zurückziehen, als würde man den Gegner
    greifen und heranziehen.
<!-- /buch -->

<!-- ablauf:kanku-dai -->
| Nr | Stand | Technik | Fußarbeit | Richtung | Scan-S. |
|---|---|---|---|---|---|
| 1 | Hachiji-dachi | Ryote Hitai-mae-ue – langsam | Langsam: Stand bleibt, Hände steigen vor die Stirn | vorne | 101 |
| 2 | Hachiji-dachi | Ryote Kafukubu-mae | Stand bleibt | vorne | 101 |
| 3 | Migi Kokutsu-dachi | Hidari Haiwan Hidari Sokumen Jodan-uke + Usho Mune-mae-kamae – fließend weiter | Blick nach links, linker Fuß gleitet nach links | links, Wendung ¼ links herum | 102 |
| 4 | Hidari Kokutsu-dachi | Migi Haiwan Migi Sokumen Jodan-uke + Sasho Mune-mae-kamae | Füße bleiben am Platz, Blick nach rechts, Gewicht aufs linke Bein | rechts, Wendung ½ rechts herum | 102 |
| 5 | Hachiji-dachi | Hidari Tate-shuto Chudan-uke – langsam | Langsam: Füße bleiben am Platz und drehen, Blick nach vorne – etwas breiterer Hachiji-dachi | vorne, Wendung ¼ links herum | 103 |
| 6 | Hachiji-dachi | Uken Chudan-zuki – fließend weiter | Stand bleibt | vorne | 103 |
| 7 | Hidari Hizakutsu | Migi Chudan Uchi-uke | Füße bleiben, Hüfte dreht nach links (Hizakutsu) | vorne | 104 |
| 8 | Hachiji-dachi | Saken Chudan-zuki – fließend weiter | Füße bleiben, Hachiji-dachi | vorne | 104 |
| 9 | Migi Hizakutsu | Hidari Chudan Uchi-uke | Füße bleiben, Hüfte dreht nach rechts (Hizakutsu) | vorne | 105 |
| 10 | Hidari Ashi-dachi | Ryoken Hidari Koshi-kamae | Wendung nach rechts, linker Fuß rückt heran, beide Füße zeigen nach rechts, Blick zum Start, rechte Fußsohle an das linke Knie | rechts, Blick Start, Wendung ¼ rechts herum | 105 |
| 11 | Hidari Ashi-dachi | Migi Uraken Jodan Yoko-mawashi-uchi + Migi Yoko-geri-keage | Stand bleibt: Yoko-geri-keage zur rechten Seite (Richtung Start) | rechts, Blick Start | 105 |
| 12 | Migi Kokutsu-dachi | Hidari Shuto Chudan-uke | Blick nach links zur Vorderseite, rechter Fuß setzt hinten ab | vorne, Wendung ¼ links herum | 106 |
| 13 | Hidari Kokutsu-dachi | Migi Shuto Chudan-uke | Rechter Fuß gleitet vor | vorne | 106 |
| 14 | Migi Kokutsu-dachi | Hidari Shuto Chudan-uke | Linker Fuß gleitet vor | vorne | 107 |
| 15 | Migi Zenkutsu-dachi | Sasho Chudan Osae-uke + Migi Chudan Shihon-nukite – **Kiai** | Hüfte nach vorne, rechter Fuß gleitet vor – Kiai | vorne | 107 |
| 16 | Hidari Ashi-zenkutsu | Sasho Jodan-uke + Migi Shuto Jodan Soto-mawashi-uchi (Gyaku-hanmi; zuvor Hidari Shuto Koho Gedan-barai) | Rechtes Bein trägt, Wendung links herum zum Start (Ashi-zenkutsu, Gyaku-hanmi) | Start, Wendung ½ links herum | 108 |
| 17 | Hidari Ashi-dachi | Migi Jodan Mae-geri-keage – fließend weiter | Linkes Bein trägt, rechtes Knie hoch, Mae-geri-keage | Start | 108 |
| 18 | Migi Kokutsu-dachi | Migi Sokumen Jodan Uchi-uke + Hidari Sokumen Gedan-uke – fließend weiter | Linker Fuß bleibt und dreht auf der Stelle, rechter Fuß setzt nach dem Tritt hinten ab – Blick zur Vorderseite | vorne, Wendung ½ links herum | 109 |
| 19 | Hidari Ashi-zenkutsu | Sasho Jodan Nagashi-uke + Migi Shuto Gedan-uchikomi | Füße bleiben, Gewicht nach vorne (Ashi-zenkutsu) | vorne | 109 |
| 20 | Hidari Ashi-mae Renoji-dachi | Saken Gedan (Uken Migi Koshi) – langsam | Langsam: rechter Fuß bleibt, linker Fuß zieht heran – Renoji-dachi | vorne | 110 |
| 21 | Hidari Ashi-zenkutsu | Sasho Jodan-uke + Migi Shuto Jodan Soto-mawashi-uchi (Gyaku-hanmi) | Rechter Fuß bleibt, linker Fuß gleitet vor (Ashi-zenkutsu, Gyaku-hanmi) | vorne | 110 |
| 22 | Hidari Ashi-dachi | Migi Jodan Mae-geri-keage – fließend weiter | Linkes Bein trägt, rechtes Knie hoch, Mae-geri-keage | vorne | 111 |
| 23 | Migi Kokutsu-dachi | Migi Sokumen Jodan Uchi-uke + Hidari Sokumen Gedan-uke – fließend weiter | Linker Fuß bleibt und dreht auf der Stelle, rechter Fuß setzt nach dem Tritt hinten ab – Blick zum Start | Start, Wendung ½ links herum | 111 |
| 24 | Hidari Ashi-zenkutsu | Sasho Jodan Nagashi-uke + Migi Shuto Gedan-uchikomi | Füße bleiben, Gewicht nach vorne (Ashi-zenkutsu) | Start | 112 |
| 25 | Hidari Ashi-mae Renoji-dachi | Saken Gedan (Uken Migi Koshi) – langsam | Langsam: rechter Fuß bleibt, linker Fuß zieht heran – Renoji-dachi | Start | 112 |
| 26 | Migi Ashi-dachi | Ryoken Migi Koshi-kamae – fließend weiter | Blick nach links, Gewicht aufs rechte Bein, linke Fußsohle an das rechte Knie | Start, Blick rechts | 113 |
| 27 | Migi Ashi-dachi | Hidari Uraken Jodan Yoko-mawashi-uchi + Hidari Yoko-geri-keage – fließend weiter | Stand bleibt: Yoko-geri-keage nach links | Start, Blick rechts | 113 |
| 28 | Hidari Zenkutsu-dachi | Sasho-ni Migi Mae-enpi | Linker Fuß setzt nach links ab | rechts, Wendung ¼ links herum | 113 |
| 29 | Hidari Ashi-dachi | Ryoken Hidari Koshi-kamae – fließend weiter | Blick nach rechts, linker Fuß bleibt und dreht, rechte Fußsohle an das linke Knie | Start, Blick links, Wendung ¼ rechts herum | 114 |
| 30 | Hidari Ashi-dachi | Migi Uraken Jodan Yoko-mawashi-uchi + Migi Yoko-geri-keage – fließend weiter | Stand bleibt: Yoko-geri-keage nach rechts | Start, Blick links | 114 |
| 31 | Migi Zenkutsu-dachi | Usho-ni Hidari Mae-enpi | Rechter Fuß setzt nach rechts ab | links, Wendung ¼ rechts herum | 114 |
| 32 | Migi Kokutsu-dachi | Hidari Shuto Chudan-uke | Füße bleiben am Platz und drehen sich, Hüfte dreht links herum, linker Fuß vorne | rechts, Wendung ½ links herum | 115 |
| 33 | Hidari Kokutsu-dachi | Migi Shuto Chudan-uke | Linkes Bein trägt, rechter Fuß gleitet schräg nach rechts (Richtung Start) | rechts hinten, Wendung ⅛ rechts herum | 115 |
| 34 | Hidari Kokutsu-dachi | Migi Shuto Chudan-uke | Linkes Knie bleibt gebeugt, rechter Fuß schwingt nach links, Drehung rechts herum | links, Wendung ⅜ rechts herum | 116 |
| 35 | Migi Kokutsu-dachi | Hidari Shuto Chudan-uke | Rechtes Bein trägt, linker Fuß gleitet schräg nach links (Richtung Start) | links hinten, Wendung ⅛ links herum | 116 |
| 36 | Hidari Ashi-zenkutsu | Sasho Jodan-uke + Migi Shuto Jodan Soto-mawashi-uchi (Gyaku-hanmi; zuvor Hidari Shuto Gedan-barai) | Rechtes Bein trägt, linker Fuß rückt zur Mittellinie, Blick zum Start (Ashi-zenkutsu, Gyaku-hanmi) | Start, Wendung ⅛ links herum | 117 |
| 37 | Hidari Ashi-dachi | Migi Jodan Mae-geri-keage | Hüfte über den linken Fuß, rechtes Knie hoch, Mae-geri-keage | Start | 117 |
| 38 | Migi Ashi-mae Kosa-dachi | Migi Uraken Tate-mawashi-uchi | Sprungschritt Richtung Start: rechter Fuß landet und trägt, linker Fuß kreuzt dahinter | Start | 118 |
| 39 | Migi Zenkutsu-dachi | Migi Chudan Uchi-uke | Rechter Fuß bleibt, linker Fuß gleitet zurück | Start | 118 |
| 40 | Migi Zenkutsu-dachi | Hidari Chudan Gyaku-zuki – fließend weiter | Stand bleibt | Start | 119 |
| 41 | Migi Zenkutsu-dachi | Uken Chudan-zuki | Stand bleibt | Start | 119 |
| 42 | Hidari Ashi-dachi | Sasho Soede Migi Jodan Ura-zuki + Migi Hiza-zuchi | Wendung links herum zur Vorderseite: linkes Bein trägt, rechtes Knie hoch | vorne, Wendung ½ links herum | 119 |
| 43 | Migi Ashi-zenkutsu | Ude-tate (Hände auf dem Boden) | Rechter Fuß landet vorne, Fingerspitzen beider Hände auf den Boden (Ashi-zenkutsu) | vorne | 120 |
| 44 | Migi Kokutsu-dachi | Hidari Shuto Gedan-uke + Migi Shuto Mune-mae-kamae (tiefer als üblich) | Rechtes Bein trägt und dreht, linker Fuß rückt etwas zur Seite, Wendung links herum zum Start, tiefer Kokutsu-dachi | Start, Wendung ½ links herum | 120 |
| 45 | Hidari Kokutsu-dachi | Migi Shuto Chudan-uke | Rechter Fuß gleitet vor | Start | 121 |
| 46 | Hidari Zenkutsu-dachi | Hidari Chudan Uchi-uke | Rechtes Bein trägt, linker Fuß schwingt nach rechts, ¾ Drehung links herum | links, Wendung ¾ links herum | 121 |
| 47 | Hidari Zenkutsu-dachi | Migi Chudan Gyaku-zuki | Stand bleibt | links | 122 |
| 48 | Migi Zenkutsu-dachi | Migi Chudan Uchi-uke | Linkes Bein trägt, Hüfte dreht rechts herum, rechter Fuß nach rechts | rechts, Wendung ½ rechts herum | 122 |
| 49 | Migi Zenkutsu-dachi | Hidari Chudan Gyaku-zuki – fließend weiter | Stand bleibt | rechts | 122 |
| 50 | Migi Zenkutsu-dachi | Uken Chudan-zuki | Stand bleibt | rechts | 122 |
| 51 | Hidari Ashi-dachi | Ryoken Hidari Koshi-kamae | Linker Fuß bleibt und dreht, beide Füße zeigen nach rechts, Blick zum Start, rechte Fußsohle an das linke Knie | rechts, Blick Start | 123 |
| 52 | Hidari Ashi-dachi | Migi Uraken Jodan Yoko-mawashi-uchi + Migi Yoko-geri-keage | Stand bleibt: Yoko-geri-keage zur rechten Seite (Richtung Start) | rechts, Blick Start | 123 |
| 53 | Migi Kokutsu-dachi | Hidari Shuto Chudan-uke | Blick nach links zur Vorderseite, rechter Fuß setzt weiter rechts hinten ab, linker Fuß rückt etwas nach rechts | vorne, Wendung ¼ links herum | 123 |
| 54 | Migi Zenkutsu-dachi | Sasho Chudan Osae-uke + Migi Chudan Shihon-nukite | Hüfte nach vorne, rechter Fuß gleitet vor | vorne | 124 |
| 55 | Kiba-dachi | Hidari Uraken Hidari Sokumen Jodan Tate-mawashi-uchi | Rechtes Bein trägt und dreht auf der Stelle, linker Fuß gleitet vor – Kiba-dachi, Blick zur Vorderseite | rechts, Blick vorne, Wendung ¾ links herum | 124 |
| 56 | Kiba-dachi | Hidari Kentsui Chudan Uchi-mawashi-uchi (Hidari-e Yori-ashi) | Yori-ashi nach links: der rechte Fuß stößt ab, beide Füße gleiten | rechts, Blick vorne | 125 |
| 57 | Kiba-dachi | Hidari Sokumen Migi Mae-enpi (Sasho Migi Hiji-ate) | Stand bleibt | rechts, Blick vorne | 125 |
| 58 | Kiba-dachi | Ryoken Hidari Koshi-kamae | Stand bleibt, Blick nach rechts | rechts, Blick Start | 125 |
| 59 | Kiba-dachi | Migi Sokumen Migi Gedan-barai | Stand bleibt | rechts, Blick Start | 126 |
| 60 | Kiba-dachi | Hidari Zenwan Gedan-uke + Uken Furiage | Rechtes Bein trägt, linker Fuß geht nach rechts Richtung Start, schnelle Drehung rechts herum – Kiba-dachi | links, Wendung ½ rechts herum | 126 |
| 61 | Kiba-dachi | Uken Otoshi-zuki | Stand bleibt | links | 127 |
| 62 | Hachiji-dachi | Kaisho Jodan Kosa-uke | Füße bleiben, beide Knie strecken, die Fußspitzen drehen nach außen – breiter Hachiji-dachi | links | 127 |
| 63 | Migi Zenkutsu-dachi | Migi Ashi-jiku Migi-mawari (Drehung, Hände gekreuzt) | Rechtes Bein trägt, Drehung rechts herum, linker Fuß schwingt nach rechts – Blick zum Start | Start, Wendung ¾ rechts herum | 127 |
| 64 | Migi Zenkutsu-dachi | Ryoken Mune-mae – langsam | Langsam: Stand bleibt | Start | 128 |
| 65 | Migi Zenkutsu-dachi | Nidan-geri + Migi Uraken Tate-mawashi-uchi – **Kiai** | Nidan-geri im Sprung, rechter Fuß landet vorne – Kiai | Start | 128 |
<!-- /ablauf -->

### Jion (S. 255–301, Scan 132–155)
- 47 Bewegungen, Kiai bei 17 und 47. Yoi: Heisoku-dachi, rechte Faust vor dem Kinn, von der linken Hand umfasst.
  Enbusen: I-Form, Scan 154–155. Bild 35 der Skizze erkennt die automatische Vermessung nicht (von Hand vermessen).
<!-- buch:jion -->
- Hinweise im Buch (aus `buch` in den Kata-Daten, nur aus dem JKA-Buch):
  - 2, 7 (Scan 133, 135): Langsam und kraftvoll, mit dynamischer Spannung. Die Fäuste kreuzen (rechte oben) und gehen
    zugleich in den Chudan-kakiwake (nach Karate-Do Kyohan).
  - 4, 6, 9, 11 (Scan 134, 135, 136): Die beiden Bewegungen in einem Atemzug (nach Best Karate).
  - 13, 15 (Scan 137, 138): Die beiden Bewegungen in einem Atemzug.
  - 19, 21 (Scan 140, 141): Yori-ashi: mit einem Fuß abstoßen und beide Füße zusammen in eine Richtung gleiten;
    Hidari-e heißt „nach links“, Migi-e „nach rechts“.
  - 23, 24, 25 (Scan 142, 143): Arme und Füße bewegen sich mit der Hüftdrehung und enden gleichzeitig. Das Handgelenk
    kräftig nach außen beugen, die Finger leicht gekrümmt, den Ellbogen leicht gebeugt, die Armunterseite gespannt.
  - 25 (Scan 143): Drei gleiche Techniken (23–25): sie brauchen nacheinander einen Unterschied in Tempo und Kraft.
  - 30 (Scan 145): Beide Hände (die linke innen) drücken sich langsam nach unten auseinander (nach Karate-Do Kyohan).
  - 31 (Scan 145): Beide Arme kräftig nach unten: das tretende Bein am Schienbein nahe dem Knöchel stoppen, sobald der
    Tritt beginnt.
  - 32 (Scan 146): Den linken Fuß zurücksetzen und die Fäuste zu beiden Körperseiten ziehen, als zöge man das tretende
    Bein des Gegners zur Seite und brächte ihn aus dem Gleichgewicht.
  - 33 (Scan 146): Das Kreuzen der Hände, die rechte oben, heißt Chudan-kakiwake (nach Karate-Do Kyohan); die
    Handgelenke kreuzen vor der Brust, die rechte Faust oben (nach Best Karate).
  - 34 (Scan 147): Beim Jodan Kosa-uke ist die vordere Hand – offen oder geschlossen – immer auf der Seite des
    vorderen Fußes. Die Fäuste scharf nach oben vor und über die Stirn kreuzen: nach Best Karate Ryoken Jodan
    Juji-uke, nach Karate-Do Kyohan Jodan Hasami-uke.
  - 31, 32, 33, 34 (Scan 145, 146, 147): Gedan-, Chudan- und Jodan-Abwehr (31–34): Hände und Füße zusammen, jede
    Abwehr sorgfältig vollenden. Sie sind der wichtigste Teil der Kata.
  - 36 (Scan 148): Die rechte Faust über der Schulter kann auch als Haiwan Jodan Uchi-nagashi-uke dienen (wie Tekki
    Shodan 23). Nach Karate-Do Kyohan: mit der linken Handfläche abwärts schlagend abwehren und zugleich die rechte
    Faust hoch über die Schulter nehmen.
  - 43, 44, 45 (Scan 150, 151): Uchiotoshi: die Faust senkrecht nach unten, der Ellbogen zur Körperseite – mit dem
    Unterarm einen Chudan-zuki abwärts schlagen.
  - 45 (Scan 151): Drei gleiche Techniken (43–45): sie brauchen nacheinander einen Unterschied in Tempo und Kraft.
  - 46 (Scan 152): Langsam und kraftvoll. Mit der rechten Hand einen Chudan-zuki greifen und zur Seite ziehen, mit der
    linken Faust in die Seite des Gegners schlagen. Nach Karate-Do Kyohan: die Hände kreuzen (rechte oben), mit
    Yori-ashi nach links gleiten, dabei die Fäuste auseinanderziehen, die linke nach links stoßen, die rechte vor die
    Brust; Blick nach links.
  - 47 (Scan 153): Mit der linken Hand einen Chudan-zuki greifen und zur Seite ziehen, mit der rechten Faust in die
    Seite des Gegners schlagen. Nach Karate-Do Kyohan: mit Yori-ashi nach rechts gleiten, die Hände kreuzen (linke
    oben) und sofort auseinanderdrücken, die rechte Faust nach rechts stoßen, die linke vor die Brust.
<!-- /buch -->

<!-- ablauf:jion -->
| Nr | Stand | Technik | Fußarbeit | Richtung | Scan-S. |
|---|---|---|---|---|---|
| 1 | Migi Zenkutsu-dachi | Migi Chudan Uchi-uke + Hidari Gedan-uke | Linker Fuß gleitet zurück | vorne | 133 |
| 2 | Hidari Zenkutsu-dachi | Ryoken Chudan Kakiwake-uke – langsam | Langsam: rechtes Bein trägt, linker Fuß gleitet schräg nach links vorne | links vorne, Wendung ⅛ links herum | 133 |
| 3 | Hidari Ashi-dachi | Migi Chudan Mae-geri-keage – fließend weiter | Hüfte über den linken Fuß, rechtes Knie hoch, Mae-geri-keage | links vorne | 134 |
| 4 | Migi Zenkutsu-dachi | Uken Chudan-zuki | Rechter Fuß setzt nach dem Tritt vorne ab | links vorne | 134 |
| 5 | Migi Zenkutsu-dachi | Saken Chudan-zuki – fließend weiter | Stand bleibt | links vorne | 134 |
| 6 | Migi Zenkutsu-dachi | Uken Chudan-zuki | Stand bleibt | links vorne | 135 |
| 7 | Migi Zenkutsu-dachi | Ryoken Chudan Kakiwake-uke – langsam | Langsam: Drehung rechts herum, rechter Fuß gleitet schräg nach rechts vorne | rechts vorne, Wendung ¼ rechts herum | 135 |
| 8 | Migi Ashi-dachi | Hidari Chudan Mae-geri-keage – fließend weiter | Hüfte über den rechten Fuß, linkes Knie hoch, Mae-geri-keage | rechts vorne | 135 |
| 9 | Hidari Zenkutsu-dachi | Saken Chudan-zuki | Linker Fuß setzt nach dem Tritt vorne ab | rechts vorne | 136 |
| 10 | Hidari Zenkutsu-dachi | Uken Chudan-zuki – fließend weiter | Stand bleibt | rechts vorne | 136 |
| 11 | Hidari Zenkutsu-dachi | Saken Chudan-zuki | Stand bleibt | rechts vorne | 136 |
| 12 | Hidari Zenkutsu-dachi | Hidari Jodan Age-uke – fließend weiter | Rechtes Bein trägt, linker Fuß gleitet nach links auf die Mittellinie | vorne, Wendung ⅛ links herum | 137 |
| 13 | Hidari Zenkutsu-dachi | Migi Chudan Gyaku-zuki | Stand bleibt | vorne | 137 |
| 14 | Migi Zenkutsu-dachi | Migi Jodan Age-uke – fließend weiter | Rechter Fuß gleitet vor | vorne | 138 |
| 15 | Migi Zenkutsu-dachi | Hidari Chudan Gyaku-zuki | Stand bleibt | vorne | 138 |
| 16 | Hidari Zenkutsu-dachi | Hidari Jodan Age-uke | Linker Fuß gleitet vor | vorne | 139 |
| 17 | Migi Zenkutsu-dachi | Migi Chudan Oi-zuki – **Kiai** | Hüfte nach vorne, rechter Fuß gleitet vor – Kiai | vorne | 139 |
| 18 | Migi Kokutsu-dachi | Migi Sokumen Jodan Uchi-uke + Hidari Sokumen Gedan-uke | Rechtes Knie bleibt gebeugt, linker Fuß schwingt nach rechts, ¾ Drehung links herum | rechts, Wendung ¾ links herum | 140 |
| 19 | Kiba-dachi | Uken Kagi-zuki (Hidari-e Yori-ashi) | Yori-ashi nach links: beide Füße gleiten, Kiba-dachi | Start, Blick rechts, Wendung ¼ rechts herum | 140 |
| 20 | Hidari Kokutsu-dachi | Hidari Sokumen Jodan Uchi-uke + Migi Sokumen Gedan-uke | Füße bleiben am Platz und drehen, Blick nach rechts – Kokutsu-dachi | links, Wendung ¼ rechts herum | 141 |
| 21 | Kiba-dachi | Saken Kagi-zuki (Migi-e Yori-ashi) | Yori-ashi nach rechts: beide Füße gleiten, Kiba-dachi | Start, Blick links, Wendung ¼ links herum | 141 |
| 22 | Hidari Zenkutsu-dachi | Hidari Gedan-barai | Linker Fuß gleitet Richtung Start | Start | 141 |
| 23 | Kiba-dachi | Migi Teisho Migi Sokumen Chudan Yoko-uke | Rechter Fuß tritt vor Richtung Start – Kiba-dachi, Blick zum Start | rechts, Blick Start, Wendung ¼ links herum | 142 |
| 24 | Kiba-dachi | Hidari Teisho Hidari Sokumen Chudan Yoko-uke | Linker Fuß tritt vor Richtung Start, halbe Drehung – Kiba-dachi | links, Blick Start, Wendung ½ rechts herum | 142 |
| 25 | Kiba-dachi | Migi Teisho Migi Sokumen Chudan Yoko-uke | Rechter Fuß tritt vor Richtung Start, halbe Drehung – Kiba-dachi | rechts, Blick Start, Wendung ½ links herum | 143 |
| 26 | Migi Kokutsu-dachi | Migi Sokumen Jodan Uchi-uke + Hidari Sokumen Gedan-uke | Rechter Fuß bleibt, linker Fuß gleitet nach links | links, Wendung ½ links herum | 143 |
| 27 | Heisoku-dachi | Hidari Sokumen Jodan Morote-uke | Rechter Fuß schließt an den linken (Heisoku-dachi) | vorne, Blick links, Wendung ¼ rechts herum | 144 |
| 28 | Hidari Kokutsu-dachi | Hidari Sokumen Jodan Uchi-uke + Migi Sokumen Gedan-uke | Linker Fuß bleibt, rechter Fuß gleitet nach rechts | rechts, Wendung ¼ rechts herum | 144 |
| 29 | Heisoku-dachi | Migi Sokumen Jodan Morote-uke | Linker Fuß schließt an den rechten (Heisoku-dachi) | vorne, Blick rechts, Wendung ¼ links herum | 145 |
| 30 | Heisoku-dachi | Ryoken Ryogawa Gedan-kakiwake – langsam | Langsam: Stand bleibt, Blick nach vorne | vorne | 145 |
| 31 | Migi Ashi-mae Kosa-dachi | Gedan Kosa-uke | Sprungschritt nach vorne: rechtes Bein trägt, linker Fuß kreuzt dahinter | vorne | 145 |
| 32 | Migi Zenkutsu-dachi | Ryoken Ryogawa Gedan-kakiwake | Linker Fuß gleitet zurück | vorne | 146 |
| 33 | Hidari Zenkutsu-dachi | Ryoken Chudan Kakiwake-uke | Linker Fuß gleitet vor | vorne | 146 |
| 34 | Migi Zenkutsu-dachi | Ryoken Jodan Kosa-uke | Rechter Fuß gleitet vor | vorne | 147 |
| 35 | Migi Zenkutsu-dachi | Migi Uraken Jodan-uchi – fließend weiter | Stand bleibt | vorne | 147 |
| 36 | Migi Zenkutsu-dachi | Saken Chudan Tsuki-uke + Uken Migi Kata-ue-kamae – fließend weiter | Stand bleibt | vorne | 148 |
| 37 | Migi Zenkutsu-dachi | Migi Uraken Jodan-uchi + Hidari Zenwan Mune-mae Suihei-kamae | Stand bleibt | vorne | 148 |
| 38 | Hidari Zenkutsu-dachi | Hidari Chudan Uchi-uke | Rechtes Knie bleibt gebeugt, linker Fuß schwingt nach rechts, ¾ Drehung links herum | rechts, Wendung ¾ links herum | 148 |
| 39 | Migi Zenkutsu-dachi | Migi Chudan Oi-zuki | Hüfte nach vorne, rechter Fuß gleitet vor | rechts | 149 |
| 40 | Migi Zenkutsu-dachi | Migi Chudan Uchi-uke | Linkes Bein trägt, rechter Fuß gleitet zurück, Wendung rechts herum | links, Wendung ½ rechts herum | 149 |
| 41 | Hidari Zenkutsu-dachi | Hidari Chudan Oi-zuki | Hüfte nach vorne, linker Fuß gleitet vor | links | 149 |
| 42 | Hidari Zenkutsu-dachi | Hidari Gedan-barai | Rechtes Bein trägt, linker Fuß gleitet nach links Richtung Start | Start, Wendung ¼ links herum | 150 |
| 43 | Kiba-dachi | Migi Zenwan Migi Sokumen Chudan Uchiotoshi (Migi Ashi Fumikomi) | Rechter Fuß stampft Richtung Start (Fumikomi) – Kiba-dachi | rechts, Blick Start, Wendung ¼ links herum | 150 |
| 44 | Kiba-dachi | Hidari Zenwan Hidari Sokumen Chudan Uchiotoshi (Hidari Ashi Fumikomi) | Linker Fuß stampft Richtung Start (Fumikomi), halbe Drehung – Kiba-dachi | links, Blick Start, Wendung ½ rechts herum | 151 |
| 45 | Kiba-dachi | Migi Zenwan Migi Sokumen Chudan Uchiotoshi (Migi Ashi Fumikomi) | Rechter Fuß stampft Richtung Start (Fumikomi), halbe Drehung – Kiba-dachi | rechts, Blick Start, Wendung ½ links herum | 151 |
| 46 | Kiba-dachi | Uken Migi Chichi-mae + Saken Hidari Sokumen Chudan-zuki (Hidari-e Yori-ashi) – langsam | Langsam: Blick nach links, Drehung auf dem rechten Bein zur Vorderseite, dann Yori-ashi nach links – Kiba-dachi | vorne, Blick links, Wendung ¼ links herum | 152 |
| 47 | Kiba-dachi | Saken Hidari Chichi-mae + Uken Migi Sokumen Chudan-zuki (Migi-e Yori-ashi) – **Kiai** | Blick nach rechts, Yori-ashi nach rechts – Kiai | vorne, Blick rechts | 153 |
<!-- /ablauf -->

### Enpi (S. 302–338, Scan 156–174)
- 37 Bewegungen, Kiai bei 15 und 36. Yoi: Heisoku-dachi, linke Hand an der linken Hüfte, rechte Faust an der linken
  Handfläche. Enbusen: I-Form, Scan 173–174 (auf Scan 174 sind mehrere Bilder von Hand vermessen).
<!-- buch:enpi -->
- Hinweise im Buch (aus `buch` in den Kata-Daten, nur aus dem JKA-Buch):
  - Ganze Kata: Früher hieß die Kata Wanshu. Enpi heißt „fliegende Schwalbe“: die schnellen Richtungswechsel in 6 bis
    8, die sich in der Kata oft wiederholen, erinnern an eine Schwalbe im Flug (nach Karate-Do Kyohan).
  - 1 (Scan 156): Auf dem rechten Bein knien (Orishiki), das linke Knie aufgestellt. Nach Karate-Do Kyohan: mit der
    rechten Hand das Bein des Gegners fegen, während die linke ihn greift und nach unten zieht – der Ansatz eines
    Wurfes. Nach Best Karate: einen Schlag von rechts mit der linken Hand abwehren, greifen und ziehen, zugleich
    seitlich gleiten und mit dem rechten Handgelenk das Knie fegen; einen Tritt von vorne mit dem rechten Unterarm
    abwehren.
  - 2 (Scan 156): Der Hachiji-dachi ist etwas breiter als üblich.
  - 3 (Scan 157): Der Schwung der rechten Faust nach unten entsteht, weil sie vor der linken Schulter beginnt.
  - 6, 10, 20, 26 (Scan 158, 160, 164, 166): Variante: einen linken Jodan-zuki mit dem rechten Unterarm abwehren und
    zugleich aufwärts gegen das Kinn stoßen.
  - 7, 11, 27 (Scan 158, 160, 167): Die rechte Faust über und vor die linke Schulter ziehen, als würde man den Gegner
    greifen und heranziehen.
  - 7 (Scan 158): Der linke Stoß zielt unter den Nabel (Tanden) (nach Karate-Do Kyohan).
  - 8, 12, 28 (Scan 159, 161, 167): Die ausgestreckte linke Faust ist vom Gegner gegriffen: mit dem rechten Handgelenk
    oder der Faustunterseite (Kentsui) auf sein Handgelenk schlagen und die linke Faust frei ziehen.
  - 14 (Scan 162): Linke Hand und linker Fuß bewegen sich zusammen, groß, langsam und dynamisch.
  - 16 (Scan 163): Beide Hände langsam und dynamisch. Nach Karate-Do Kyohan: die linke Handfläche unter den rechten
    Arm, als stütze sie den Ärmel eines Kimonos; die rechte Hand im großen Kreis von der Stirn zur Hüfte, als zöge sie
    den Gegner heran; dann den linken Arm waagerecht nach vorne strecken – Chudan von innen abwehren, die Finger
    geschlossen.
  - 17, 18 (Scan 163, 164): Die zurückziehende Faust fest zurückziehen, als würde man den Gegner greifen und
    heranziehen.
  - 18 (Scan 164): Ren-zuki: 17 und 18 schnell hintereinander. Der Ablauf 14 bis 18: 14 fordert den Angriff heraus, 15
    schafft die Öffnung, 16 wehrt den Stoß ab, 17 und 18 greifen an.
  - 30 (Scan 168): Langsam und kraftvoll.
  - 31, 32, 33 (Scan 169, 170): Hände und Füße vom Anfang bis zum Ende zusammen, langsam und kraftvoll.
  - 34 (Scan 170): Aus der Haltung von 33 ist das linke Handgelenk vom Gegner gegriffen: mit dem rechten Handgelenk
    zugleich stoßen und auf sein Handgelenk schlagen und die linke Hand frei ziehen. Die Arme kreuzen fest (rechte
    Faust oben) und drücken sich auseinander.
  - 35 (Scan 171): Der Raum zwischen Daumen und Zeigefinger heißt „Tigermaul“ (Koko).
  - 35, 36 (Scan 171): Sinn: in 35 einen Jodan-zuki mit dem linken Unterarm abwehren und mit der linken Hand den
    Kragen greifen, die rechte Hand zwischen die Beine des Gegners; in 36 ihn auf die Schultern heben und werfen.
  - 36 (Scan 171): Beide Beine hoch und springen, als säße man in der Luft im Schneidersitz, links herum drehen, die
    Hände folgen; Kiai während des Sprungs. Mit beiden Füßen zugleich landen.
<!-- /buch -->

<!-- ablauf:enpi -->
| Nr | Stand | Technik | Fußarbeit | Richtung | Scan-S. |
|---|---|---|---|---|---|
| 1 | Migi Ashi Orishiki Hidari Hiza-tate | Migi Zenwan Gedan-barai + Hidari Zenwan Suigetsu-mae-kamae (Knien auf dem rechten Bein) | Linker Fuß tritt nach links, rechtes Knie geht zu Boden (Orishiki) | links, Wendung ¼ links herum | 156 |
| 2 | Hachiji-dachi | Ryoken Hidari Koshi-kamae | Füße bleiben am Platz und drehen: Aufrichten aus dem Knien – etwas breiterer Hachiji-dachi | vorne, Blick links, Wendung ¼ rechts herum | 156 |
| 3 | Migi Ashi-zenkutsu | Migi Gedan-barai | Rechter Fuß gleitet nach rechts (Ashi-zenkutsu) | rechts, Wendung ¼ rechts herum | 157 |
| 4 | Kiba-dachi | Hidari Zenwan Mizunagare-no-kamae | Füße drehen nach vorne – Kiba-dachi | vorne, Blick rechts, Wendung ¼ links herum | 157 |
| 5 | Hidari Zenkutsu-dachi | Hidari Gedan-barai | Rechtes Bein trägt, linker Fuß gleitet nach vorne | vorne | 157 |
| 6 | Hidari Zenkutsu-dachi | Migi Jodan Age-zuki | Stand bleibt | vorne | 158 |
| 7 | Migi Ashi-mae Kosa-dachi | Saken Gedan-zuki (Uken Hidari Kata-mae-ue) | Sprungschritt nach vorne: rechter Fuß landet und trägt, linker Fuß kreuzt dahinter | vorne | 158 |
| 8 | Hidari Hizakutsu | Migi Gedan-barai | Blick zum Start, rechtes Bein trägt, linker Fuß gleitet Richtung Start (Hizakutsu) | Start, Wendung ½ links herum | 159 |
| 9 | Hidari Zenkutsu-dachi | Hidari Gedan-barai | Rechtes Bein trägt, linker Fuß rückt etwas heran, Gewicht nach vorne – Zenkutsu-dachi | Start | 159 |
| 10 | Hidari Zenkutsu-dachi | Migi Jodan Age-zuki | Stand bleibt | Start | 160 |
| 11 | Migi Ashi-mae Kosa-dachi | Saken Gedan-zuki (Uken Hidari Kata-mae-ue) | Sprungschritt Richtung Start: rechter Fuß landet und trägt, linker Fuß kreuzt dahinter | Start | 160 |
| 12 | Hidari Hizakutsu | Migi Gedan-barai | Blick zur Vorderseite, rechtes Bein trägt, linker Fuß gleitet nach vorne (Hizakutsu) | vorne, Wendung ½ links herum | 161 |
| 13 | Hidari Zenkutsu-dachi | Hidari Gedan-barai | Rechtes Bein trägt, linker Fuß rückt etwas heran, Gewicht nach vorne – Zenkutsu-dachi | vorne | 161 |
| 14 | Kiba-dachi | Sasho Hidari Naname-mae-ue – langsam | Langsam: rechter Fuß bleibt, linker Fuß zieht nach links zurück – Kiba-dachi | vorne | 162 |
| 15 | Hidari Ashi-dachi | Migi Tekubi Sasho-uchi – **Kiai** | Linkes Bein trägt, rechtes Knie hoch – Kiai | vorne | 162 |
| 16 | Kiba-dachi | Hidari Tate-shuto Chudan-uke – langsam | Langsam: rechter Fuß setzt ab – Kiba-dachi | vorne | 163 |
| 17 | Kiba-dachi | Uken Chudan-zuki – fließend weiter | Stand bleibt | vorne | 163 |
| 18 | Kiba-dachi | Saken Chudan-zuki | Stand bleibt | vorne | 164 |
| 19 | Hidari Zenkutsu-dachi | Hidari Gedan-barai | Rechtes Bein trägt, linker Fuß dreht nach links – Zenkutsu-dachi | links, Wendung ¼ links herum | 164 |
| 20 | Hidari Zenkutsu-dachi | Migi Jodan Age-zuki | Stand bleibt | links | 164 |
| 21 | Hidari Kokutsu-dachi | Migi Shuto Chudan-uke | Linker Fuß bleibt, rechter Fuß gleitet vor | links | 165 |
| 22 | Migi Kokutsu-dachi | Hidari Shuto Chudan-uke | Rechter Fuß gleitet zurück an die Stelle des linken, linker Fuß gleitet vor an die Stelle des rechten | links | 165 |
| 23 | Migi Kokutsu-dachi | Uken Chudan-zuki | Stand bleibt | links | 165 |
| 24 | Hidari Kokutsu-dachi | Migi Shuto Chudan-uke | Linker Fuß bleibt, rechter Fuß gleitet vor | links | 166 |
| 25 | Hidari Zenkutsu-dachi | Hidari Gedan-barai | Rechtes Bein trägt, Wendung links herum, linker Fuß nach rechts | rechts, Wendung ½ links herum | 166 |
| 26 | Hidari Zenkutsu-dachi | Migi Jodan Age-zuki | Stand bleibt | rechts | 166 |
| 27 | Migi Ashi-mae Kosa-dachi | Saken Gedan-zuki (Uken Hidari Kata-mae-ue) | Sprungschritt nach rechts: rechter Fuß landet und trägt, linker Fuß kreuzt dahinter | rechts | 167 |
| 28 | Hidari Hizakutsu | Migi Gedan-barai | Blick nach links, rechtes Bein trägt, linker Fuß gleitet nach links (Hizakutsu) | links, Wendung ½ links herum | 167 |
| 29 | Hidari Zenkutsu-dachi | Hidari Gedan-barai | Rechtes Bein trägt, linker Fuß rückt etwas heran, Gewicht nach vorne – Zenkutsu-dachi | links | 168 |
| 30 | Hidari Zenkutsu-dachi | Migi Teisho Chudan Oshiage-uke – langsam | Langsam: Stand bleibt | links | 168 |
| 31 | Migi Zenkutsu-dachi | Migi Teisho Oshiage-uke + Hidari Teisho Oshisage-uke – langsam | Langsam: linker Fuß zieht einen halben Schritt zurück, dann gleitet der rechte Fuß nach vorne | vorne, Wendung ¼ rechts herum | 169 |
| 32 | Hidari Zenkutsu-dachi | Hidari Teisho Oshiage-uke + Migi Teisho Oshisage-uke – langsam | Langsam: linker Fuß gleitet vor | vorne | 169 |
| 33 | Migi Zenkutsu-dachi | Migi Teisho Oshiage-uke + Hidari Teisho Oshisage-uke – langsam | Langsam: rechter Fuß gleitet vor | vorne | 170 |
| 34 | Hidari Kokutsu-dachi | Uken Gedan-kamae (Yori-ashi gimi ni) | Leichtes Yori-ashi nach vorne – Kokutsu-dachi | vorne | 170 |
| 35 | Migi Ashi-mae Fudo-dachi | Usho Gedan Sasho Jodan Tsukami-uke (Yori-ashi) | Yori-ashi nach vorne – Fudo-dachi | vorne | 171 |
| 36 | Hidari Kokutsu-dachi | Migi Shuto Chudan-uke (zuvor Hidari Kaiten-tobi (Drehsprung)) – **Kiai** | Drehsprung links herum (Kaiten-tobi) mit Landung etwa einen Schritt weiter hinten, Kokutsu-dachi – Kiai | vorne, ganze Drehung links herum | 171 |
| 37 | Migi Kokutsu-dachi | Hidari Shuto Chudan-uke | Rechter Fuß gleitet einen Schritt zurück | vorne | 172 |
<!-- /ablauf -->

## Band 2: Hangetsu („Karate-Do Kata Vol. 2“, JKA)

Aus Band 2 nutzt die App **nur Hangetsu**. Das PDF hat 87 Seiten; ab Scan-Seite 5 zeigt jede eine gedruckte Doppelseite:
**Scan-Seite n = Buchseiten 2·(n−4) und 2·(n−4)+1** (z. B. Scan 41 = S. 74–75). In der App rechnet das
`SK.bookPages(n, 2)` um (Quelle `SK.bookSrc2(n)`). Scan 3–4: „Content and Guidance“ (S. i–ii, gleicher Inhalt wie in
Band 1) und Inhaltsverzeichnis (S. 1). Englische Ausgabe März 2008, Aufsicht Motokuni Sugiura. Anders als in Band 1
liegen die Scan-Bilder richtig auf der Seite, und es gibt eine Textebene; die Werkzeuge in `tools/kata-pdf/` lesen
Band 2 mit `KATA_VOL=2` (PDF als `Karate-do-kata-volume-2.pdf` im Hauptordner, nie committen).

| Kapitel | Buchseiten | Scan-Seiten | Fußskizze (Scan) |
|---|---|---|---|
| Hangetsu | 74–111 | 41–59 | 58–59 |

### Hangetsu (S. 74–111, Scan 41–59)
- 41 Bewegungen, Kiai bei 11 und 40. Yoi: Hachiji-dachi, Fäuste vor den Oberschenkeln. Naore: rechter Fuß bleibt,
  linker geht zurück. Enbusen: Kreuz (Scan 58–59).
<!-- buch:hangetsu -->
- Hinweise im Buch (aus `buch` in den Kata-Daten, nur aus dem JKA-Buch):
  - Ganze Kata: Früher hieß die Kata Seshan. Den Namen Hangetsu („Halbmond“) bekam sie, weil Hände und Füße Halbkreise
    ziehen (nach Erinnerungen an Funakoshis Unterricht).
  - 1, 3, 5 (Scan 41, 42, 43): Halbmondschritt: der Fuß gleitet im Bogen von innen nach außen nach vorne. Die
    Unterarme kreuzen vor dem Bauch, die Fäuste drücken sich gefühlt auseinander. Hände und Füße enden gleichzeitig,
    mit erhöhter dynamischer Spannung.
  - 1 (Scan 41): Hangetsu-dachi ist etwas kürzer als ein Zenkutsu-dachi; beide Knie und die Innenseiten der
    Oberschenkel spannen zur Mitte, die Fußsohlen greifen den Boden.
  - 2, 4, 6 (Scan 42, 43, 44): Hüftdrehung und Hände im Takt der Atmung – Bewegung 1 beim Einatmen, Bewegung 2 beim
    Ausatmen.
  - 7, 8 (Scan 44): Langsam und kraftvoll. Jishi-ippon-ken: der Zeigefinger ist halb gebeugt und wird vom Daumen fest
    gestützt.
  - 7 (Scan 44): Sinn: Umklammert der Gegner von hinten über den Armen, lösen die seitlich gehobenen Ellbogen den
    Griff; greift er unter den Armen hindurch, schlagen die Fäuste (Jishi-ippon-ken) auf seine Handrücken.
  - 8 (Scan 44): Sinn: Stoß auf einen Vitalpunkt zwischen der fünften und sechsten Rippe.
  - 9 (Scan 45): Langsam und kraftvoll: die Handgelenke kreuzen vor dem Gesicht und ziehen auseinander, die Unterarme
    steigen senkrecht. Sinn: Umklammert der Gegner von hinten über den Armen, lösen die senkrecht gehobenen Ellbogen
    den Griff.
  - 10 (Scan 45): Langsam und kraftvoll. Sinn: Nach dem Lösen in 9 mit einer Handkante in den Unterbauch schlagen –
    oder Jodan mit dem Unterarmrücken (Haiwan) abwehren und Chudan ablenken.
  - 11 (Scan 45): Schnelle Wendung zur Rückseite (Ura-shomen), Arme und Füße gleichzeitig, mit Kiai. Nur die
    Zeigefinger gestreckt, die übrigen Finger leicht gebeugt und fest (nach Karate-Do Kyohan und Best Karate).
  - 12, 14, 16 (Scan 46, 47, 48): Langsam und kraftvoll: die Hand in C-Form (Koko). Den Ellbogen mit gespannter
    Armunterseite zur Körperseite ziehen – er verlässt die Körperlinie nicht.
  - 12, 14 (Scan 46, 47): Sinn: einen Chudan-Angriff mit Uchi-uke abwehren und sofort das Handgelenk des Gegners
    greifen.
  - 13, 15 (Scan 46, 47): Arme und Füße enden scharf und gleichzeitig.
  - 17, 20, 23 (Scan 48, 49, 50): Arme und Füße schnell und gleichzeitig.
  - 20 (Scan 49): Hidari-e Yori-ashi: beide Füße gleiten links herum.
  - 19, 22, 25 (Scan 49, 50, 51): Ren-zuki: die beiden Fauststöße schnell hintereinander.
  - 26, 32, 38 (Scan 51, 53, 56): Die Fußsohle zum Standknie ziehen, Knöchel und Knie des Standbeins fest gebeugt.
    Faust und Fuß ziehen langsam einen großen Kreis, ohne Unterbrechung, wenn der Fuß am Knie vorbeigeht.
  - 26 (Scan 51): Nach Karate-Do Kyohan trifft der Uraken die Hand des Gegners. Nach Best Karate: das hintere Bein vor
    einem Kekomi zur Brust ziehen und beim Aufsetzen Uraken Jodan.
  - 27, 33 (Scan 52, 54): Oberkörper und Faust bleiben unverändert; der Fuß bewegt sich leise und langsam.
  - 27 (Scan 52): Die Faust ist gegriffen, die Bewegung folgt dem Zug des Gegners (nach Karate-Do Kyohan).
  - 28 (Scan 52): Gegen die rechte Hand des Gegners treten und zugleich den linken Arm aus dem Griff lösen (nach
    Karate-Do Kyohan).
  - 31, 37 (Scan 53, 55): Age-uke: das Handgelenk etwa eine Faust vor der Stirn, der Unterarm parallel zur Stirn und
    leicht schräg.
  - 39 (Scan 56): In die linke Handfläche treten, ohne dass sich die linke Hand bewegt.
  - 39, 40 (Scan 56, 57): Schnell und fließend, Hände und Füße enden zugleich. Der Stoß trifft genau dort, wo vorher
    die linke Faust war (nach Karate-Do Kyohan).
  - 41 (Scan 57): Neko-ashi-dachi: die rechte Sohle bleibt fest am Boden, rechtes Knie und Knöchel beugen, die Hüfte
    kommt über die rechte Ferse, die Oberschenkelinnenseiten spannen. Hände und Füße zusammen, langsam und kraftvoll.
  - 41 (Scan 57): Teisho Awase-uke: beide Handgelenke kräftig nach außen gebeugt, die Finger leicht gekrümmt, die Arme
    gestreckt – das tretende Bein am unteren Schienbein abfangen.
<!-- /buch -->

<!-- ablauf:hangetsu -->
| Nr | Stand | Technik | Fußarbeit | Richtung | Scan-S. |
|---|---|---|---|---|---|
| 1 | Hidari Ashi-mae Hangetsu-dachi | Hidari Chudan Uchi-uke (Halbmondschritt, Einatmen) | Rechtes Bein trägt und dreht nach innen, linker Fuß gleitet im Halbmond (Bogen von innen nach außen) nach vorne – Einatmen | vorne | 41 |
| 2 | Hidari Ashi-mae Hangetsu-dachi | Migi Chudan Gyaku-zuki (Ausatmen) | Stand bleibt – Ausatmen | vorne | 42 |
| 3 | Migi Ashi-mae Hangetsu-dachi | Migi Chudan Uchi-uke (Halbmondschritt) | Linkes Bein trägt und dreht nach innen, rechter Fuß gleitet im Halbmond nach vorne | vorne | 42 |
| 4 | Migi Ashi-mae Hangetsu-dachi | Hidari Chudan Gyaku-zuki | Stand bleibt | vorne | 43 |
| 5 | Hidari Ashi-mae Hangetsu-dachi | Hidari Chudan Uchi-uke (Halbmondschritt) | Rechtes Bein trägt und dreht nach innen, linker Fuß gleitet im Halbmond nach vorne | vorne | 43 |
| 6 | Hidari Ashi-mae Hangetsu-dachi | Migi Chudan Gyaku-zuki | Stand bleibt | vorne | 44 |
| 7 | Hidari Ashi-mae Hangetsu-dachi | Ryo-jishi-ippon-ken Ryo-chichi-shita (Fäuste unter die Brust zurückziehen) – langsam | Langsam: Stand bleibt | vorne | 44 |
| 8 | Hidari Ashi-mae Hangetsu-dachi | Ryo-jishi-ippon-ken Chudan Morote-zuki – langsam | Langsam: Stand bleibt | vorne | 44 |
| 9 | Hidari Ashi-mae Hangetsu-dachi | Kaisho Yama-gamae – langsam | Langsam: Stand bleibt | vorne | 45 |
| 10 | Hidari Ashi-mae Hangetsu-dachi | Ryote Ryogawa Gedan-kakiwake – langsam | Langsam: Stand bleibt | vorne | 45 |
| 11 | Hidari Ashi-mae Hangetsu-dachi | Migi Chudan Uchi-uke + Hidari Gedan-uke (Wendung nach hinten (Ura-shomen), Zeigefinger gestreckt) – **Kiai** | Linkes Bein trägt, rechter Fuß gleitet am linken vorbei nach vorne, Wendung links herum nach hinten (Ura-shomen) – Kiai | Start, Wendung ½ links herum | 45 |
| 12 | Hidari Ashi-mae Hangetsu-dachi | Usho Tsukami (Koko (Hand in C-Form)) – langsam | Langsam: Stand bleibt | Start | 46 |
| 13 | Migi Ashi-mae Hangetsu-dachi | Hidari Chudan Uchi-uke + Migi Gedan-uke (Halbmondschritt) | Linkes Bein trägt und dreht nach innen, rechter Fuß gleitet im Halbmond nach vorne | Start | 46 |
| 14 | Migi Ashi-mae Hangetsu-dachi | Sasho Tsukami (Koko (Hand in C-Form)) – langsam | Langsam: Stand bleibt | Start | 47 |
| 15 | Hidari Ashi-mae Hangetsu-dachi | Migi Chudan Uchi-uke + Hidari Gedan-uke (Halbmondschritt) | Rechtes Bein trägt und dreht nach innen, linker Fuß gleitet im Halbmond nach vorne | Start | 47 |
| 16 | Hidari Ashi-mae Hangetsu-dachi | Usho Tsukami (Koko (Hand in C-Form)) – langsam | Langsam: Stand bleibt | Start | 48 |
| 17 | Migi Ashi-mae Hangetsu-dachi | Migi Chudan Uchi-uke (Halbmondschritt nach rechts) | Linkes Bein trägt und dreht, rechter Fuß gleitet im Halbmond nach rechts – Viertelwendung rechts herum | links, Wendung ¼ rechts herum | 48 |
| 18 | Migi Ashi-mae Hangetsu-dachi | Hidari Chudan Gyaku-zuki – fließend weiter | Stand bleibt | links | 48 |
| 19 | Migi Ashi-mae Hangetsu-dachi | Uken Chudan-zuki (Saken Hidari Koshi) (Ren-zuki) | Stand bleibt | links | 49 |
| 20 | Hidari Ashi-mae Hangetsu-dachi | Hidari Chudan Uchi-uke (Hidari-e Yori-ashi) | Hidari-e Yori-ashi: Wendung links herum, beide Füße gleiten nach rechts (in Blickrichtung) | rechts, Wendung ½ links herum | 49 |
| 21 | Hidari Ashi-mae Hangetsu-dachi | Migi Chudan Gyaku-zuki – fließend weiter | Stand bleibt | rechts | 49 |
| 22 | Hidari Ashi-mae Hangetsu-dachi | Saken Chudan-zuki (Uken Migi Koshi) (Ren-zuki) | Stand bleibt | rechts | 50 |
| 23 | Migi Ashi-mae Hangetsu-dachi | Migi Chudan Uchi-uke (Beide Füße gleiten, rechter Fuß im Halbmond Richtung Ura-shomen) | Beide Füße gleiten etwas nach rechts Richtung Ura-shomen, der rechte führt im Halbmond – Viertelwendung rechts herum | Start, Wendung ¼ rechts herum | 50 |
| 24 | Migi Ashi-mae Hangetsu-dachi | Hidari Chudan Gyaku-zuki – fließend weiter | Stand bleibt | Start | 50 |
| 25 | Migi Ashi-mae Hangetsu-dachi | Uken Chudan-zuki (Saken Hidari Koshi) (Ren-zuki) | Stand bleibt | Start | 51 |
| 26 | Migi Kokutsu-dachi | Hidari Uraken Tate-mawashi-uchi (Uken Migi Koshi) (Blick nach vorne (Shomen), Fuß und Faust im großen Kreis) – langsam | Langsam: Rechter Fuß bleibt und dreht, Blick nach vorne (Shomen) – linker Fuß kommt ans rechte Knie und landet im großen Kreis vorne | vorne, Wendung ½ links herum | 51 |
| 27 | Migi Ashi-mae Kosa | Rechter Fuß kreuzt leise vor dem linken – langsam | Langsam und leise: Linkes Bein trägt, rechter Fuß kreuzt vor dem linken nach vorne | vorne | 52 |
| 28 | Migi Ashi-dachi | Hidari Chudan Mae-geri-keage (Saken Migi Kata) | Gewicht aufs rechte Bein, linker Fuß tritt Mae-geri und zieht zurück | vorne | 52 |
| 29 | Hidari Ashi-mae Hangetsu-dachi | Saken Gedan-zuki | Rechtes Bein trägt, linker Fuß setzt nach dem Tritt vorne auf | vorne | 53 |
| 30 | Hidari Ashi-mae Hangetsu-dachi | Migi Chudan Gyaku-zuki | Stand bleibt | vorne | 53 |
| 31 | Hidari Ashi-mae Hangetsu-dachi | Hidari Jodan Age-uke (Hanmi) | Stand bleibt – Hüfte in Hanmi | vorne | 53 |
| 32 | Hidari Kokutsu-dachi | Migi Uraken Tate-mawashi-uchi (Saken Hidari Koshi) (Blick nach hinten (Ura-shomen), Fuß und Faust im großen Kreis) – langsam | Langsam: Linker Fuß bleibt und dreht, Blick nach hinten (Ura-shomen) – rechter Fuß kommt ans linke Knie und landet im großen Kreis hinten | Start, Wendung ½ rechts herum | 53 |
| 33 | Hidari Ashi-mae Kosa | Linker Fuß kreuzt leise vor dem rechten – langsam | Langsam und leise: Rechtes Bein trägt, linker Fuß kreuzt vor dem rechten nach vorne | Start | 54 |
| 34 | Hidari Ashi-dachi | Migi Chudan Mae-geri-keage (Uken Hidari Kata) | Gewicht aufs linke Bein, rechter Fuß tritt Mae-geri und zieht zurück | Start | 54 |
| 35 | Migi Ashi-mae Hangetsu-dachi | Uken Gedan-zuki | Linkes Bein trägt, rechter Fuß setzt nach dem Tritt vorne auf | Start | 55 |
| 36 | Migi Ashi-mae Hangetsu-dachi | Hidari Chudan Gyaku-zuki | Stand bleibt | Start | 55 |
| 37 | Migi Ashi-mae Hangetsu-dachi | Migi Jodan Age-uke (Hanmi) | Stand bleibt – Hüfte in Hanmi | Start | 55 |
| 38 | Migi Kokutsu-dachi | Hidari Uraken Tate-mawashi-uchi (Uken Migi Koshi) (Blick nach vorne (Shomen), Fuß und Faust im großen Kreis) – langsam | Langsam: Rechter Fuß bleibt und dreht, Blick nach vorne (Shomen) – linker Fuß kommt ans rechte Knie und landet im großen Kreis vorne | vorne, Wendung ½ links herum | 56 |
| 39 | Hidari Ashi-dachi | Sasho-ni Migi Chudan Mikazuki-geri (im Buch: Mikazuki-geri Sasho-ate) – fließend weiter | Gewicht aufs linke Bein, Hüfte dreht links herum, rechter Fuß tritt Mikazuki-geri in die linke Hand | vorne | 56 |
| 40 | Hidari Ashi-mae Hangetsu-dachi | Uken Chudan-zuki (Saken Hidari Koshi) – **Kiai** | Linker Fuß bleibt, rechter Fuß setzt nach dem Tritt hinten auf – Kiai | vorne | 57 |
| 41 | Hidari Ashi-mae Neko-ashi-dachi | Ryo-teisho Gedan Awase-uke – langsam | Langsam: Rechter Fuß gleitet etwas zurück, linker Fuß zieht heran – Neko-ashi-dachi | vorne | 57 |
<!-- /ablauf -->
