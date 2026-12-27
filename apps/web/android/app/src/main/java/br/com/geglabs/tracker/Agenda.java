package br.com.geglabs.tracker;

import android.Manifest;
import android.content.ContentUris;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.provider.CalendarContract.Attendees;
import android.provider.CalendarContract.Calendars;
import android.provider.CalendarContract.Events;
import android.provider.CalendarContract.Instances;
import java.io.IOException;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Arrays;
import java.util.Date;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.TimeZone;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * A agenda do celular (ADR 31): o Android já guarda uma cópia da do Google. Lê só os eventos de dia inteiro e os manda para a
 * conta, de onde o site também os mostra. Nunca escreve na agenda.
 */
final class Agenda {

    private static final long DIA = 86_400_000L;
    /** Manda de novo mesmo sem mudança, para saber se a ligação ainda é deste celular. */
    private static final long CONFERIR = 6 * 3_600_000L;

    private Agenda() {}

    private static SharedPreferences dados(Context c) {
        return c.getSharedPreferences("agenda", Context.MODE_PRIVATE);
    }

    static boolean pode(Context c) {
        return c.checkSelfPermission(Manifest.permission.READ_CALENDAR) == PackageManager.PERMISSION_GRANTED;
    }

    /** Saiu da conta: para de mandar. As agendas marcadas são do celular e continuam. */
    static void esquecer(Context c) {
        dados(c).edit().remove("ligada").remove("mandou").remove("quando").apply();
    }

    static void escolher(Context c, Set<String> ids) {
        dados(c).edit().putStringSet("escolhidas", ids).apply();
    }

    /** As agendas do celular; sem escolha, valem as que estão visíveis no app de agenda. */
    static JSONArray agendas(Context c) throws JSONException {
        Set<String> escolhidas = dados(c).getStringSet("escolhidas", null);
        JSONArray out = new JSONArray();
        String[] colunas = { Calendars._ID, Calendars.CALENDAR_DISPLAY_NAME, Calendars.ACCOUNT_NAME, Calendars.VISIBLE };
        String quais = Calendars.VISIBLE + "=1 OR " + Calendars.SYNC_EVENTS + "=1";
        try (Cursor q = c.getContentResolver().query(Calendars.CONTENT_URI, colunas, quais, null, Calendars.IS_PRIMARY + " DESC, " + Calendars.CALENDAR_DISPLAY_NAME)) {
            while (q != null && q.moveToNext()) {
                String id = q.getString(0), nome = q.getString(1);
                // A principal do Google tem o e-mail por nome.
                if (nome == null || nome.isEmpty()) nome = "Sem nome";
                out.put(
                    new JSONObject()
                        .put("id", id)
                        .put("name", nome)
                        .put("chosen", escolhidas == null ? q.getInt(3) == 1 : escolhidas.contains(id))
                );
            }
        }
        return out;
    }

    /** Uma semana para trás e quatro meses para a frente, como no servidor. */
    static JSONArray eventos(Context c) throws JSONException {
        Set<String> valem = new HashSet<>();
        JSONArray a = agendas(c);
        for (int i = 0; i < a.length(); i++) if (a.getJSONObject(i).getBoolean("chosen")) valem.add(a.getJSONObject(i).getString("id"));
        JSONArray out = new JSONArray();
        long hoje = System.currentTimeMillis() / DIA * DIA;
        Uri.Builder u = Instances.CONTENT_URI.buildUpon();
        ContentUris.appendId(u, hoje - 8 * DIA);
        ContentUris.appendId(u, hoje + 121 * DIA);
        String[] colunas = {
            Instances.EVENT_ID,
            Instances.TITLE,
            Instances.BEGIN,
            Instances.END,
            Instances.CALENDAR_ID,
            Instances.STATUS,
            Instances.SELF_ATTENDEE_STATUS,
        };
        // Dia inteiro é gravado à meia-noite de UTC, seja qual for o fuso; o fim é o dia seguinte ao último.
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT);
        f.setTimeZone(TimeZone.getTimeZone("UTC"));
        try (Cursor q = c.getContentResolver().query(u.build(), colunas, Instances.ALL_DAY + "=1", null, Instances.BEGIN)) {
            while (q != null && q.moveToNext() && out.length() < 2000) {
                if (!valem.contains(q.getString(4))) continue;
                if (!q.isNull(5) && q.getInt(5) == Events.STATUS_CANCELED) continue;
                if (q.getInt(6) == Attendees.ATTENDEE_STATUS_DECLINED) continue;
                String titulo = q.getString(1) == null ? "" : q.getString(1).trim();
                long de = q.getLong(2), ate = Math.max(de, q.getLong(3) - DIA);
                String dia = f.format(new Date(de));
                out.put(
                    new JSONObject()
                        .put("id", q.getString(0) + "/" + dia)
                        .put("title", titulo.isEmpty() ? "Sem título" : titulo.substring(0, Math.min(500, titulo.length())))
                        .put("start", dia)
                        .put("end", f.format(new Date(ate)))
                );
            }
        }
        return out;
    }

    /**
     * Manda os eventos para a conta, se este celular é quem a alimenta e algo mudou. `conectar`: passa a ser ele. Verdadeiro se
     * a conta recebeu. Vai à rede: só na `Widgets.FILA`.
     */
    static boolean enviar(Context c, boolean conectar) throws IOException, JSONException {
        SharedPreferences d = dados(c);
        String token = new Sessao(c).ler();
        if (token == null || !pode(c) || (!conectar && !d.getBoolean("ligada", false))) return false;
        String eventos = eventos(c).toString();
        long agora = System.currentTimeMillis();
        boolean igual = eventos.equals(d.getString("mandou", null)) && Math.abs(agora - d.getLong("quando", 0)) < CONFERIR;
        if (igual && !conectar) return false;
        HttpURLConnection r = (HttpURLConnection) new URL(new WidgetDados(c).aparencia().optString("api") + "/api/v1/calendar/device").openConnection();
        try {
            r.setConnectTimeout(4000);
            r.setReadTimeout(8000);
            r.setRequestMethod("PUT");
            r.setDoOutput(true);
            r.setRequestProperty("Authorization", "Bearer " + token);
            r.setRequestProperty("Content-Type", "application/json");
            r.getOutputStream().write(("{\"connect\":" + conectar + ",\"events\":" + eventos + "}").getBytes(StandardCharsets.UTF_8));
            if (r.getResponseCode() != 200) throw new IOException("agenda " + r.getResponseCode());
            JSONObject s = new JSONObject(new String(WidgetDados.tudo(r.getInputStream()), StandardCharsets.UTF_8));
            // Desligada no site, ou trocada pela conta do Google: este celular para de mandar.
            boolean minha = "device".equals(s.optString("source"));
            // Saiu da conta enquanto a resposta vinha: ela não vale mais.
            if (!token.equals(new Sessao(c).ler())) return false;
            if (minha) d.edit().putBoolean("ligada", true).putString("mandou", eventos).putLong("quando", agora).apply();
            else esquecer(c);
            return true;
        } finally {
            r.disconnect();
        }
    }

    /** De tempos em tempos e ao sair do app: sem internet, a próxima vez resolve. */
    static void atualizar(Context c) {
        try {
            enviar(c, false);
        } catch (IOException | JSONException | RuntimeException e) {
            // Fica o que a conta já tem.
        }
    }

    static Set<String> ids(JSONArray a) {
        String[] s = new String[a.length()];
        for (int i = 0; i < s.length; i++) s[i] = a.optString(i);
        return new HashSet<>(Arrays.asList(s));
    }
}
