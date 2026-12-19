# Trailer-Musik „BlockCraft: A Pocket Adventure – Alpha 1.0“ (episch, Orchester) – Partitur als MusicXML, gerendert mit MuseScore 4
#   py tools/trailer_musik.py            → trailer/trailer_musik.musicxml
#   py tools/trailer_musik.py --export   → zusätzlich trailer/trailer_musik.wav und .mid (MuseScore 4)
#
# d-Moll, 4/4, Viertel = 96 (ein Takt = 2,5 s), 28 Takte ≈ 70 s.
#   A  1–4   Intro: tiefe Streicher auf D, Pauke, Hornruf (pp → p)
#   B  5–12  Aufbau: Achtel-Ostinato der Streicher, Hauptthema in den Hörnern, Chor (mf)
#            Dm – B – F – C – Dm – B – Gm – A
#   C 13–20  Höhepunkt: Thema in den Trompeten, Hörner und Posaunen in Akkorden, Pauke + große Trommel, Becken (f → ff)
#   D 21–22  Titel-Schlag: D-Dur (Picardie), alles ff, dann Halt
#   E 23–26  Ausklang: Chor und Streicher in D-Dur, Horn spielt das Thema in Dur (pp)
#   F 27–28  Schlussakzent für „Alpha 1.0“: Pauke + tiefes Blech, langer D-Dur-Klang
import os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTD = os.path.join(ROOT, 'trailer')
BPM, BEATS, DIV = 96, 4, 4
BAR = BEATS * DIV  # 16 Sechzehntel je Takt
NBARS = 28
q, e, h, w, dq = 4, 2, 8, 16, 6  # Längen in Sechzehnteln

def n(name):  # 'D4', 'Bb3', 'F#5' → MIDI
    st = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}[name[0]]; i = 1
    while i < len(name) and name[i] in '#b': st += 1 if name[i] == '#' else -1; i += 1
    return st + 12 * (int(name[i:]) + 1)

CH = {  # Akkorde (Grundton tief, Dreiklang mittel)
    'Dm': ('D', ['D4', 'F4', 'A4']), 'Bb': ('Bb', ['D4', 'F4', 'Bb4']), 'F': ('F', ['C4', 'F4', 'A4']), 'C': ('C', ['C4', 'E4', 'G4']),
    'Gm': ('G', ['D4', 'G4', 'Bb4']), 'A': ('A', ['C#4', 'E4', 'A4']), 'D': ('D', ['D4', 'F#4', 'A4']), 'Asus': ('A', ['D4', 'E4', 'A4']),
}
PROG = {5: 'Dm', 6: 'Bb', 7: 'F', 8: 'C', 9: 'Dm', 10: 'Bb', 11: 'Gm', 12: 'A',
        13: 'Dm', 14: 'Bb', 15: 'F', 16: 'C', 17: 'Gm', 18: 'Bb', 19: 'A', 20: 'A', 21: 'D', 22: 'D',
        23: 'D', 24: 'Bb', 25: 'Gm', 26: 'D', 27: 'D', 28: 'D'}
for b in range(1, 5): PROG[b] = 'Dm'
root = lambda b, o: n(CH[PROG[b]][0] + str(o))
tri = lambda b, sh=0: [n(x) + sh for x in CH[PROG[b]][1]]

# Thema (konzertant): je Takt [(Start, Länge, Ton)]
THEME = {
    5: [(0, dq, 'D4'), (6, e, 'E4'), (8, h, 'F4')],
    6: [(0, q, 'F4'), (4, q, 'E4'), (8, h, 'D4')],
    7: [(0, dq, 'C4'), (6, e, 'D4'), (8, q, 'F4'), (12, q, 'A4')],
    8: [(0, 12, 'G4')],
    9: [(0, dq, 'A4'), (6, e, 'Bb4'), (8, q, 'A4'), (12, q, 'F4')],
    10: [(0, h, 'D5'), (8, q, 'C5'), (12, q, 'Bb4')],
    11: [(0, dq, 'Bb4'), (6, e, 'A4'), (8, q, 'G4'), (12, q, 'Bb4')],
    12: [(0, w, 'A4')],
}
CLIMAX = {
    13: [(0, dq, 'D5'), (6, e, 'E5'), (8, h, 'F5')],
    14: [(0, q, 'F5'), (4, q, 'G5'), (8, q, 'F5'), (12, q, 'D5')],
    15: [(0, dq, 'C5'), (6, e, 'D5'), (8, q, 'F5'), (12, q, 'A5')],
    16: [(0, 12, 'G5'), (12, q, 'E5')],
    17: [(0, dq, 'G5'), (6, e, 'A5'), (8, q, 'Bb5'), (12, q, 'G5')],
    18: [(0, h, 'F5'), (8, q, 'D5'), (12, q, 'F5')],
    19: [(0, dq, 'E5'), (6, e, 'F5'), (8, q, 'E5'), (12, q, 'C#5')],
    20: [(0, w, 'A5')],
}
OUTRO = {  # Thema in Dur, leise im Horn
    23: [(0, dq, 'D4'), (6, e, 'E4'), (8, h, 'F#4')],
    24: [(0, q, 'F4'), (4, q, 'D4'), (8, h, 'Bb3')],
    25: [(0, dq, 'Bb3'), (6, e, 'A3'), (8, h, 'G3')],
    26: [(0, w, 'A3')],
}

def mel(src, sh=0):
    return {b: [(s, d, [n(p) + sh]) for s, d, p in ev] for b, ev in src.items()}

def ostinato(b, sh, pat=(0, 2, 1, 2, 0, 2, 1, 2)):  # Achtel auf Akkordtönen
    t = tri(b, sh); return [(i * e, e, [t[k]]) for i, k in enumerate(pat)]

P = {}  # Teil → {Takt: [(start16, dauer16, [Töne])]}
def put(part, b, evs): P.setdefault(part, {}).setdefault(b, []).extend(evs)

for b in range(1, NBARS + 1):
    c = PROG[b]
    # tiefe Streicher
    if b <= 4: put('vc', b, [(0, w, [n('D3')])]); put('cb', b, [(0, w, [n('D2')])])
    elif b <= 12: put('vc', b, [(0, h, [root(b, 3)]), (8, h, [root(b, 3)])]); put('cb', b, [(0, w, [root(b, 2)])])
    elif b <= 20: put('vc', b, [(i * e, e, [root(b, 3)]) for i in range(8)]); put('cb', b, [(i * q, q, [root(b, 2)]) for i in range(4)])
    elif b == 21: put('vc', b, [(0, w, [n('D3')])]); put('cb', b, [(0, w, [n('D2')])])
    elif 23 <= b <= 26: put('vc', b, [(0, w, [root(b, 3)])]); put('cb', b, [(0, w, [root(b, 2)])])
    elif b == 27: put('vc', b, [(0, q, [n('D3')])]); put('cb', b, [(0, q, [n('D2')])])
    elif b == 28: put('vc', b, [(0, w, [n('D3')])]); put('cb', b, [(0, w, [n('D2')])])
    # Violinen / Bratschen
    if 5 <= b <= 12: put('va', b, ostinato(b, 0)); put('vn', b, ostinato(b, 12) if b >= 9 else [])
    elif 13 <= b <= 20: put('va', b, ostinato(b, 12)); put('vn', b, [(i * e, e, [t]) for i, t in enumerate([x + 12 for x in tri(b, 12)] * 3)][:8])
    elif b == 21: put('vn', b, [(0, w, [n('D5'), n('F#5'), n('A5')])]); put('va', b, [(0, w, [n('A4'), n('D5')])])
    elif 23 <= b <= 26: put('vn', b, [(0, w, tri(b, 12))]); put('va', b, [(0, w, tri(b))])
    elif b == 28: put('vn', b, [(0, w, [n('D5'), n('F#5'), n('A5')])]); put('va', b, [(0, w, [n('F#4'), n('A4')])])
    # Hörner
    if b in (3, 4): put('hn', b, [(0, dq, [n('A3')]), (6, e, [n('D4')]), (8, h, [n('E4')])] if b == 3 else [(0, w, [n('F4')])])
    elif b in THEME: put('hn', b, [(s, d, p) for s, d, p in mel(THEME)[b]])
    elif 13 <= b <= 20: put('hn', b, [(0, h, tri(b)[:2]), (8, h, tri(b)[1:])])
    elif b == 21: put('hn', b, [(0, w, [n('D4'), n('F#4'), n('A4')])])
    elif b in OUTRO: put('hn', b, mel(OUTRO)[b])
    elif b == 27: put('hn', b, [(0, q, [n('D3'), n('A3')])])
    elif b == 28: put('hn', b, [(0, w, [n('D4'), n('F#4')])])
    # Trompeten
    if b in CLIMAX: put('tp', b, mel(CLIMAX)[b])
    elif b == 21: put('tp', b, [(0, w, [n('F#5'), n('A5')])])
    elif b == 27: put('tp', b, [(0, q, [n('D5'), n('A5')])])
    # Posaunen
    if 9 <= b <= 12: put('tb', b, [(0, w, [root(b, 3), n(CH[c][1][1]) - 12])])
    elif 13 <= b <= 20: put('tb', b, [(0, h, [root(b, 2), root(b, 3)]), (8, dq, [root(b, 2), root(b, 3)]), (14, e, [root(b, 2), root(b, 3)])])
    elif b == 21: put('tb', b, [(0, w, [n('D3'), n('A3')])])
    elif b == 27: put('tb', b, [(0, q, [n('D2'), n('D3')])])
    elif b == 28: put('tb', b, [(0, w, [n('D3'), n('A3')])])
    # Chor (Aah)
    if b in (3, 4): put('ch', b, [(0, w, [n('D4'), n('F4'), n('A4')])])
    elif 5 <= b <= 20 or 23 <= b <= 26: put('ch', b, [(0, w, tri(b))])
    elif b == 21: put('ch', b, [(0, w, [n('D4'), n('F#4'), n('A4'), n('D5')])])
    elif b == 28: put('ch', b, [(0, w, [n('D4'), n('F#4'), n('A4')])])
    # Pauke (D2/A2)
    if b in (2, 4): put('ti', b, [(0, q, [n('D3')])] + ([(12, e, [n('A2')]), (14, e, [n('D3')])] if b == 4 else []))
    elif 5 <= b <= 12: put('ti', b, [(0, q, [n('D3') if c in ('Dm', 'Bb', 'Gm') else n('A2')]), (8, q, [n('A2')])])
    elif 13 <= b <= 20: put('ti', b, [(i * e, e, [n('D3') if i % 2 == 0 else n('A2')]) for i in range(8)] if b in (16, 20) else [(0, q, [n('D3')]), (4, q, [n('A2')]), (8, q, [n('D3')]), (12, e, [n('A2')]), (14, e, [n('A2')])])
    elif b == 21: put('ti', b, [(i, 1, [n('D3')]) for i in range(0, 8)] + [(8, h, [n('D3')])])
    elif b == 27: put('ti', b, [(0, q, [n('D3')])])
    elif b == 28: put('ti', b, [(0, q, [n('D3')])])
    # Große Trommel und Becken (ohne Tonhöhe)
    if 13 <= b <= 20: put('bd', b, [(0, q, [0]), (8, q, [0])] + ([(12, e, [0]), (14, e, [0])] if b in (16, 20) else []))
    elif b in (21, 27): put('bd', b, [(0, q, [0])])
    if b in (13, 17, 21, 27): put('cy', b, [(0, h, [0])])

DYN = {  # Teil → {Takt: Dynamik}
    'vc': {1: 'pp', 5: 'p', 9: 'mf', 13: 'f', 17: 'ff', 23: 'p', 27: 'ff'}, 'cb': {1: 'pp', 5: 'p', 9: 'mf', 13: 'f', 17: 'ff', 23: 'p', 27: 'ff'},
    'va': {5: 'p', 9: 'mf', 13: 'f', 17: 'ff', 23: 'pp'}, 'vn': {9: 'mf', 13: 'f', 17: 'ff', 23: 'pp', 28: 'p'},
    'hn': {3: 'p', 5: 'mf', 9: 'f', 13: 'f', 17: 'ff', 23: 'pp', 27: 'ff'}, 'tp': {13: 'f', 17: 'ff', 27: 'ff'},
    'tb': {9: 'mp', 13: 'f', 17: 'ff', 27: 'ff', 28: 'mf'}, 'ch': {3: 'pp', 5: 'p', 9: 'mf', 13: 'f', 17: 'ff', 23: 'pp', 28: 'p'},
    'ti': {2: 'p', 5: 'mf', 13: 'f', 17: 'ff', 27: 'ff'}, 'bd': {13: 'f', 17: 'ff'}, 'cy': {13: 'f', 17: 'ff'},
}
# Teil: (Name, MuseScore-Klang, MIDI-Programm, Schlüssel, Transposition (diatonisch, chromatisch) oder None, MIDI-Schlagzeugton)
PARTS = [
    ('tp', 'Trompete in B', 'brass.trumpet', 56, 'G', (-1, -2), None),
    ('hn', 'Horn in F', 'brass.french-horn', 60, 'G', (-4, -7), None),
    ('tb', 'Posaune', 'brass.trombone', 57, 'F', None, None),
    ('ti', 'Pauken', 'drum.timpani', 47, 'F', None, None),
    ('bd', 'Große Trommel', 'drum.bass-drum', 0, 'perc', None, 36),
    ('cy', 'Becken', 'metal.cymbal.crash', 0, 'perc', None, 49),
    ('ch', 'Chor', 'voice.choir', 52, 'G', None, None),
    ('vn', 'Violinen', 'strings.violins', 48, 'G', None, None),
    ('va', 'Bratschen', 'strings.violas', 48, 'C', None, None),
    ('vc', 'Violoncelli', 'strings.cellos', 48, 'F', None, None),
    ('cb', 'Kontrabässe', 'strings.contrabasses', 48, 'F', None, None),
]

STEP = ['C', 'C', 'D', 'D', 'E', 'F', 'F', 'G', 'G', 'A', 'A', 'B']
ALT = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0]
FLATS = {10: ('B', -1), 3: ('E', -1), 8: ('A', -1)}  # in d-Moll lieber B/Es/As als Ais/Dis/Gis
TYPES = {1: ('16th', 0), 2: ('eighth', 0), 3: ('eighth', 1), 4: ('quarter', 0), 6: ('quarter', 1), 8: ('half', 0), 12: ('half', 1), 16: ('whole', 0)}

def split(d):
    out = []
    for v in (16, 12, 8, 6, 4, 3, 2, 1):
        while d >= v: out.append(v); d -= v
    return out

def pitch_xml(m):
    pc, o = m % 12, m // 12 - 1
    if pc in FLATS and pc != 8: s, a = FLATS[pc]
    else: s, a = STEP[pc], ALT[pc]
    return f'<pitch><step>{s}</step>' + (f'<alter>{a}</alter>' if a else '') + f'<octave>{o}</octave></pitch>'

def measure_xml(events, perc, tr):
    x = []; t = 0
    for st, du, ps in sorted(events):
        if st < t: continue
        if st > t:
            for v in split(st - t): ty, dot = TYPES[v]; x.append(f'<note><rest/><duration>{v}</duration><type>{ty}</type>' + ('<dot/>' if dot else '') + '</note>')
            t = st
        du = min(du, BAR - st); parts = split(du)
        for pi, v in enumerate(parts):
            ty, dot = TYPES[v]
            for ci, p in enumerate(ps):
                tie = nt = ''
                if len(parts) > 1:
                    if pi > 0: tie += '<tie type="stop"/>'
                    if pi < len(parts) - 1: tie += '<tie type="start"/>'
                    nt = '<notations>' + ('<tied type="stop"/>' if pi > 0 else '') + ('<tied type="start"/>' if pi < len(parts) - 1 else '') + '</notations>'
                head = '<unpitched><display-step>C</display-step><display-octave>5</display-octave></unpitched>' if perc else pitch_xml(p - tr)
                inst = f'<instrument id="{perc}-I1"/>' if perc else ''
                x.append('<note>' + ('<chord/>' if ci else '') + head + f'<duration>{v}</duration>{tie}{inst}<type>{ty}</type>' + ('<dot/>' if dot else '') + nt + '</note>')
        t = st + du
    if t < BAR:
        for v in split(BAR - t): ty, dot = TYPES[v]; x.append(f'<note><rest/><duration>{v}</duration><type>{ty}</type>' + ('<dot/>' if dot else '') + '</note>')
    return ''.join(x)

def write_xml():
    os.makedirs(OUTD, exist_ok=True); p = os.path.join(OUTD, 'trailer_musik.musicxml')
    L = ['<?xml version="1.0" encoding="UTF-8"?>',
         '<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 3.1 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">',
         '<score-partwise version="3.1"><work><work-title>BlockCraft: A Pocket Adventure – Alpha 1.0 (Trailer)</work-title></work><identification><creator type="composer">BlockCraft</creator></identification><part-list>']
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
                fifths = 1 if chrom == -2 else 0 if chrom == -7 else -1  # d-Moll klingend; Trompete in B notiert e-Moll, Horn in F a-Moll
                key = f'<key><fifths>{fifths}</fifths></key>' if clef != 'perc' else ''
                trx = f'<transpose><diatonic>{tr[0]}</diatonic><chromatic>{tr[1]}</chromatic></transpose>' if tr else ''
                L.append(f'<attributes><divisions>{DIV}</divisions>{key}<time><beats>4</beats><beat-type>4</beat-type></time>{cl}{trx}</attributes>')
                if pid == 'tp': L.append(f'<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>{BPM}</per-minute></metronome></direction-type><sound tempo="{BPM}"/></direction>')
            if b == 26 and pid == 'tp': L.append('<direction placement="above"><direction-type><words>rit.</words></direction-type><sound tempo="84"/></direction>')
            if b == 27 and pid == 'tp': L.append(f'<direction placement="above"><direction-type><words>a tempo</words></direction-type><sound tempo="{BPM}"/></direction>')
            d = DYN.get(pid, {}).get(b)
            if d: L.append(f'<direction placement="below"><direction-type><dynamics><{d}/></dynamics></direction-type><sound dynamics="{ {"pp": 36, "p": 54, "mp": 71, "mf": 89, "f": 106, "ff": 124}[d] }"/></direction>')
            L.append(measure_xml(P.get(pid, {}).get(b, []), pid if unp else None, chrom))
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
            out = os.path.join(OUTD, 'trailer_musik.' + ext)
            r = subprocess.run([exe, '-o', out, x], capture_output=True, text=True, timeout=900)
            print(ext, 'MuseScore:', r.returncode, (r.stderr or '')[-600:].strip()[-300:], '→', os.path.exists(out) and os.path.getsize(out))
