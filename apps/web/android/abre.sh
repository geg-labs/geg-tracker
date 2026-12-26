#!/usr/bin/env bash
# Confere, num emulador, que o APK abre, chega ao login, o Voltar sai do app e ele volta sem quebrar.
# Uso: ./abre.sh caminho/do.apk [texto da primeira tela] (com um aparelho ou emulador ligado).
set -u
TEXTO=${2:-Entrar}
APP=br.com.geglabs.tracker
falhou() {
  echo "::error::$1"
  echo "::notice::quebra: $(adb logcat -b crash -d | grep -vE '^-' | cut -c32- | head -14 | tr '\n' '~')"
  echo "::notice::leitura: $(adb shell uiautomator dump /sdcard/t.xml 2>&1 | tail -1) · $(frente && echo 'na frente' || echo 'fora da frente')"
  # O log só do app e a foto da tela (JPEG em base64) ficam no registro do job.
  adb logcat -d --pid="$(adb shell pidof "$APP")" | tail -80
  adb exec-out screencap -p > /tmp/tela.png && python3 - << 'PY'
import base64, io, subprocess, sys
try:
    from PIL import Image
except ImportError:
    subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', '--break-system-packages', 'pillow'])
    from PIL import Image
i = Image.open('/tmp/tela.png').convert('RGB'); i.thumbnail((360, 800)); b = io.BytesIO(); i.save(b, 'JPEG', quality=60)
print('FOTO:' + base64.b64encode(b.getvalue()).decode())
PY
  exit 1
}
tela() { adb shell uiautomator dump /sdcard/t.xml >/dev/null 2>&1 && adb shell cat /sdcard/t.xml; }
espera() { # texto na tela em até 40 s
  for _ in $(seq 20); do
    tela | grep -q "$1" && return 0
    sleep 2
  done
  return 1
}
frente() { adb shell dumpsys activity activities | grep -E "(topResumedActivity|mResumedActivity)" | grep -q "$APP"; }

adb install -r "$1" || falhou "não instalou"
adb logcat -c
adb shell am start -W -n "$APP/.MainActivity" || falhou "não abriu"
espera "$TEXTO" || falhou "não chegou à primeira tela: $(tela | grep -o 'text="[^"]\+"' | head -12 | tr '\n' ' ')"
echo "::notice::primeira tela: $(tela | grep -o 'text="[^"]\+"' | head -12 | tr '\n' ' ')"
adb shell input keyevent 4
sleep 3
frente && falhou "o Voltar não saiu do app"
adb shell am start -n "$APP/.MainActivity"
espera "$TEXTO" || falhou "não voltou"
adb logcat -d | grep -q "FATAL EXCEPTION" && falhou "exceção"
adb logcat -d | grep -E "Capacitor/Console.*(Error|error)|Unable to|not implemented" | tail -5 | sed 's/^/::warning::/'
echo "::notice::abre, volta e reabre"
