package br.com.geglabs.tracker;

import android.app.Activity;
import android.app.Instrumentation;
import android.appwidget.AppWidgetHost;
import android.appwidget.AppWidgetHostView;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import org.json.JSONObject;

/**
 * Põe os dez widgets de verdade numa tela inicial de mentira, com dados de exemplo, toca num deles e guarda uma imagem de
 * cada um. Roda com `widgets.sh`. É uma Instrumentation direta: não precisa de biblioteca de testes.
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
            runOnMainSync(() -> {
                AppWidgetHostView v = h.createView(c, id, m.getAppWidgetInfo(id));
                v.setPadding(0, 0, 0, 0);
                vistas.put(e.getValue(), v);
            });
        }
        File pasta = c.getExternalFilesDir(null);
        for (Map.Entry<String, AppWidgetHostView> e : vistas.entrySet()) {
            float[] t = Widgets.tamanho(e.getKey());
            int w = Math.round(t[0] * dens), a = Math.round(t[1] * dens);
            Bitmap b = Bitmap.createBitmap(w, a, Bitmap.Config.ARGB_8888);
            // O primeiro aviso segura os outros até a rede desistir: cada um tem até 20 s para aparecer.
            for (int i = 0; i < 40 && b.getPixel(w / 2, a - 4) == 0; i++) {
                Thread.sleep(500);
                runOnMainSync(() -> {
                    AppWidgetHostView v = e.getValue();
                    v.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(a, View.MeasureSpec.EXACTLY));
                    v.layout(0, 0, w, a);
                    v.draw(new Canvas(b));
                });
            }
            exige(b.getPixel(w / 2, a - 4) != 0, "vazio: " + e.getKey());
            try (FileOutputStream f = new FileOutputStream(new File(pasta, e.getKey() + ".png"))) {
                b.compress(Bitmap.CompressFormat.PNG, 100, f);
            }
        }

        // Concluir a primeira tarefa: na hora ela fica feita; sem resposta do servidor, volta.
        ViewGroup zonas = vistas.get("hoje_lista").findViewById(R.id.zonas);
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

    private static boolean feita(WidgetDados d) throws Exception {
        return d.resumo().getJSONArray("tasks").getJSONObject(0).getBoolean("done");
    }
}
