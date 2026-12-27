package br.com.geglabs.tracker;

import android.content.Context;
import android.content.SharedPreferences;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** O último resumo da API (`/widgets`), a aparência que as telas mandaram e as escolhas de cada widget. */
final class WidgetDados {

    private final Context c;
    private final SharedPreferences dados;

    WidgetDados(Context c) {
        this.c = c;
        dados = c.getSharedPreferences("widgets", Context.MODE_PRIVATE);
    }

    private JSONObject ler(String chave) {
        try {
            return new JSONObject(dados.getString(chave, ""));
        } catch (JSONException e) {
            return null;
        }
    }

    /** O que está na tela: o da API, mais os toques ainda sem resposta. Nulo sem sessão ou antes da primeira busca. */
    JSONObject resumo() {
        return ler("resumo");
    }

    /** As cores padrão, até o app abrir pela primeira vez. */
    JSONObject aparencia() {
        JSONObject a = ler("aparencia");
        if (a != null) return a;
        try (InputStream i = c.getAssets().open("widgets.json")) {
            return new JSONObject(new String(tudo(i), StandardCharsets.UTF_8));
        } catch (IOException | JSONException e) {
            return new JSONObject();
        }
    }

    void mostrar(JSONObject r) {
        dados.edit().putString("resumo", r.toString()).apply();
    }

    /** A tela volta ao último resumo que a API confirmou. */
    void valer() {
        String s = dados.getString("confirmado", null);
        dados.edit().putString("resumo", s).apply();
    }

    void guardarAparencia(String json) {
        dados.edit().putString("aparencia", json).apply();
    }

    /** Saiu da conta: nada dela fica na tela inicial. */
    void esquecer() {
        dados.edit().remove("resumo").remove("confirmado").apply();
        Lembretes.esquecer(c);
        Agenda.esquecer(c);
    }

    String fundo(int id, String tipo) {
        return dados.getString("fundo_" + id, tipo.equals("nova_botao") ? "cor" : "cobra");
    }

    String habito(int id) {
        return dados.getString("habito_" + id, null);
    }

    void escolher(int id, String fundo, String habito) {
        dados.edit().putString("fundo_" + id, fundo).putString("habito_" + id, habito).apply();
    }

    void tirar(int id) {
        dados.edit().remove("fundo_" + id).remove("habito_" + id).apply();
    }

    /**
     * Busca o resumo ou, com `toque`, registra e recebe o novo; `valer` o põe na tela. Falso se não deu (sem internet,
     * por exemplo). Os lembretes vêm na mesma resposta; `atrasados`: ver `Lembretes.tratar`.
     */
    boolean pedir(JSONObject toque, boolean atrasados) {
        String token = new Sessao(c).ler();
        if (token == null) {
            esquecer();
            return true;
        }
        // O endereço vem das telas, com as cores (`widgets.ts`).
        String api = aparencia().optString("api") + "/api/v1/widgets";
        HttpURLConnection r = null;
        try {
            r = (HttpURLConnection) new URL(toque == null ? api : api + "/tap").openConnection();
            r.setConnectTimeout(4000);
            r.setReadTimeout(4500);
            r.setRequestProperty("Authorization", "Bearer " + token);
            if (toque != null) {
                r.setRequestMethod("POST");
                r.setDoOutput(true);
                r.setRequestProperty("Content-Type", "application/json");
                r.getOutputStream().write(toque.toString().getBytes(StandardCharsets.UTF_8));
            }
            int s = r.getResponseCode();
            if (s == 401) {
                esquecer();
                return true;
            }
            if (s != 200) return false;
            JSONObject novo = new JSONObject(new String(tudo(r.getInputStream()), StandardCharsets.UTF_8));
            // Saiu da conta enquanto a resposta vinha: ela não vale mais.
            if (!token.equals(new Sessao(c).ler())) return true;
            dados.edit().putString("confirmado", novo.toString()).apply();
            JSONArray avisos = novo.optJSONArray("reminders");
            if (avisos != null) Lembretes.tratar(c, avisos, atrasados);
            return true;
        } catch (IOException | JSONException e) {
            return false;
        } finally {
            if (r != null) r.disconnect();
        }
    }

    static byte[] tudo(InputStream i) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] b = new byte[8192];
        for (int n; (n = i.read(b)) > 0; ) o.write(b, 0, n);
        return o.toByteArray();
    }

    /** O resumo como fica depois do toque, para o widget responder na hora. A resposta da API corrige o resto. */
    static JSONObject aplicar(JSONObject resumo, JSONObject t) throws JSONException {
        JSONObject r = new JSONObject(resumo.toString());
        String id = t.getString("id"), tipo = t.getString("type");
        if (tipo.equals("task")) {
            JSONObject x = achar(r.getJSONArray("tasks"), id);
            if (x != null) x.put("done", t.getBoolean("done"));
            return r;
        }
        double soma = t.optDouble("amount", 0);
        JSONObject q = achar(r.getJSONArray("quantities"), id);
        if (q != null) q.put("value", q.getDouble("value") + soma);
        JSONObject h = achar(r.getJSONArray("habits"), id);
        if (h == null) return r;
        boolean livre = h.isNull("goal");
        double antes = h.getDouble("value"), v = tipo.equals("clear") ? 0 : antes + soma;
        double meta = livre ? 0 : h.getDouble("goal");
        double parte = livre ? (v > 0 ? 1 : 0) : Math.min(1, v / meta);
        h.put("value", v);
        for (String k : new String[] { "week", "month" }) {
            JSONArray a = h.getJSONArray(k);
            a.put(a.length() - 1, parte);
        }
        int era = !livre && antes >= meta ? 1 : 0, eh = !livre && v >= meta ? 1 : 0;
        h.put("done", h.getDouble("done") + (livre ? v - antes : eh - era));
        return r;
    }

    private static JSONObject achar(JSONArray a, String id) throws JSONException {
        for (int i = 0; i < a.length(); i++) if (a.getJSONObject(i).getString("id").equals(id)) return a.getJSONObject(i);
        return null;
    }

    /** UUIDv7, como o `uuidv7()` das telas. */
    static String uuid() {
        byte[] b = new byte[16];
        new SecureRandom().nextBytes(b);
        long agora = System.currentTimeMillis();
        for (int i = 0; i < 6; i++) b[i] = (byte) (agora >>> (40 - 8 * i));
        b[6] = (byte) ((b[6] & 0x0f) | 0x70);
        b[8] = (byte) ((b[8] & 0x3f) | 0x80);
        StringBuilder s = new StringBuilder();
        for (int i = 0; i < 16; i++) {
            if (i == 4 || i == 6 || i == 8 || i == 10) s.append('-');
            s.append(String.format("%02x", b[i]));
        }
        return s.toString();
    }
}
