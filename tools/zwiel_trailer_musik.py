# Trailer-Musik „Zwiel“ (mystisch, abstrakt, dann episch) – Partitur als MusicXML, gerendert mit MuseScore 4
#   py tools/zwiel_trailer_musik.py            → trailer/zwiel_trailer_musik.musicxml
#   py tools/zwiel_trailer_musik.py --export   → zusätzlich trailer/zwiel_trailer_musik.wav und .mid
# (Nicht verwechseln mit tools/zwiel_musik.py – das ist die Zwiel-Musik im Spiel.)
#
# 4/4, Viertel = 72 → ein Takt = 3,333 s = 100 Bilder bei 30 fps. 22 Takte ≈ 73 s (+ Nachhall).
#   A  1–4   Tag: C-Dur, Flöte mit schlichtem Hirtenthema, Harfe, Streicher (p)            C – Am – F – G
#   B  5–7   Nacht: a-Moll, Violinen leise, Celesta-Sterne                                  Am – F – E
#   C  8     „Doch dann …“: alles hält an, nur ein hoher Ton; die Celesta steigt in Ganztönen (fremd)
#   D  9–12  Zwiel erwacht: Orgelpunkt C, schwebende Klänge über C (lydisch, D/C, As/C, B/C), Chor, Flöte mit dem
#            verfremdeten Tagesthema, Bratschen flirren, Harfe läuft in Ganztönen hinauf
#   E 13–18  Aufbau: Achtel-Ostinato, Zwiel-Motiv in den Hörnern (mit der Fis-Färbung), Pauke, Chor  Am – F – C – G – As – B
#   F 19–20  Titelschlag „Zwiel“ in C-Dur (ff), dann lydisches Schimmern
#   G 21–22  Schlussakzent tief, Ausklang auf dem offenen Zwiel-Klang C–Fis–H
import os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTD = os.path.join(ROOT, 'trailer')
NAME = 'zwiel_trailer_musik'
BPM, DIV = 72, 4
BAR = 16
NBARS = 22
s16, e, q, dq, h, dh, w = 1, 2, 4, 6, 8, 12, 16

def n(name):
    st = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}[name[0]]; i = 1
    while i < len(name) and name[i] in '#b': st += 1 if name[i] == '#' else -1; i += 1
    return st + 12 * (int(name[i:]) + 1)
N = lambda *xs: [n(x) for x in xs]

CH = {  # Grundton, Dreiklang (mittlere Lage)
    'C': ('C', 'C4 E4 G4'), 'Am': ('A', 'C4 E4 A4'), 'F': ('F', 'C4 F4 A4'), 'G': ('G', 'D4 G4 B4'), 'E': ('E', 'E4 G#4 B4'),
    'Ab': ('Ab', 'C4 Eb4 Ab4'), 'Bb': ('Bb', 'D4 F4 Bb4'),
}
PROG = {1: 'C', 2: 'Am', 3: 'F', 4: 'G', 5: 'Am', 6: 'F', 7: 'E', 13: 'Am', 14: 'F', 15: 'C', 16: 'G', 17: 'Ab', 18: 'Bb', 19: 'C', 20: 'C', 21: 'C'}
root = lambda b, o: n(CH[PROG[b]][0] + str(o))
tri = lambda b, sh=0: [n(x) + sh for x in CH[PROG[b]][1].split()]
ZW = {9: 'C4 E4 G4 B4 F#5', 10: 'C4 D4 F#4 A4', 11: 'C4 Eb4 Ab4', 12: 'C4 D4 F4 Bb4'}  # schwebende Klänge über dem Orgelpunkt C

P = {}
def put(part, b, evs): P.setdefault(part, {}).setdefault(b, []).extend(evs)
def line(part, b, notes):  # [(Start, Länge, 'Ton' oder 'Ton Ton')]
    put(part, b, [(st, du, N(*p.split())) for st, du, p in notes])

# --- A/B Tag und Nacht
DAY = {1: [(0, q, 'E5'), (4, q, 'G5'), (8, q, 'A5'), (12, q, 'G5')], 2: [(0, dq, 'E5'), (6, e, 'D5'), (8, h, 'C5')],
       3: [(0, q, 'A4'), (4, q, 'C5'), (8, q, 'F5'), (12, q, 'E5')], 4: [(0, dh, 'D5'), (12, q, 'G4')]}
NIGHT = {5: [(0, q, 'E5'), (4, q, 'C5'), (8, h, 'A4')], 6: [(0, q, 'F5'), (4, q, 'E5'), (8, h, 'C5')], 7: [(0, w, 'B4')]}
for b, ev in DAY.items(): line('fl', b, ev)
for b, ev in NIGHT.items(): line('vn', b, ev)
for b in range(1, 8):
    put('cb', b, [(0, w, [root(b, 2)])]); put('vc', b, [(0, h, [root(b, 3)]), (8, h, [tri(b, -12)[1]])])
    put('va', b, [(0, w, tri(b))])
    if b <= 4:  # Harfe: ruhige Achtel-Arpeggien
        t = [root(b, 3)] + tri(b) + [tri(b)[0] + 12]; put('hp', b, [(i * e, e, [t[k]]) for i, k in enumerate((0, 1, 2, 3, 4, 3, 2, 1))])
    else:      # Nacht: Celesta-Sterne
        t = tri(b, 12); put('ce', b, [(0, q, [t[2]]), (6, e, [t[1]]), (10, q, [t[2] + 12 - 12]), (14, e, [t[0]])])
# --- C „Doch dann …“
line('vn', 8, [(0, w, 'E6')])
line('ce', 8, [(4, e, 'C5'), (6, e, 'D5'), (8, e, 'E5'), (10, e, 'F#5'), (12, e, 'G#5'), (14, e, 'A#5')])
line('ch', 8, [(8, h, 'F#4')])
# --- D Zwiel erwacht
for b in range(9, 13):
    put('cb', b, [(0, w, N('C2'))]); put('vc', b, [(0, w, N('C3'))])
    put('ch', b, [(0, w, N(*ZW[b].split())[:4])])
    put('vn', b, [(0, w, N(*ZW[b].split())[1:3] if b > 9 else N('B4', 'F#5'))])
    if b >= 10: put('va', b, [(i, 1, [n('F#4') if i % 2 else n('G4')]) for i in range(16)])
line('ce', 9, [(0, e, 'C5'), (2, e, 'E5'), (4, e, 'F#5'), (6, e, 'B5'), (8, e, 'G5'), (10, e, 'F#5'), (12, q, 'E5')])
line('ce', 10, [(0, e, 'D5'), (2, e, 'F#5'), (4, e, 'A5'), (6, e, 'C6'), (8, q, 'F#5'), (12, q, 'D5')])
line('ce', 11, [(0, e, 'Eb5'), (2, e, 'Ab5'), (4, e, 'C6'), (6, e, 'Eb6'), (8, h, 'D6')])
line('fl', 10, [(0, q, 'G5'), (4, q, 'F#5'), (8, h, 'C6')])       # das Tagesthema, verfremdet
line('fl', 11, [(0, dq, 'Eb5'), (6, e, 'D5'), (8, h, 'C5')])
line('fl', 12, [(0, w, 'F#5')])
put('hp', 12, [(i, 1, [x]) for i, x in enumerate(N('C4', 'D4', 'E4', 'F#4', 'G#4', 'A#4', 'C5', 'D5', 'E5', 'F#5', 'G#5', 'A#5', 'C6', 'D6', 'E6', 'F#6'))])
line('ti', 12, [(8, s16, 'C3'), (9, s16, 'C3'), (10, s16, 'C3'), (11, s16, 'C3'), (12, s16, 'C3'), (13, s16, 'C3'), (14, s16, 'C3'), (15, s16, 'C3')])
# --- E Aufbau mit dem Zwiel-Motiv
MOTIF = {13: [(0, h, 'A3'), (8, q, 'E4'), (12, q, 'D4')], 14: [(0, h, 'C4'), (8, q, 'F4'), (12, q, 'E4')],
         15: [(0, h, 'G4'), (8, q, 'F#4'), (12, q, 'E4')], 16: [(0, w, 'D4')],
         17: [(0, h, 'Eb4'), (8, q, 'C4'), (12, q, 'Eb4')], 18: [(0, h, 'F4'), (8, q, 'D4'), (12, q, 'F4')]}
for b in range(13, 19):
    line('hn', b, MOTIF[b])
    if b >= 15: line('vn', b, [(st, du, ' '.join(f'{p[:-1]}{int(p[-1]) + 1}' for p in ps.split())) for st, du, ps in MOTIF[b]])  # Violinen eine Oktave höher dazu
    else: put('vn', b, [(i * e, e, [tri(b, 12)[k]]) for i, k in enumerate((0, 1, 2, 1, 0, 1, 2, 1))])
    put('va', b, [(i * e, e, [tri(b)[k]]) for i, k in enumerate((0, 2, 1, 2, 0, 2, 1, 2))])
    put('vc', b, [(i * e, e, [root(b, 3)]) for i in range(8)]); put('cb', b, [(i * q, q, [root(b, 2)]) for i in range(4)])
    put('ch', b, [(0, w, tri(b))])
    t = [root(b, 3)] + tri(b) + [tri(b)[0] + 12]; put('hp', b, [(i * e, e, [t[k]]) for i, k in enumerate((0, 1, 2, 3, 4, 3, 2, 1))])
    if b >= 15: put('tb', b, [(0, h, [root(b, 2), root(b, 3)]), (8, dq, [root(b, 2), root(b, 3)]), (14, e, [root(b, 2), root(b, 3)])])
    tim = n('C3') if PROG[b] in ('C', 'Am', 'F', 'Ab') else n('G2')
    put('ti', b, [(0, q, [tim]), (8, q, [tim])] if b < 17 else [(0, q, [tim]), (4, q, [tim]), (8, q, [tim]), (12, e, [tim]), (14, e, [tim])])
    if b >= 15: put('bd', b, [(0, q, [0]), (8, q, [0])] + ([(12, e, [0]), (14, e, [0])] if b == 18 else []))
for b in (13, 17): put('cy', b, [(0, h, [0])])
# --- F Titelschlag und Schimmern
line('hn', 19, [(0, w, 'C4 E4 G4')]); line('tb', 19, [(0, w, 'C2 C3')]); line('vn', 19, [(0, w, 'C5 E5 G5 C6')]); line('va', 19, [(0, w, 'G4 C5')])
line('vc', 19, [(0, w, 'C3')]); line('cb', 19, [(0, w, 'C2')]); line('ch', 19, [(0, w, 'C4 E4 G4 C5')]); line('fl', 19, [(0, w, 'G5')])
put('ti', 19, [(i, 1, N('C3')) for i in range(8)] + [(8, h, N('C3'))]); put('bd', 19, [(0, q, [0])]); put('cy', 19, [(0, h, [0])])
line('ch', 20, [(0, w, 'C4 G4 B4')]); line('vn', 20, [(0, w, 'B5 F#6')]); line('vc', 20, [(0, w, 'C3')]); line('cb', 20, [(0, w, 'C2')])
line('ce', 20, [(0, e, 'F#6'), (2, e, 'E6'), (4, e, 'D6'), (6, e, 'C6'), (8, e, 'B5'), (10, e, 'A5'), (12, q, 'F#5')])
# --- G Schlussakzent und Ausklang
line('ti', 21, [(0, q, 'C3')]); line('tb', 21, [(0, q, 'C2 C3')]); line('hn', 21, [(0, q, 'C3 G3')]); line('cb', 21, [(0, q, 'C2')]); line('vc', 21, [(0, q, 'C3')])
put('bd', 21, [(0, q, [0])]); put('cy', 21, [(0, h, [0])]); line('ch', 21, [(0, q, 'C4 G4 C5')])
line('ch', 22, [(0, w, 'C4 F#4 B4')]); line('vc', 22, [(0, w, 'C3')]); line('vn', 22, [(0, w, 'F#5')]); line('ce', 22, [(4, h, 'F#6')]); line('hp', 22, [(0, h, 'C3 G3 F#4 B4')])

DYN = {
    'fl': {1: 'mp', 10: 'pp', 19: 'ff'}, 'hp': {1: 'mp', 12: 'mf', 13: 'mf', 15: 'f', 22: 'p'}, 'ce': {5: 'p', 8: 'pp', 9: 'p', 20: 'mp', 22: 'pp'},
    'vn': {5: 'p', 8: 'pp', 9: 'pp', 13: 'mf', 15: 'f', 17: 'ff', 20: 'pp', 22: 'pp'}, 'va': {1: 'p', 5: 'pp', 10: 'pp', 13: 'mf', 15: 'f', 17: 'ff'},
    'vc': {1: 'p', 5: 'pp', 9: 'p', 13: 'mf', 15: 'f', 17: 'ff', 20: 'p', 21: 'ff', 22: 'pp'}, 'cb': {1: 'p', 5: 'pp', 9: 'p', 13: 'mf', 15: 'f', 17: 'ff', 20: 'p', 21: 'ff'},
    'ch': {8: 'pp', 10: 'p', 12: 'mf', 13: 'mf', 15: 'f', 17: 'ff', 20: 'pp', 21: 'ff', 22: 'pp'}, 'hn': {13: 'f', 15: 'f', 17: 'ff', 21: 'ff'},
    'tb': {15: 'f', 17: 'ff', 21: 'ff'}, 'ti': {12: 'p', 13: 'mf', 15: 'f', 17: 'ff', 21: 'ff'}, 'bd': {15: 'f', 17: 'ff'}, 'cy': {13: 'mf', 17: 'ff'},
}
# (Kennung, Name, MuseScore-Klang, MIDI-Programm, Schlüssel, Transposition, Schlagzeugton)
PARTS = [
    ('fl', 'Flöte', 'wind.flutes.flute', 73, 'G', None, None),
    ('hn', 'Horn in F', 'brass.french-horn', 60, 'G', (-4, -7), None),
    ('tb', 'Posaune', 'brass.trombone', 57, 'F', None, None),
    ('ti', 'Pauken', 'drum.timpani', 47, 'F', None, None),
    ('bd', 'Große Trommel', 'drum.bass-drum', 0, 'perc', None, 36),
    ('cy', 'Becken', 'metal.cymbal.crash', 0, 'perc', None, 49),
    ('ce', 'Celesta', 'keyboard.celesta', 8, 'G', None, None),
    ('hp', 'Harfe', 'pluck.harp', 46, 'G', None, None),
    ('ch', 'Chor', 'voice.choir', 52, 'G', None, None),
    ('vn', 'Violinen', 'strings.violins', 48, 'G', None, None),
    ('va', 'Bratschen', 'strings.violas', 48, 'C', None, None),
    ('vc', 'Violoncelli', 'strings.cellos', 48, 'F', None, None),
    ('cb', 'Kontrabässe', 'strings.contrabasses', 48, 'F', None, None),
]
STEP = ['C', 'C', 'D', 'E', 'E', 'F', 'F', 'G', 'A', 'A', 'B', 'B']
ALT = [0, 1, 0, -1, 0, 0, 1, 0, -1, 0, -1, 0]  # Cis, Es, Fis, As, B
SHARP8 = {8: ('G', 1), 10: ('A', 1)}         # Gis/Ais, wo es um E-Dur bzw. Ganztöne geht
TYPES = {1: ('16th', 0), 2: ('eighth', 0), 3: ('eighth', 1), 4: ('quarter', 0), 6: ('quarter', 1), 8: ('half', 0), 12: ('half', 1), 16: ('whole', 0)}
SHARP_BARS = {7, 8, 12}

def split(d):
    out = []
    for v in (16, 12, 8, 6, 4, 3, 2, 1):
        while d >= v: out.append(v); d -= v
    return out

def pitch_xml(m, b):
    pc, o = m % 12, m // 12 - 1
    if pc in SHARP8 and b in SHARP_BARS: s, a = SHARP8[pc]
    else: s, a = STEP[pc], ALT[pc]
    return f'<pitch><step>{s}</step>' + (f'<alter>{a}</alter>' if a else '') + f'<octave>{o}</octave></pitch>'

def measure_xml(events, perc, tr, b):
    x = []; t = 0
    rest = lambda v: (lambda ty, dot: f'<note><rest/><duration>{v}</duration><type>{ty}</type>' + ('<dot/>' if dot else '') + '</note>')(*TYPES[v])
    for st, du, ps in sorted(events):
        if st < t: continue
        if st > t: x += [rest(v) for v in split(st - t)]; t = st
        du = min(du, BAR - st); parts = split(du)
        for pi, v in enumerate(parts):
            ty, dot = TYPES[v]
            for ci, p in enumerate(ps):
                tie = nt = ''
                if len(parts) > 1:
                    if pi > 0: tie += '<tie type="stop"/>'
                    if pi < len(parts) - 1: tie += '<tie type="start"/>'
                    nt = '<notations>' + ('<tied type="stop"/>' if pi > 0 else '') + ('<tied type="start"/>' if pi < len(parts) - 1 else '') + '</notations>'
                head = '<unpitched><display-step>C</display-step><display-octave>5</display-octave></unpitched>' if perc else pitch_xml(p - tr, b)
                inst = f'<instrument id="{perc}-I1"/>' if perc else ''
                x.append('<note>' + ('<chord/>' if ci else '') + head + f'<duration>{v}</duration>{tie}{inst}<type>{ty}</type>' + ('<dot/>' if dot else '') + nt + '</note>')
        t = st + du
    if t < BAR: x += [rest(v) for v in split(BAR - t)]
    return ''.join(x)

def write_xml():
    os.makedirs(OUTD, exist_ok=True); p = os.path.join(OUTD, NAME + '.musicxml')
    L = ['<?xml version="1.0" encoding="UTF-8"?>',
         '<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 3.1 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">',
         '<score-partwise version="3.1"><work><work-title>BlockCraft: A Pocket Adventure – Zwiel (Trailer)</work-title></work><identification><creator type="composer">BlockCraft</creator></identification><part-list>']
    for ch, (pid, name, snd, prog, clef, tr, unp) in enumerate(PARTS):
        mid = f'<midi-channel>10</midi-channel><midi-unpitched>{unp + 1}</midi-unpitched>' if unp else f'<midi-channel>{ch + 1 if ch < 9 else ch + 2}</midi-channel><midi-program>{prog + 1}</midi-program>'
        L.append(f'<score-part id="{pid}"><part-name>{name}</part-name><score-instrument id="{pid}-I1"><instrument-name>{name}</instrument-name><instrument-sound>{snd}</instrument-sound></score-instrument>'
                 f'<midi-instrument id="{pid}-I1">{mid}<volume>80</volume></midi-instrument></score-part>')
    L.append('</part-list>')
    for pid, name, snd, prog, clef, tr, unp in PARTS:
        L.append(f'<part id="{pid}">'); chrom = tr[1] if tr else 0
        for b in range(1, NBARS + 1):
            L.append(f'<measure number="{b}">')
            if b == 1:
                cl = {'G': '<clef><sign>G</sign><line>2</line></clef>', 'F': '<clef><sign>F</sign><line>4</line></clef>', 'C': '<clef><sign>C</sign><line>3</line></clef>', 'perc': '<clef><sign>percussion</sign></clef>'}[clef]
                key = '' if clef == 'perc' else f'<key><fifths>{1 if chrom == -7 else 0}</fifths></key>'
                trx = f'<transpose><diatonic>{tr[0]}</diatonic><chromatic>{tr[1]}</chromatic></transpose>' if tr else ''
                L.append(f'<attributes><divisions>{DIV}</divisions>{key}<time><beats>4</beats><beat-type>4</beat-type></time>{cl}{trx}</attributes>')
                if pid == 'fl': L.append(f'<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>{BPM}</per-minute></metronome></direction-type><sound tempo="{BPM}"/></direction>')
            d = DYN.get(pid, {}).get(b)
            if d: L.append(f'<direction placement="below"><direction-type><dynamics><{d}/></dynamics></direction-type><sound dynamics="{ {"pp": 36, "p": 54, "mp": 71, "mf": 89, "f": 106, "ff": 124}[d] }"/></direction>')
            L.append(measure_xml(P.get(pid, {}).get(b, []), pid if unp else None, chrom, b))
            if b == NBARS: L.append('<barline location="right"><bar-style>light-heavy</bar-style></barline>')
            L.append('</measure>')
        L.append('</part>')
    L.append('</score-partwise>')
    with open(p, 'w', encoding='utf-8', newline='\n') as f: f.write('\n'.join(L))
    return p

if __name__ == '__main__':
    x = write_xml(); print(x)
    if '--export' in sys.argv:
        exe = r'C:\Program Files\MuseScore 4\bin\MuseScore4.exe'
        for ext in ('mid', 'wav'):
            out = os.path.join(OUTD, NAME + '.' + ext)
            r = subprocess.run([exe, '-o', out, x], capture_output=True, text=True, timeout=900)
            print(ext, 'MuseScore:', r.returncode, (r.stderr or '')[-300:].strip(), '→', os.path.exists(out) and os.path.getsize(out))
