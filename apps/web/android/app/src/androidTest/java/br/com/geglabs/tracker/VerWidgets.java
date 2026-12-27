package br.com.geglabs.tracker;

import android.app.Activity;
import android.app.Instrumentation;
import android.app.NotificationManager;
import android.appwidget.AppWidgetHost;
import android.appwidget.AppWidgetHostView;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.os.Bundle;
import android.service.notification.StatusBarNotification;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ImageView;
import android.widget.TextView;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Põe os dez widgets de verdade numa tela inicial de mentira, com dados de exemplo, toca num deles e guarda uma imagem de
 * cada um; depois faz um lembrete tocar. Roda com `widgets.sh`. É uma Instrumentation direta: não precisa de biblioteca de testes.
 */
public class VerWidgets extends Instrumentation {

    @Override
    public void onCreate(Bundle b) {
        super.onCreate(b);
        start();
    }

    @Override
    public void onStart() {
        Bundle r = new Bundle();
        try {
            r.putString("widget", String.valueOf(ver()));
            lembretes();
            agenda();
            finish(Activity.RESULT_OK, r);
        } catch (Throwable e) {
            r.putString("erro", Log.getStackTraceString(e).replace('\n', '~'));
            finish(Activity.RESULT_CANCELED, r);
        }
    }

    private static void exige(boolean certo, String oque) {
        if (!certo) throw new AssertionError(oque);
    }

    private int ver() throws Exception {
        Context c = getTargetContext();
        WidgetDados d = new WidgetDados(c);
        // Um endereço que não responde: o toque aparece na hora e, sem resposta, volta atrás.
        d.guardarAparencia(d.aparencia().put("api", "https://10.255.255.1").toString());
        new Sessao(c).guardar("teste");
        String dia = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).format(new Date());
        String resumo;
        try (InputStream i = getContext().getAssets().open("resumo.json")) {
            byte[] b = new byte[i.available()];
            exige(i.read(b) == b.length, "dados de exemplo");
            resumo = new JSONObject(new String(b, "UTF-8")).put("day", dia).toString();
        }
        c.getSharedPreferences("widgets", 0).edit().putString("resumo", resumo).putString("confirmado", resumo).commit();

        AppWidgetManager m = AppWidgetManager.getInstance(c);
        AppWidgetHost h = new AppWidgetHost(c, 7);
        runOnMainSync(h::startListening);
        float dens = c.getResources().getDisplayMetrics().density;
        Map<String, AppWidgetHostView> vistas = new LinkedHashMap<>();
        String[] fundos = { "neutro", "cobra", "cor" };
        Map<String, Integer> ids = new LinkedHashMap<>();
        int n = 0, um = 0;
        for (Map.Entry<Class<? extends Widgets>, String> e : Widgets.TIPOS.entrySet()) {
            int id = h.allocateAppWidgetId();
            float[] t = Widgets.tamanho(e.getValue());
            Bundle o = new Bundle();
            o.putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, (int) t[0]);
            o.putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, (int) t[0] + 200);
            o.putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, Math.max(40, (int) (t[1] * 0.7f)));
            o.putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, (int) t[1]);
            d.escolher(id, fundos[n++ % 3], null);
            exige(m.bindAppWidgetIdIfAllowed(id, new ComponentName(c, e.getKey()), o), "não pôs " + e.getValue());
            if (e.getValue().equals("hab_um")) um = id;
            ids.put(e.getValue(), id);
        }
        File pasta = c.getExternalFilesDir(null);
        for (Map.Entry<String, Integer> e : ids.entrySet()) {
            float[] t = Widgets.tamanho(e.getKey());
            int w = Math.round(t[0] * dens), a = Math.round(t[1] * dens);
            Bitmap b = Bitmap.createBitmap(w, a, Bitmap.Config.ARGB_8888);
            // Até 20 s para aparecer. A peça é refeita a cada olhada: no Android 10, esta tela inicial não recebe os redesenhos.
            for (int i = 0; i < 40 && b.getPixel(w / 2, a - 4) == 0; i++) {
                Thread.sleep(500);
                runOnMainSync(() -> {
                    AppWidgetHostView v = h.createView(c, e.getValue(), m.getAppWidgetInfo(e.getValue()));
                    v.setPadding(0, 0, 0, 0);
                    medir(v, w, a);
                    v.draw(new Canvas(b));
                    vistas.put(e.getKey(), v);
                });
            }
            exige(b.getPixel(w / 2, a - 4) != 0, "vazio: " + e.getKey() + arvore(vistas.get(e.getKey()), 0));
            try (FileOutputStream f = new FileOutputStream(new File(pasta, e.getKey() + ".png"))) {
                b.compress(Bitmap.CompressFormat.PNG, 100, f);
            }
        }

        // Concluir a primeira tarefa: na hora ela fica feita; sem resposta do servidor, volta.
        AppWidgetHostView lista = vistas.get("hoje_lista");
        // Um redesenho no meio do caminho troca as peças: mede de novo antes de olhar.
        runOnMainSync(() -> medir(lista, Math.round(340 * dens), Math.round(262 * dens)));
        ViewGroup zonas = lista.findViewById(R.id.zonas);
        View alvo = null;
        for (int i = 0; i < zonas.getChildCount(); i++) {
            View z = zonas.getChildAt(i).findViewById(R.id.zona);
            if (String.valueOf(z.getContentDescription()).startsWith("Concluir")) {
                alvo = z;
                break;
            }
        }
        exige(alvo != null, "sem área de toque para concluir");
        exige(Math.round(alvo.getWidth() / dens) == 48 && Math.round(alvo.getHeight() / dens) == 44, "tamanho do toque: " + alvo.getWidth() + "x" + alvo.getHeight());
        View fim = alvo;
        runOnMainSync(fim::performClick);
        boolean marcou = false;
        for (int i = 0; i < 30 && !marcou; i++) {
            Thread.sleep(100);
            marcou = feita(d);
        }
        exige(marcou, "o toque não marcou");
        for (int i = 0; i < 100 && feita(d); i++) Thread.sleep(100);
        exige(!feita(d), "sem conexão, o toque devia voltar atrás");
        return um;
    }

    /** Um aviso toca pelo alarme, com a API fora do ar; "Em 1 hora" o guarda e, feito em outro lugar, ele some. */
    private void lembretes() throws Exception {
        Context c = getTargetContext();
        exige(Lembretes.pode(c), "sem permissão para avisar");
        long agora = System.currentTimeMillis();
        JSONArray lista = new JSONArray()
            .put(aviso("a", "Pagar o aluguel", "Vence hoje", agora + 4000))
            .put(aviso("b", "Ler antes de dormir", "", agora + 4000))
            .put(aviso("c", "Depois", "", agora + 3_600_000));
        Lembretes.tratar(c, lista, false);
        exige(avisos(c).length == 0, "tocou antes da hora");
        for (int i = 0; i < 60 && avisos(c).length < 2; i++) Thread.sleep(500);
        StatusBarNotification[] a = avisos(c);
        exige(a.length == 2, "avisos na tela: " + a.length);
        StatusBarNotification b = a[0].getTag().equals("b") ? a[0] : a[1];
        exige("Ler antes de dormir".contentEquals(b.getNotification().extras.getCharSequence("android.title")), "título do aviso");
        exige(b.getNotification().actions.length == 2, "botões do aviso");
        b.getNotification().actions[1].actionIntent.send();
        for (int i = 0; i < 80 && avisos(c).length > 1; i++) Thread.sleep(250);
        exige(avisos(c).length == 1, "o adiado ficou na tela");
        String adiados = c.getSharedPreferences("lembretes", 0).getString("adiados", "");
        exige(new JSONArray(adiados).length() == 1, "não guardou o adiado: " + adiados);
        Lembretes.tratar(c, new JSONArray().put(lista.get(0)), false);
        exige(avisos(c).length == 1, "o aviso que ainda vale saiu da tela");
        exige(c.getSharedPreferences("lembretes", 0).getString("adiados", "").equals("[]"), "o adiado já feito ficou");
        Lembretes.tratar(c, new JSONArray(), false);
        for (int i = 0; i < 20 && avisos(c).length > 0; i++) Thread.sleep(250);
        exige(avisos(c).length == 0, "o aviso já feito ficou na tela");
        // Marcado no site com a hora já passada: a busca em segundo plano ainda avisa, e estes ficam para a imagem.
        Thread.sleep(1200);
        // Um alarme sem internet no meio do caminho não faz esquecer o que ainda não chegou.
        Lembretes.tratar(c, null, true);
        long ha = System.currentTimeMillis() - 1000;
        Lembretes.tratar(c, new JSONArray().put(aviso("a", "Pagar o aluguel", "Vence hoje", ha)).put(aviso("b", "Ler antes de dormir", "", ha)), true);
        for (int i = 0; i < 20 && avisos(c).length < 2; i++) Thread.sleep(250);
        exige(avisos(c).length == 2, "o atrasado não tocou");
    }

    /** `widgets.sh` pôs uma agenda no celular, com um evento de dois dias inteiros e um com hora: só o primeiro entra. */
    private void agenda() throws Exception {
        Context c = getTargetContext();
        exige(Agenda.pode(c), "sem permissão para ler a agenda");
        JSONArray a = Agenda.agendas(c);
        String id = null;
        for (int i = 0; i < a.length(); i++) if (a.getJSONObject(i).getString("name").equals("GegTeste")) id = a.getJSONObject(i).getString("id");
        exige(id != null, "agendas: " + a);
        JSONArray e = Agenda.eventos(c);
        exige(e.length() == 1, "eventos: " + e);
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT);
        f.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
        long agora = System.currentTimeMillis();
        JSONObject x = e.getJSONObject(0);
        exige(x.getString("title").equals("Viagem"), "título: " + x);
        exige(x.getString("start").equals(f.format(new Date(agora + 86_400_000L))), "começo: " + x);
        exige(x.getString("end").equals(f.format(new Date(agora + 2 * 86_400_000L))), "fim: " + x);
        Agenda.escolher(c, new java.util.HashSet<>());
        exige(Agenda.eventos(c).length() == 0, "agenda desmarcada ainda aparece");
    }

    private static JSONObject aviso(String chave, String titulo, String texto, long hora) throws Exception {
        JSONObject toque = new JSONObject().put("type", "task").put("id", chave).put("day", "2000-01-01").put("done", true).put("repeats", false);
        return new JSONObject().put("key", chave).put("at", hora).put("title", titulo).put("text", texto).put("tap", toque).put("go", "habitos");
    }

    private static StatusBarNotification[] avisos(Context c) {
        return java.util.Arrays.stream(c.getSystemService(NotificationManager.class).getActiveNotifications())
            // O Android junta vários avisos sob um resumo, que conta como mais um: o id dele é outro.
            .filter((n) -> n.getId() == 1)
            .toArray(StatusBarNotification[]::new);
    }

    private static void medir(View v, int w, int h) {
        v.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY));
        v.layout(0, 0, w, h);
    }

    /** As peças de um widget que não apareceu. */
    private static String arvore(View v, int nivel) {
        StringBuilder s = new StringBuilder(" ").append(nivel).append(v.getClass().getSimpleName()).append(v.getWidth()).append("x").append(v.getHeight());
        if (v instanceof ImageView) s.append(((ImageView) v).getDrawable() == null ? " sem imagem" : " com imagem");
        if (v instanceof TextView) s.append(" ").append(((TextView) v).getText());
        if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) s.append(arvore(((ViewGroup) v).getChildAt(i), nivel + 1));
        return s.toString();
    }

    private static boolean feita(WidgetDados d) throws Exception {
        return d.resumo().getJSONArray("tasks").getJSONObject(0).getBoolean("done");
    }
}
