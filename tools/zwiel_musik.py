# Zwiel – Musik. Eine Quelle für beides:
#   1) js/zwiel_score.js  – Notendaten für die prozedurale Wiedergabe im Spiel (Rückfall, falls keine Aufnahme da ist)
#   2) assets/zwiel/zwiel_loop.musicxml – dieselbe Partitur für MuseScore; mit --export wird daraus assets/zwiel/zwiel_loop.ogg
# Aufruf:  py tools/zwiel_musik.py            (nur Dateien schreiben)
#          py tools/zwiel_musik.py --export   (zusätzlich MuseScore 4 rendern lassen)
#
# Satz: 5/4, Viertel = 56. Zwölf Takte (~64 s), dann von vorn. Harmonik: Akkorde in Terzverwandtschaft und ein Tritonus-Schritt
# (E → C → As → f → Des → A → F → H7sus → E → gis → C → B → E): schön, schwebend, nie ganz aufgelöst – leicht unheimlich, nicht düster.
# Stimmen: Streicherfläche, Kontrabass (lang), Harfe (Zupfer auf 1 und 4), Celesta (Arpeggio 3+2 Achtel), Vibraphon (Melodie).
import json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BPM, BEATS = 56, 5

# Takt: (Fläche, Bass, Name)
BARS = [
    ([52, 59, 63, 66, 68], 40, 'Emaj9'),
    ([48, 55, 59, 64, 66], 36, 'Cmaj7#11'),
    ([56, 60, 63, 67, 70], 44, 'Asmaj9'),
    ([53, 56, 60, 63, 67], 41, 'fm9'),
    ([49, 56, 60, 65, 67], 37, 'Desmaj7#11'),
    ([57, 59, 64, 69, 71], 45, 'Asus2'),
    ([53, 57, 60, 64, 67], 41, 'Fmaj9'),
    ([47, 52, 54, 57, 61], 35, 'H7sus4(9)'),
    ([52, 56, 59, 63, 66], 40, 'Emaj9'),
    ([56, 59, 63, 66, 70], 44, 'gism9'),
    ([48, 55, 59, 64, 66], 36, 'Cmaj7#11'),
    ([46, 53, 57, 62, 64], 34, 'Bmaj7#11'),
]
# Melodie (Vibraphon): je Takt Liste (Schlag, Tonhöhe, Dauer in Schlägen)
MEL = [
    [],
    [(1, 71, 2), (3, 78, 2)],
    [(0, 79, 3), (3, 75, 2)],
    [(0, 72, 4.5)],
    [(1, 77, 1.5), (2.5, 79, 1), (3.5, 80, 1.5)],
    [(0, 76, 4)],
    [(1, 84, 1), (2, 83, 1), (3, 81, 2)],
    [(0, 78, 2), (2, 76, 3)],
    [],
    [(1, 75, 1.5), (2.5, 71, 2.5)],
    [(0, 78, 3), (3, 79, 2)],
    [(0, 81, 2), (2, 76, 3)],
]
# Celesta-Arpeggio: 10 Achtel je Takt in 3+2+3+2, Index in die oberen Akkordtöne (None = Pause). Zwei Muster im Wechsel.
ARP = [[0, 2, 4, 3, 1, 2, 4, None, 3, 1], [4, 2, 3, 0, None, 1, 3, 4, 2, None]]

def arp_notes(bar):
    pad = BARS[bar][0]; up = sorted(set(p + 12 for p in pad) | set(p + 24 for p in pad[2:]))[:6]
    pat = ARP[bar % 2]; out = []
    for i, k in enumerate(pat):
        if k is None or (bar in (0, 8) and i < 2): continue
        out.append((i * 0.5, up[k % len(up)], 0.5))
    return out

def harp_notes(bar):
    pad, bass, _ = BARS[bar]; r = bass + 12
    return [(0, r, 1), (0.5, r + 7, 1), (1, pad[1], 1.5), (3, r + 12, 1), (3.5, pad[2], 1.5)]

SCORE = {
    'bpm': BPM, 'beats': BEATS,
    'bars': [{'pad': p, 'bass': b, 'name': n, 'mel': MEL[i], 'arp': arp_notes(i), 'harp': harp_notes(i)} for i, (p, b, n) in enumerate(BARS)],
}

def write_js():
    p = os.path.join(ROOT, 'js', 'zwiel_score.js')
    with open(p, 'w', encoding='utf-8', newline='\n') as f:
        f.write('// Zwiel-Musik als Notendaten (erzeugt von tools/zwiel_musik.py – dort ändern, nicht hier). Schläge in Vierteln, Tonhöhen als MIDI.\n')
        f.write('export const ZSCORE = ' + json.dumps(SCORE, ensure_ascii=False, separators=(',', ':')) + ';\n')
    return p

# ---------------------------------------------------------------- MusicXML
STEP = ['C', 'C', 'D', 'D', 'E', 'F', 'F', 'G', 'G', 'A', 'A', 'B']
ALT = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0]
DIV = 4  # Teilung je Viertel
TYPES = {1: ('16th', 0), 2: ('eighth', 0), 3: ('eighth', 1), 4: ('quarter', 0), 6: ('quarter', 1), 8: ('half', 0), 12: ('half', 1), 16: ('whole', 0)}

def split(d):
    out = []
    for v in (16, 12, 8, 6, 4, 3, 2, 1):
        while d >= v: out.append(v); d -= v
    return out

def pitch_xml(m):
    s = STEP[m % 12]; a = ALT[m % 12]; o = m // 12 - 1
    return f'<pitch><step>{s}</step>' + (f'<alter>{a}</alter>' if a else '') + f'<octave>{o}</octave></pitch>'

def measure_xml(events, total):
    """events: Liste (start16, dur16, [pitches]) ohne Überlappung → Noten/Pausen mit Haltebögen."""
    x = []; t = 0
    for st, du, ps in sorted(events):
        if st > t:
            for v in split(st - t): ty, dot = TYPES[v]; x.append(f'<note><rest/><duration>{v}</duration><type>{ty}</type>' + ('<dot/>' if dot else '') + '</note>')
            t = st
        du = min(du, total - st)
        parts = split(du)
        for pi, v in enumerate(parts):
            ty, dot = TYPES[v]
            for ci, p in enumerate(ps):
                tie = ''
                if len(parts) > 1:
                    if pi > 0: tie += '<tie type="stop"/>'
                    if pi < len(parts) - 1: tie += '<tie type="start"/>'
                nt = ''
                if len(parts) > 1:
                    nt = '<notations>' + ('<tied type="stop"/>' if pi > 0 else '') + ('<tied type="start"/>' if pi < len(parts) - 1 else '') + '</notations>'
                x.append('<note>' + ('<chord/>' if ci else '') + pitch_xml(p) + f'<duration>{v}</duration>{tie}<type>{ty}</type>' + ('<dot/>' if dot else '') + nt + '</note>')
        t = st + du
    if t < total:
        for v in split(total - t): ty, dot = TYPES[v]; x.append(f'<note><rest/><duration>{v}</duration><type>{ty}</type>' + ('<dot/>' if dot else '') + '</note>')
    return ''.join(x)

PARTS = [
    ('P1', 'Vibraphon', 'pitched-percussion.vibraphone', 12, 'mel', 'G', 70),
    ('P2', 'Celesta', 'keyboard.celesta', 9, 'arp', 'G', 55),
    ('P3', 'Harfe', 'pluck.harp', 47, 'harp', 'F', 60),
    ('P4', 'Streicher', 'strings.group', 49, 'pad', 'G', 38),
    ('P5', 'Kontrabass', 'strings.contrabass', 44, 'bass', 'F', 45),
]

def part_events(kind, bar):
    b = SCORE['bars'][bar]; total = BEATS * DIV
    if kind == 'pad': return [(0, total, b['pad'])]
    if kind == 'bass': return [(0, total, [b['bass']])]
    evs = []; last = -1
    for st, p, du in sorted(b[kind]):
        s16 = int(round(st * DIV)); d16 = int(round(du * DIV))
        if s16 < last: continue
        # Folgeton darf nicht überlappen
        nxt = [int(round(q[0] * DIV)) for q in b[kind] if int(round(q[0] * DIV)) > s16]
        if nxt: d16 = min(d16, min(nxt) - s16)
        d16 = min(d16, total - s16)
        if d16 <= 0: continue
        if evs and evs[-1][0] == s16: evs[-1][2].append(p); continue
        evs.append((s16, d16, [p])); last = s16 + d16
    return evs

def write_xml():
    os.makedirs(os.path.join(ROOT, 'assets', 'zwiel'), exist_ok=True)
    p = os.path.join(ROOT, 'assets', 'zwiel', 'zwiel_loop.musicxml')
    L = ['<?xml version="1.0" encoding="UTF-8"?>',
         '<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 3.1 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">',
         '<score-partwise version="3.1"><work><work-title>Zwiel</work-title></work><identification><creator type="composer">BlockCraft</creator></identification><part-list>']
    for ch, (pid, name, snd, prog, kind, clef, vol) in enumerate(PARTS):
        L.append(f'<score-part id="{pid}"><part-name>{name}</part-name><score-instrument id="{pid}-I1"><instrument-name>{name}</instrument-name><instrument-sound>{snd}</instrument-sound></score-instrument>'
                 f'<midi-instrument id="{pid}-I1"><midi-channel>{ch + 1}</midi-channel><midi-program>{prog + 1}</midi-program><volume>{vol}</volume></midi-instrument></score-part>')
    L.append('</part-list>')
    for pid, name, snd, prog, kind, clef, vol in PARTS:
        L.append(f'<part id="{pid}">')
        for bi in range(len(SCORE['bars'])):
            L.append(f'<measure number="{bi + 1}">')
            if bi == 0:
                cl = '<clef><sign>G</sign><line>2</line></clef>' if clef == 'G' else '<clef><sign>F</sign><line>4</line></clef>'
                L.append(f'<attributes><divisions>{DIV}</divisions><key><fifths>4</fifths></key><time><beats>5</beats><beat-type>4</beat-type></time>{cl}</attributes>')
                if pid == 'P1': L.append(f'<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>{BPM}</per-minute></metronome></direction-type><sound tempo="{BPM}"/></direction>')
                dyn = 'pp' if kind in ('pad', 'bass', 'harp') else 'p'
                L.append(f'<direction placement="below"><direction-type><dynamics><{dyn}/></dynamics></direction-type></direction>')
            L.append(measure_xml(part_events(kind, bi), BEATS * DIV))
            L.append('</measure>')
        L.append('</part>')
    L.append('</score-partwise>')
    with open(p, 'w', encoding='utf-8', newline='\n') as f: f.write('\n'.join(L))
    return p

if __name__ == '__main__':
    print(write_js()); x = write_xml(); print(x)
    if '--export' in sys.argv:
        exe = r'C:\Program Files\MuseScore 4\bin\MuseScore4.exe'
        out = os.path.join(ROOT, 'assets', 'zwiel', 'zwiel_loop.ogg')
        r = subprocess.run([exe, '-o', out, x], capture_output=True, text=True, timeout=600)
        print('MuseScore:', r.returncode, (r.stderr or '')[-800:])
        print('ogg:', os.path.exists(out) and os.path.getsize(out))
