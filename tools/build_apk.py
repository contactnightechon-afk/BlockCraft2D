# BlockCraft: A Pocket Adventure – APK bauen ohne Gradle (Android-SDK + Android-Studio-JDK)
#   py tools/build_apk.py            → android/build/BlockCraftPocket-Alpha-1.0.apk
# Schritte: Spieldateien sammeln → aapt2 (Ressourcen, Manifest, Assets) → javac → d8 → zipalign → apksigner
# Der Signierschlüssel liegt in android/keystore/pocket.jks (wird beim ersten Mal erzeugt; für Updates aufheben!).
# Sein Passwort steht in android/keystore/passwort.txt. Beides bleibt nur lokal (.gitignore), nie ins Repo!
import os, shutil, subprocess, sys, zipfile, glob, secrets

GAME = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AND = os.path.join(GAME, 'android')
OUT = os.path.join(AND, 'build')
SDK = os.path.join(os.environ['LOCALAPPDATA'], 'Android', 'Sdk')
BT = os.path.join(SDK, 'build-tools', '35.0.0')
JAR = os.path.join(SDK, 'platforms', 'android-36', 'android.jar')
JBR = r'C:\Program Files\Android\Android Studio\jbr\bin'
NAME = 'BlockCraftPocket-Alpha-1.0.apk'
KS, ALIAS = os.path.join(AND, 'keystore', 'pocket.jks'), 'pocket'
KSPW_FILE = os.path.join(AND, 'keystore', 'passwort.txt')
KSPW = None  # wird in keystore() aus KSPW_FILE gelesen

# Was das Spiel zur Laufzeit lädt (art/ ist sonst nur Quellmaterial)
INCLUDE_DIRS = ['css', 'js', 'data', 'assets']
INCLUDE_FILES = ['index.html', 'art/gen/keyart.png']
SKIP_EXT = {'.md', '.py', '.psd', '.xcf', '.aseprite', '.txt'}


def run(*cmd, **kw):
    print('>', ' '.join(os.path.basename(c) if i == 0 else c for i, c in enumerate(cmd))[:200])
    env = dict(os.environ, JAVA_HOME=os.path.dirname(JBR), PATH=JBR + os.pathsep + os.environ.get('PATH', ''))
    r = subprocess.run(cmd, capture_output=True, text=True, env=env, **kw)
    if r.returncode:
        print(r.stdout, r.stderr); sys.exit('Fehler bei ' + os.path.basename(cmd[0]))
    return r


def stage():
    dst = os.path.join(OUT, 'assets', 'game')
    shutil.rmtree(os.path.join(OUT, 'assets'), ignore_errors=True)
    n = size = 0
    for d in INCLUDE_DIRS:
        for src in glob.glob(os.path.join(GAME, d, '**', '*'), recursive=True):
            if os.path.isdir(src) or os.path.splitext(src)[1].lower() in SKIP_EXT:
                continue
            rel = os.path.relpath(src, GAME)
            os.makedirs(os.path.dirname(os.path.join(dst, rel)), exist_ok=True)
            shutil.copy2(src, os.path.join(dst, rel)); n += 1; size += os.path.getsize(src)
    for f in INCLUDE_FILES:
        os.makedirs(os.path.dirname(os.path.join(dst, f)), exist_ok=True)
        shutil.copy2(os.path.join(GAME, f), os.path.join(dst, f)); n += 1; size += os.path.getsize(os.path.join(GAME, f))
    print('Spieldateien: %d (%.1f MB)' % (n, size / 1e6))


def keystore():
    global KSPW
    if os.path.exists(KS):
        if not os.path.exists(KSPW_FILE):
            sys.exit('Passwort fehlt: Lege %s an (eine Zeile, nur das Passwort des Schlüssels).' % KSPW_FILE)
        with open(KSPW_FILE, encoding='utf-8') as f:
            KSPW = f.read().strip()
        return
    os.makedirs(os.path.dirname(KS), exist_ok=True)
    KSPW = secrets.token_urlsafe(24)
    with open(KSPW_FILE, 'w', encoding='utf-8') as f:
        f.write(KSPW + '\n')
    run(os.path.join(JBR, 'keytool.exe'), '-genkeypair', '-keystore', KS, '-storepass', KSPW, '-keypass', KSPW, '-alias', ALIAS,
        '-keyalg', 'RSA', '-keysize', '2048', '-validity', '10000', '-dname', 'CN=BlockCraft Pocket, O=BlockCraft, C=DE')


def build():
    os.makedirs(OUT, exist_ok=True)
    stage(); keystore()
    # Ressourcen (Icons)
    flat = os.path.join(OUT, 'res.zip')
    run(os.path.join(BT, 'aapt2.exe'), 'compile', '--dir', os.path.join(AND, 'res'), '-o', flat)
    base = os.path.join(OUT, 'base.apk')
    run(os.path.join(BT, 'aapt2.exe'), 'link', '-o', base, '-I', JAR, '--manifest', os.path.join(AND, 'AndroidManifest.xml'),
        '-A', os.path.join(OUT, 'assets'), '--min-sdk-version', '24', '--target-sdk-version', '35',
        '--version-code', '1', '--version-name', 'Alpha 1.0', '-0', 'ogg', '-0', 'png', flat)
    # Java → Klassen → DEX
    cls = os.path.join(OUT, 'classes'); shutil.rmtree(cls, ignore_errors=True); os.makedirs(cls)
    srcs = glob.glob(os.path.join(AND, 'src', '**', '*.java'), recursive=True)
    run(os.path.join(JBR, 'javac.exe'), '-source', '11', '-target', '11', '-encoding', 'UTF-8', '-Xlint:-options', '-classpath', JAR, '-d', cls, *srcs)
    dex = os.path.join(OUT, 'dex'); shutil.rmtree(dex, ignore_errors=True); os.makedirs(dex)
    run(os.path.join(BT, 'd8.bat'), '--release', '--min-api', '24', '--lib', JAR, '--output', dex,
        *glob.glob(os.path.join(cls, '**', '*.class'), recursive=True), shell=False)
    with zipfile.ZipFile(base, 'a', zipfile.ZIP_DEFLATED) as z:
        z.write(os.path.join(dex, 'classes.dex'), 'classes.dex')
    # ausrichten und signieren
    aligned = os.path.join(OUT, 'aligned.apk')
    run(os.path.join(BT, 'zipalign.exe'), '-p', '-f', '4', base, aligned)
    final = os.path.join(OUT, NAME)
    run(os.path.join(BT, 'apksigner.bat'), 'sign', '--ks', KS, '--ks-pass', 'pass:' + KSPW, '--ks-key-alias', ALIAS, '--out', final, aligned)
    run(os.path.join(BT, 'apksigner.bat'), 'verify', final)
    for f in (base, aligned, flat):
        os.remove(f)
    print('fertig: %s (%.1f MB)' % (final, os.path.getsize(final) / 1e6))


if __name__ == '__main__':
    build()
