# Prüfstand Story: Bericht aus tools/pruefstand/story_*.json → docs/PRUEFSTAND_STORY.md (Tabelle Quest × Welt)
# Aufruf aus dem Ordner blockcraft_0.8:  powershell -File blockcraft2d\tools\pruefstand_bericht.ps1
param([string]$Dir = "$PSScriptRoot\pruefstand", [string]$Out = "$PSScriptRoot\..\docs\PRUEFSTAND_STORY.md")
$worlds = Get-ChildItem $Dir -Filter 'story_*.json' | Sort-Object LastWriteTime | ForEach-Object { Get-Content -Raw -Encoding UTF8 $_.FullName | ConvertFrom-Json }
if (-not $worlds) { "keine Ergebnisse"; exit }
$ids = @(); foreach ($W in $worlds) { foreach ($r in $W.q) { if ($ids -notcontains $r.id) { $ids += $r.id } } }
function Cell($r) {
  if (-not $r) { return ' ' }
  if ($r.st -ne 'ok') { return '✗' }
  if ($r.errs) { return 'E' }
  if ($r.walk -match 'NICHT') { return '⛔' }
  if ($r.walk -match 'nur mit') { return '⛏' }
  return '✓'
}
$L = New-Object System.Collections.Generic.List[string]
$L.Add('# Prüfstand Story – Ergebnis')
$L.Add('')
$L.Add("Stand $(Get-Date -Format 'dd.MM.yyyy HH:mm'). $($worlds.Count) Welten, je Welt alle Quests vom Prolog bis zum Ende des Nachspiels (ohne die offenen Sammelziele e1–e5). Werkzeug: ``tools/pruefstand_story.js``.")
$L.Add('')
$L.Add('**Zeichen:** ✓ läuft · ✗ hängt (Quest wurde erzwungen, damit der Rest geprüft werden konnte) · E Konsolenfehler · ⛏ Ziel nur erreichbar, wenn man Bäume/Felsen abbaut · ⛔ Ziel zu Fuß nicht erreichbar')
$L.Add('')
$L.Add('**Was der Prüfstand abkürzt:** Gegner fallen sofort, die Gruppe wird geheilt, Sammel- und Herstellziele werden geschenkt, Rätsel nach einer Weile als gelöst markiert, die Rückblenden (in jeder Welt gleich) werden übersprungen, die Uhrzeit wird vorgedreht. Geprüft wird also: Wird der Ort gefunden, zeigt der Pfeil hin, kommt man zu Fuß hin, startet die Szene, geht die Geschichte weiter, gibt es Fehler.')
$L.Add('')
$L.Add('## Übersicht je Welt')
$L.Add('')
$L.Add('| Welt | läuft | hängt | Fehler | nur mit Abbauen | nicht erreichbar | Dauer |')
$L.Add('|---|---|---|---|---|---|---|')
foreach ($W in $worlds) {
  $ok = @($W.q | Where-Object st -eq 'ok').Count; $bad = @($W.q | Where-Object st -ne 'ok').Count
  $e = @($W.q | Where-Object { $_.errs }).Count; $m = @($W.q | Where-Object { $_.walk -match 'nur mit' }).Count; $n = @($W.q | Where-Object { $_.walk -match 'NICHT' }).Count
  $L.Add("| $($W.seed) | $ok/$($W.q.Count) | $bad | $e | $m | $n | $([math]::Round($W.ms/60000,1)) min |")
}
$L.Add('')
$L.Add('## Tabelle Quest × Welt')
$L.Add('')
$L.Add('| Quest | ' + (($worlds | ForEach-Object { $_.seed }) -join ' | ') + ' |')
$L.Add('|---|' + (($worlds | ForEach-Object { '---' }) -join '|') + '|')
foreach ($id in $ids) {
  $cells = foreach ($W in $worlds) { Cell ($W.q | Where-Object id -eq $id | Select-Object -First 1) }
  $L.Add("| $id | " + ($cells -join ' | ') + ' |')
}
$L.Add('')
$L.Add('## Einzelheiten zu allem, was nicht ✓ ist')
$L.Add('')
foreach ($W in $worlds) {
  $rows = $W.q | Where-Object { $_.st -ne 'ok' -or $_.errs -or $_.walk -match 'NICHT|nur mit' }
  if (-not $rows) { continue }
  $L.Add("### Welt $($W.seed)")
  foreach ($r in $rows) {
    $t = "- **$($r.id)** – $($r.st)"; if ($r.tg) { $t += ", Ziel: $($r.tg)" }; $t += ", Weg: $($r.walk)"
    if ($r.wo) { $t += ", stand zuletzt bei $($r.wo)" }; if ($r.hint) { $t += ", Hinweis: '" + $r.hint + "'" }; if ($r.note) { $t += ", Abkürzungen: $($r.note -join ', ')" }
    if ($r.errT) { $t += ", Fehler: ``$(($r.errT -join ' / ').Replace('|','/'))``" }
    $L.Add($t)
  }
  $L.Add('')
}
$L | Set-Content -Encoding utf8 $Out
"Bericht: $Out ($($worlds.Count) Welten)"
