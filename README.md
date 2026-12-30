# BASSCORE

Lokaler Audioplayer mit fünf EQ-Bändern, Bass-Boost, A/B-Vergleich und Stereo-WAV-Export.

[**BASSCORE.exe für Windows x64 herunterladen**](https://github.com/meikpaulquakenbrueck-lab/basscore/releases/latest/download/BASSCORE.exe) · [Release und SHA-256-Prüfsumme](https://github.com/meikpaulquakenbrueck-lab/basscore/releases/latest)

## Start

Lade die EXE aus dem Release und öffne sie per Doppelklick. Die portable App öffnet ein lokales Fenster im Standardbrowser. Empfohlen sind Windows 11 und ein aktueller Edge oder Chrome. Ein Konto und eine Installation sind nicht erforderlich.

## Einen Mix einstellen

1. Wähle eine eigene Audiodatei. Starte die Wiedergabe mit niedriger Lautstärke.
2. Probiere „Tiefe“ oder „Stimme“ und passe die Frequenzbänder an. „Original hören“ umgeht Equalizer und Kompressor zum direkten Vergleich.
3. Setze bei starker Anhebung die Übersteuerungsreserve. Ein Kompressor fängt zusätzliche Spitzen ab. Bei Verzerrungen den Vorpegel weiter senken.
4. „WAV exportieren“ rendert die Datei mit den aktuellen EQ-Werten als Stereo-PCM mit 44,1 kHz und 16 Bit. Das Limit liegt bei 96 MiB und sechs Minuten.

Zusätzlich lässt sich in unterstützten Browsern der Ton eines anderen Tabs live bearbeiten. Wähle nur den gewünschten Tab und aktiviere die Audiofreigabe. Der Browser fragt auch nach der Bildfreigabe. Die App verarbeitet ausschließlich den Ton und exportiert nur geöffnete Dateien. Die Windows-Audiotreiber und andere Programme bleiben unverändert.

## Kurzer Funktionstest

Öffne eine kurze Audiodatei, schalte zwischen „Neutral“ und „Tiefe“ um und vergleiche mit dem Original. Öffne anschließend die exportierte WAV erneut.

## Betrieb und Datenschutz

Der Prozess lauscht nur auf `127.0.0.1` an einem zufälligen Port. Die lokale Adresse gilt für diesen Start. Die Oberfläche benötigt keine externen Skripte oder Telemetriedienste. Mit **Beenden** schließt du die App. Nach dem Schließen des Tabs endet der Prozess nach etwa vier Minuten ohne Kontakt.

Die EXE ist nicht digital signiert. Vergleiche bei Bedarf die Ausgabe von `Get-FileHash .\BASSCORE.exe -Algorithm SHA256` mit der Prüfsumme im Release.

## Selbst bauen

Go ab 1.23 genügt für den Build. Für die JavaScript-Tests wird zusätzlich Node.js ab 20 benötigt. Im Projektordner unter Windows PowerShell ausführen.

```powershell
go test ./...
node --test
$env:GOOS = "windows"
$env:GOARCH = "amd64"
$env:CGO_ENABLED = "0"
go build -buildvcs=false -trimpath -ldflags "-s -w -H=windowsgui" -o BASSCORE.exe .
```

Der Quellcode für die Oberfläche steht in [web](web/). Der Go-Server bettet diese Dateien direkt in die EXE ein. Mit `go run . -no-browser` kannst du die lokale Adresse für die Entwicklung im Terminal ausgeben.
