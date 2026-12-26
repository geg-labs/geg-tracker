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
  echo "::notice::fim do processo: $(adb logcat -b events -d | grep -E 'am_(kill|proc_died|crash|anr|proc_start)|wm_finish' | grep -E "$APP|webview" | cut -c1-260 | tail -8 | tr '\n' '~')"
  echo "::notice::sistema: $(adb logcat -d | grep -E 'Killing|has died|WebViewUpdate|webview_zygote|Force stopping|lowmemorykiller' | cut -c1-240 | tail -12 | tr '\n' '~')"
  exit 1
}
# O leitor de tela espera tudo ficar parado, e o cursor piscando no campo o faz desistir: um toque no alto tira o foco.
tela() {
  adb shell rm -f /sdcard/t.xml
  adb shell uiautomator dump /sdcard/t.xml > /dev/null 2>&1
  adb shell cat /sdcard/t.xml 2> /dev/null | grep . || { frente && adb shell input tap 160 400 > /dev/null; return 1; }
}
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
