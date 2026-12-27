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
  echo "::notice::tarefas: $(adb logcat -b events -d | grep -E 'wm_(create|resume|pause|stop|finish|destroy|on_)|am_(kill|proc_died|proc_bound|low_memory|wtf)' | grep "$APP" | cut -c7-230 | tail -24 | tr '\n' '~')"
  # Três fotos em sequência (PNG em base64, uma linha cada) no registro do job: dizem o que está na tela e se ela se mexe.
  for _ in 1 2 3; do
    echo "FOTO:$(adb exec-out screencap -p | base64 -w0)"
    sleep 1
  done
  exit 1
}
tela() { adb shell uiautomator dump /sdcard/t.xml > /dev/null 2>&1 && adb shell cat /sdcard/t.xml; }
espera() { # texto na tela em até 40 s
  for _ in $(seq 20); do
    tela | grep -q "$1" && return 0
    sleep 2
  done
  return 1
}
frente() { adb shell dumpsys activity activities | grep -E "(topResumedActivity|mResumedActivity)" | grep -q "$APP"; }

# Logo depois de ligar, o sistema ainda atualiza os próprios serviços e encerra processos: espera a carga baixar (até 90 s).
for _ in $(seq 18); do
  carga=$(adb shell cat /proc/loadavg | cut -d. -f1)
  [ "${carga:-9}" -lt 3 ] && break
  sleep 5
done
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
adb logcat -b crash -d | grep -q "Process: $APP" && falhou "exceção"
adb logcat -d | grep -E "Capacitor/Console.*(Error|error)|Unable to|not implemented" | tail -5 | sed 's/^/::warning::/'
echo "::notice::abre, volta e reabre"
