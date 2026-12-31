# Mitmachen

Schön, dass du helfen möchtest. Geh bitte freundlich mit den anderen um, das ist ein Freizeitprojekt.

## Etwas melden

Nutze die [Vorlagen](https://github.com/Kitoja/routen-topfahrt/issues/new/choose). Alles dort ist öffentlich: Schreib keine Privatadresse hinein und achte bei Bildschirmfotos darauf, dass dein Zuhause nicht zu sehen ist.

## Etwas ändern

1. Erstelle einen Fork und darin einen Branch.
2. Ändere, was du ändern möchtest, möglichst nur eine Sache auf einmal.
3. Öffne `www/index.html` im Browser und probiere es aus, auch in Handybreite.
4. Stell einen Pull Request und beschreibe kurz, was sich ändert und was du geprüft hast.

Für die Oberfläche brauchst du kein Android-Werkzeug. Bei einer größeren Änderung frag am besten vorher in einem Issue nach. Ob etwas übernommen wird, entscheidet Kitoja.

## Wo was liegt

| Datei | Inhalt |
| --- | --- |
| `www/daten.js` | Ziele, Öffnungszeiten, Aufenthaltszeiten, fertige Tagesrouten |
| `www/logik.js` | Strecken, Zeiten, Reihenfolge |
| `www/app.js` | Oberfläche |
| `www/kito.css`, `www/kito.js` | Farben, Bausteine, Symbole |
| `www/style.css` | Aufbau der Ansichten |
| `android/` | Hülle für Android: ein WebView, der `www/` anzeigt |

Bitte beachten:

- Kein Framework und keine Bibliotheken von außen. Die App soll klein bleiben und offline laufen.
- Texte auf Deutsch, mit du, kurz und verständlich.
- Name und Ort eines Ziels nur ändern, wenn es nötig ist. Daran hängen die Haken bei „Besucht“.
- Bei Öffnungszeiten bitte die Quelle nennen, am besten die Webseite des Ziels.

## Selbst bauen

Du brauchst `zip`, JDK 21 und das Android SDK mit `build-tools;35.0.0` und `platforms;android-34`. Setze `JAVA_HOME` und `ANDROID_HOME`, dann:

```
./build_apk.sh
```

Die APK liegt danach unter `build/Routen.Topfahrt.apk`. Sie ist mit deinem eigenen Test-Schlüssel unterschrieben und lässt sich deshalb nicht über die veröffentlichte App installieren. Die musst du vorher deinstallieren, dabei gehen Zuhause, Route und Haken verloren.

## Lizenz deiner Beiträge

Mit einem Pull Request stellst du deinen Beitrag unter die [GPL, Version 3](LICENSE), wie der übrige Code.
