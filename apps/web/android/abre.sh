#!/usr/bin/env bash
# Confere, num emulador, que o APK abre, chega ao login, o Voltar sai do app e ele volta sem quebrar.
# Uso: ./abre.sh caminho/do.apk (com um aparelho ou emulador ligado).
set -u
APP=br.com.geglabs.tracker
falhou() {
  echo "::error::$1"
  adb logcat -d -t 400 | grep -E "FATAL|AndroidRuntime|Capacitor|chromium" | tail -25 | sed 's/^/::notice::/'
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
espera 'Entrar' || falhou "não chegou ao login: $(tela | grep -o 'text="[^"]\+"' | head -12 | tr '\n' ' ')"
echo "::notice::login: $(tela | grep -o 'text="[^"]\+"' | head -12 | tr '\n' ' ')"
adb shell input keyevent 4
sleep 3
frente && falhou "o Voltar não saiu do app"
adb shell am start -n "$APP/.MainActivity"
espera 'Entrar' || falhou "não voltou"
adb logcat -d | grep -q "FATAL EXCEPTION" && falhou "exceção"
adb logcat -d | grep -E "Capacitor/Console.*(Error|error)|Unable to|not implemented" | tail -5 | sed 's/^/::warning::/'
echo "::notice::abre, volta e reabre"
