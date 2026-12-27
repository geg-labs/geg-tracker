package br.com.geglabs.tracker;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.res.Resources;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.widget.RemoteViews;
import android.widget.Toast;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Consumer;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Os widgets da tela inicial (ADR 28). Cada versão é uma subclasse, porque é assim que o Android as lista na hora de
 * escolher. O desenho é do `WidgetDesenho`; por cima da imagem ficam áreas invisíveis que recebem os toques.
 */
public abstract class Widgets extends AppWidgetProvider {

    public static class HojeLista extends Widgets {}

    public static class HojeDia extends Widgets {}

    public static class HabitosAneis extends Widgets {}

    public static class HabitosSemana extends Widgets {}

    public static class HabitosUm extends Widgets {}

    public static class ObjetivosBarras extends Widgets {}

    public static class ObjetivosMes extends Widgets {}

    public static class ObjetivosRegistrar extends Widgets {}

    public static class NovaBotao extends Widgets {}

    public static class NovaBarra extends Widgets {}

    static final Map<Class<? extends Widgets>, String> TIPOS = new LinkedHashMap<>();

    static {
        TIPOS.put(HojeLista.class, "hoje_lista");
        TIPOS.put(HojeDia.class, "hoje_dia");
        TIPOS.put(HabitosAneis.class, "hab_aneis");
        TIPOS.put(HabitosSemana.class, "hab_semana");
        TIPOS.put(HabitosUm.class, "hab_um");
        TIPOS.put(ObjetivosBarras.class, "obj_barras");
        TIPOS.put(ObjetivosMes.class, "obj_mes");
        TIPOS.put(ObjetivosRegistrar.class, "obj_registrar");
        TIPOS.put(NovaBotao.class, "nova_botao");
        TIPOS.put(NovaBarra.class, "nova_barra");
    }

    private static final String TOQUE = "br.com.geglabs.tracker.TOQUE";
    /** Uma ida à rede por vez, na ordem dos toques. */
    static final ExecutorService FILA = Executors.newSingleThreadExecutor();
    /** Toques que ainda não foram respondidos: até o último, vale o que está na tela. */
    private static final AtomicInteger ESPERANDO = new AtomicInteger();

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        // O Android avisa um tipo de widget por vez, e só depois de o anterior terminar: o primeiro já cuida de todos.
        boolean primeiro = System.currentTimeMillis() - buscou > 20_000;
        if (primeiro) desenharTodos(c);
        else for (int id : ids) desenhar(c, m, id);
        // Os botões de nova tarefa não têm dados.
        if (!primeiro || TIPOS.get(getClass()).startsWith("nova")) return;
        buscou = System.currentTimeMillis();
        Runnable fim = fim();
        FILA.execute(() -> {
            buscar(c, true);
            fim.run();
        });
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle opcoes) {
        desenhar(c, m, id);
    }

    @Override
    public void onDeleted(Context c, int[] ids) {
        for (int id : ids) new WidgetDados(c).tirar(id);
    }

    @Override
    public void onReceive(Context c, Intent i) {
        if (!TOQUE.equals(i.getAction())) {
            super.onReceive(c, i);
            return;
        }
        try {
            String s = i.getStringExtra("toque");
            if (s == null) return;
            JSONObject toque = new JSONObject(s);
            Runnable fim = fim();
            registrar(c, toque, (ok) -> fim.run());
        } catch (JSONException e) {
            // Toque de outra versão do app.
        }
    }

    /** Mostra o toque na hora e o manda para a API; `depois` recebe se deu certo. Serve também ao botão de um aviso. */
    static void registrar(Context c, JSONObject toque, Consumer<Boolean> depois) {
        WidgetDados dados = new WidgetDados(c);
        JSONObject antes = dados.resumo();
        try {
            if (toque.getString("type").equals("add")) toque.put("entryId", WidgetDados.uuid());
            // Um aviso de ontem não muda os números de hoje.
            if (antes != null && toque.optString("day").equals(antes.optString("day"))) {
                dados.mostrar(WidgetDados.aplicar(antes, toque));
                desenharTodos(c);
            }
        } catch (JSONException e) {
            depois.accept(false);
            return;
        }
        ESPERANDO.incrementAndGet();
        FILA.execute(() -> {
            boolean ok = dados.pedir(toque, true);
            // Vêm outros toques atrás: a resposta deste ainda não os conhece, então a tela fica como está.
            if (ESPERANDO.decrementAndGet() == 0) dados.valer();
            if (!ok)
                new Handler(Looper.getMainLooper()).post(() ->
                    Toast.makeText(c, "Sem conexão: o toque não foi registrado", Toast.LENGTH_LONG).show()
                );
            desenharTodos(c);
            depois.accept(ok);
        });
    }

    /**
     * Segura o processo enquanto a rede responde, mas pouco: o Android só entrega o toque seguinte depois deste terminar. A
     * resposta que demorar mais ainda chega, com o processo em segundo plano.
     */
    private Runnable fim() {
        PendingResult r = goAsync();
        AtomicBoolean foi = new AtomicBoolean();
        Runnable f = () -> {
            if (foi.compareAndSet(false, true)) r.finish();
        };
        new Handler(Looper.getMainLooper()).postDelayed(f, 2500);
        return f;
    }

    private static volatile long buscou = 0;

    static void buscar(Context c, boolean atrasados) {
        buscou = System.currentTimeMillis();
        WidgetDados d = new WidgetDados(c);
        d.pedir(null, atrasados);
        if (ESPERANDO.get() == 0) d.valer();
        desenharTodos(c);
    }

    /** O app mudou algo: busca de novo, para os widgets e os lembretes. `espera`: o app ainda pode estar salvando. */
    static void atualizar(Context c, long espera) {
        Context app = c.getApplicationContext();
        FILA.execute(() -> {
            try {
                Thread.sleep(espera);
            } catch (InterruptedException e) {
                return;
            }
            buscar(app, false);
        });
    }

    static void desenharTodos(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        for (Class<?> k : TIPOS.keySet()) for (int id : m.getAppWidgetIds(new ComponentName(c, k))) desenhar(c, m, id);
    }

    static String tipoDe(AppWidgetManager m, int id) {
        if (m.getAppWidgetInfo(id) == null) return null;
        String nome = m.getAppWidgetInfo(id).provider.getClassName();
        for (Map.Entry<Class<? extends Widgets>, String> e : TIPOS.entrySet()) if (e.getKey().getName().equals(nome)) return e.getValue();
        return null;
    }

    private static void desenhar(Context c, AppWidgetManager m, int id) {
        String tipo = tipoDe(m, id);
        if (tipo == null) return;
        WidgetDados d = new WidgetDados(c);
        m.updateAppWidget(id, views(c, m, id, tipo, d.fundo(id, tipo), d.habito(id)));
    }

    /** Em pé o widget é estreito e alto; deitado, largo e baixo: um desenho para cada. */
    static RemoteViews views(Context c, AppWidgetManager m, int id, String tipo, String fundo, String habito) {
        Bundle o = m.getAppWidgetOptions(id);
        float[] em = tamanho(tipo);
        float w0 = lado(o, AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, em[0]);
        float w1 = lado(o, AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, w0);
        float h0 = lado(o, AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, em[1]);
        float h1 = lado(o, AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, h0);
        RemoteViews emPe = desenho(c, id, tipo, fundo, habito, w0, h1, 0);
        if (w1 == w0 && h1 == h0) return emPe;
        return new RemoteViews(desenho(c, id, tipo, fundo, habito, w1, h0, 1), emPe);
    }

    private static float lado(Bundle o, String chave, float senao) {
        int v = o == null ? 0 : o.getInt(chave);
        return v > 0 ? v : senao;
    }

    /** Tamanho em dp antes de o sistema dizer o de verdade. */
    static float[] tamanho(String tipo) {
        switch (tipo) {
            case "hoje_lista":
            case "hoje_dia":
                return new float[] { 340, 262 };
            case "hab_aneis":
            case "nova_barra":
                return new float[] { 340, 82 };
            case "hab_um":
            case "obj_mes":
                return new float[] { 172, 172 };
            case "nova_botao":
                return new float[] { 78, 78 };
            default:
                return new float[] { 340, 172 };
        }
    }

    static RemoteViews desenho(Context c, int id, String tipo, String fundo, String habito, float w, float h, int vez) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
        Resources r = c.getResources();
        float dens = r.getDisplayMetrics().density;
        float raio = 22;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S)
            raio = r.getDimension(android.R.dimen.system_app_widget_background_radius) / dens;
        WidgetDados d = new WidgetDados(c);
        Typeface media = r.getFont(R.font.jakarta_media), forte = r.getFont(R.font.jakarta_forte);
        float letra = Math.min(1.15f, Math.max(0.9f, r.getConfiguration().fontScale));
        // Imagens muito grandes passam do limite do sistema para um widget.
        float escala = Math.min(dens, (float) Math.sqrt(1_400_000f / (w * h)));
        JSONObject resumo = d.resumo();
        WidgetDesenho z = new WidgetDesenho(resumo, d.aparencia(), fundo, media, forte, w, h, escala, raio, letra, deHoje(resumo));
        try {
            v.setImageViewBitmap(R.id.desenho, z.desenhar(tipo, habito));
        } catch (JSONException e) {
            // Resumo de outra versão do app: o próximo já vem certo.
            z = new WidgetDesenho(null, d.aparencia(), fundo, media, forte, w, h, escala, raio, letra, true);
            try {
                v.setImageViewBitmap(R.id.desenho, z.desenhar(tipo, habito));
            } catch (JSONException nunca) {
                return v;
            }
        }
        v.removeAllViews(R.id.zonas);
        int n = 0;
        for (WidgetDesenho.Zona q : z.zonas) {
            RemoteViews a = new RemoteViews(c.getPackageName(), R.layout.widget_zona);
            a.setViewPadding(
                R.id.zona_fora,
                Math.round(q.onde.left * dens),
                Math.round(q.onde.top * dens),
                Math.max(0, Math.round((w - q.onde.right) * dens)),
                Math.max(0, Math.round((h - q.onde.bottom) * dens))
            );
            a.setContentDescription(R.id.zona, q.fala.isEmpty() ? z.fala : q.fala);
            // O endereço distingue um toque do outro; os extras sozinhos não distinguem.
            Uri u = Uri.parse("geg://widget/" + id + "/" + vez + "/" + n++);
            a.setOnClickPendingIntent(R.id.zona, q.toque != null ? registrar(c, tipo, u, q.toque) : abrir(c, u, q.abre));
            v.addView(R.id.zonas, a);
        }
        return v;
    }

    /** O dia do widget é o de hoje, pelo relógio do aparelho? De madrugada valem os dois. */
    private static boolean deHoje(JSONObject resumo) {
        if (resumo == null) return true;
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT);
        long agora = System.currentTimeMillis();
        String dia = resumo.optString("day");
        return dia.equals(f.format(new Date(agora))) || dia.equals(f.format(new Date(agora - 6 * 3_600_000L)));
    }

    static final int MODO = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;

    private static PendingIntent registrar(Context c, String tipo, Uri u, JSONObject toque) {
        Class<?> k = HojeLista.class;
        for (Map.Entry<Class<? extends Widgets>, String> e : TIPOS.entrySet()) if (e.getValue().equals(tipo)) k = e.getKey();
        Intent i = new Intent(c, k)
            .setAction(TOQUE)
            .setData(u)
            .putExtra("toque", toque.toString())
            .addFlags(Intent.FLAG_RECEIVER_FOREGROUND);
        return PendingIntent.getBroadcast(c, 0, i, MODO);
    }

    private static PendingIntent abrir(Context c, Uri u, String onde) {
        Intent i = new Intent(c, MainActivity.class).setAction(Intent.ACTION_VIEW).setData(u).putExtra("ir", onde);
        return PendingIntent.getActivity(c, 0, i, MODO);
    }
}
