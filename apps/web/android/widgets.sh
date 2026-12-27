#!/usr/bin/env bash
# Confere os widgets e os lembretes num emulador (com o app já instalado) e deixa as imagens no registro, em base64.
# Uso: ./widgets.sh caminho/do/teste.apk
set -u
APP=br.com.geglabs.tracker
adb install -r "$1" || { echo "::error::teste não instalou"; exit 1; }
adb shell appwidget grantbind --package $APP --user 0
# Antes do Android 13 a permissão não existe: aí o comando falha e não faz falta.
adb shell pm grant $APP android.permission.POST_NOTIFICATIONS 2> /dev/null
# Uma agenda no celular, com um evento de dois dias inteiros a partir de amanhã e um com hora.
adb shell pm grant $APP android.permission.READ_CALENDAR
cal='content://com.android.calendar'
dono='caller_is_syncadapter=true&account_name=geg&account_type=LOCAL'
adb shell "content insert --uri '$cal/calendars?$dono' --bind account_name:s:geg --bind account_type:s:LOCAL --bind ownerAccount:s:geg --bind name:s:geg --bind calendar_displayName:s:GegTeste --bind calendar_access_level:i:700 --bind visible:i:1 --bind sync_events:i:1"
id=$(adb shell "content query --uri $cal/calendars --projection _id:calendar_displayName" | grep GegTeste | grep -o '_id=[0-9]*' | cut -d= -f2)
amanha=$((($(date +%s) / 86400 + 1) * 86400))
adb shell "content insert --uri $cal/events --bind calendar_id:i:$id --bind title:s:Viagem --bind allDay:i:1 --bind dtstart:l:${amanha}000 --bind dtend:l:$((amanha + 172800))000 --bind eventTimezone:s:UTC"
adb shell "content insert --uri $cal/events --bind calendar_id:i:$id --bind title:s:Dentista --bind dtstart:l:$((amanha + 36000))000 --bind dtend:l:$((amanha + 39600))000 --bind eventTimezone:s:UTC"
adb logcat -c
saida=$(timeout 200 adb shell am instrument -w -r "$APP.test/$APP.VerWidgets")
for f in $(adb shell ls "/sdcard/Android/data/$APP/files/" | tr -d '\r' | grep png); do
  echo "WIDGET:$f:$(adb exec-out cat "/sdcard/Android/data/$APP/files/$f" | base64 -w0)"
done
if ! grep -q 'INSTRUMENTATION_CODE: -1' <<< "$saida"; then
  echo "::error::widgets: $(tail -5 <<< "$saida" | cut -c1-1500 | tr '\n' ' ')"
  echo "::notice::quebra: $(adb logcat -b crash -d | grep -vE '^-' | cut -c32- | head -14 | tr '\n' '~')"
  echo "REGISTRO"
  adb logcat -d | grep -E "Widgets *:|Lembretes|AlarmManager|AppWidget|RemoteViews|geglabs.tracker|BroadcastQueue|StrictMode" | grep -v PACKAGE_ | cut -c1-300 | tail -120
  exit 1
fi
adb shell cmd statusbar expand-notifications; sleep 2
echo "WIDGET:avisos.png:$(adb exec-out screencap -p | base64 -w0)"
adb shell cmd statusbar collapse; sleep 1
# A tela de escolha, com um widget que ficou da conferência.
id=$(grep -o 'widget=[0-9]*' <<< "$saida" | cut -d= -f2)
adb shell am start -W -a android.appwidget.action.APPWIDGET_CONFIGURE -n "$APP/.WidgetEscolha" --ei appWidgetId "$id"
sleep 2
echo "WIDGET:escolha.png:$(adb exec-out screencap -p | base64 -w0)"
adb shell uiautomator dump /sdcard/t.xml > /dev/null 2>&1
adb shell cat /sdcard/t.xml | grep -q 'Cobrinha leve' || { echo "::error::a escolha do fundo não abriu"; exit 1; }
adb logcat -b crash -d | grep -q "Process: $APP" && { echo "::error::exceção"; exit 1; }
echo "::notice::os dez widgets aparecem, o toque registra, a escolha abre, o lembrete toca e a agenda é lida"
