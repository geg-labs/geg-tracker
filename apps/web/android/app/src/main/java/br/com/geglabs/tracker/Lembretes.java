package br.com.geglabs.tracker;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.service.notification.StatusBarNotification;
import android.widget.Toast;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Predicate;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Os lembretes (ADR 29). A API manda a lista dos próximos avisos junto com o resumo dos widgets; aqui fica a última lista e
 * um único alarme, para o próximo. Na hora, ele pergunta à API se ainda vale (já feita, mudou de dia); sem internet, toca
 * o que tem.
 */
public final class Lembretes extends BroadcastReceiver {

    private static final String TOCAR = "br.com.geglabs.tracker.TOCAR";
    private static final String FEITO = "br.com.geglabs.tracker.FEITO";
    private static final String ADIAR = "br.com.geglabs.tracker.ADIAR";
    private static final String CANAL = "lembretes";
    private static final int AVISO = 1, TAREFA = 1;
    private static final long HORA = 3_600_000L;
    /** Celular desligado por mais tempo que isto: o aviso já não ajuda. */
    private static final long VELHO = 12 * HORA;
    /** Quanto o alarme espera a API antes de tocar com o que tem. O Android dá 10 s para tudo. */
    private static final long ESPERA = 3500;

    /** De hora em hora, com internet: o que foi marcado no site chega ao celular mesmo com o app fechado. */
    public static class Busca extends JobService {

        @Override
        public boolean onStartJob(JobParameters p) {
            Widgets.FILA.execute(() -> {
                Widgets.buscar(this, true);
                Agenda.atualizar(this);
                jobFinished(p, false);
            });
            return true;
        }

        @Override
        public boolean onStopJob(JobParameters p) {
            return true;
        }
    }

    @Override
    public void onReceive(Context c, Intent i) {
        String acao = String.valueOf(i.getAction());
        PendingResult r = goAsync();
        AtomicBoolean foi = new AtomicBoolean();
        Runnable fim = () -> {
            if (foi.compareAndSet(false, true)) r.finish();
        };
        Handler relogio = new Handler(Looper.getMainLooper());
        relogio.postDelayed(fim, 9000);
        if (acao.equals(FEITO) || acao.equals(ADIAR)) {
            JSONObject x = objeto(i.getStringExtra("aviso"));
            if (x == null) {
                fim.run();
                return;
            }
            NotificationManagerCompat.from(c).cancel(x.optString("key"), AVISO);
            if (acao.equals(ADIAR)) {
                adiar(c, x);
                fim.run();
            } else feito(c, x, fim);
            return;
        }
        // Alarme, celular ligado ou app atualizado (os dois últimos apagam os alarmes).
        boolean tocar = acao.equals(TOCAR);
        relogio.postDelayed(
            () -> {
                tratar(c, null, true);
                // O Android só entrega o toque num botão do aviso depois deste terminar: aviso na tela, está livre.
                if (tocar) fim.run();
            },
            tocar ? ESPERA : 0
        );
        Widgets.FILA.execute(() -> {
            Widgets.buscar(c, true);
            tratar(c, null, true);
            fim.run();
        });
    }

    private static void feito(Context c, JSONObject x, Runnable fim) {
        Widgets.registrar(c, x.optJSONObject("tap"), (ok) -> {
            if (!ok) mostrar(c, x);
            fim.run();
        });
    }

    private static synchronized void adiar(Context c, JSONObject x) {
        try {
            JSONArray a = lista(c, "adiados");
            a.put(new JSONObject(x.toString()).put("at", System.currentTimeMillis() + HORA));
            dados(c).edit().putString("adiados", a.toString()).apply();
            programar(c);
            new Handler(Looper.getMainLooper()).post(() -> Toast.makeText(c, "Aviso de novo em 1 hora", Toast.LENGTH_SHORT).show());
        } catch (JSONException e) {
            // Aviso de outra versão do app.
        }
    }

    /**
     * Toca o que chegou a hora, tira da tela o que deixou de valer e marca o próximo alarme. `nova`: a lista que acabou de
     * vir da API, se veio. `atrasados`: toca também o que só apareceu agora, com a hora já passada (marcado no site há
     * pouco); falso quando quem mudou foi este app, porque aí a pessoa viu a hora ao marcar.
     */
    static synchronized void tratar(Context c, JSONArray nova, boolean atrasados) {
        SharedPreferences d = dados(c);
        long agora = System.currentTimeMillis();
        JSONArray velha = lista(c, "lista");
        Set<String> valem = nova == null ? null : chaves(nova);
        // Dois relógios: até quando os conhecidos já tocaram, e desde quando não vinha uma lista (sem internet, só o primeiro anda).
        tocar(c, velha, d.getLong("visto", agora), agora, (k) -> valem == null || valem.contains(k));
        if (atrasados && nova != null) {
            Set<String> conhecidas = chaves(velha);
            tocar(c, nova, d.getLong("lida", agora), agora, (k) -> !conhecidas.contains(k));
        }
        JSONArray adiados = new JSONArray(), antes = lista(c, "adiados");
        for (int i = 0; i < antes.length(); i++) {
            JSONObject x = antes.optJSONObject(i);
            if (valem != null && !valem.contains(x.optString("key"))) continue;
            if (x.optLong("at") > agora) adiados.put(x);
            else if (x.optLong("at") > agora - VELHO) mostrar(c, x);
        }
        if (valem != null)
            for (StatusBarNotification n : c.getSystemService(NotificationManager.class).getActiveNotifications())
                if (n.getId() == AVISO && !valem.contains(n.getTag())) NotificationManagerCompat.from(c).cancel(n.getTag(), n.getId());
        d
            .edit()
            .putLong("visto", agora)
            .putLong("lida", nova == null ? d.getLong("lida", agora) : agora)
            .putString("lista", (nova == null ? velha : nova).toString())
            .putString("adiados", adiados.toString())
            .apply();
        programar(c);
        buscarDeHoraEmHora(c);
    }

    private static void tocar(Context c, JSONArray a, long desde, long agora, Predicate<String> vale) {
        for (int i = 0; i < a.length(); i++) {
            JSONObject x = a.optJSONObject(i);
            long hora = x.optLong("at");
            if (hora > desde && hora <= agora && hora >= agora - VELHO && vale.test(x.optString("key"))) mostrar(c, x);
        }
    }

    /** Saiu da conta: nada dela toca nem fica na tela. */
    static synchronized void esquecer(Context c) {
        dados(c).edit().clear().apply();
        c.getSystemService(AlarmManager.class).cancel(alarme(c));
        c.getSystemService(JobScheduler.class).cancel(TAREFA);
        NotificationManagerCompat.from(c).cancelAll();
    }

    /** Os avisos aparecem? Falso sem a permissão, ou com o app ou o canal desligado nos ajustes do Android. */
    static boolean pode(Context c) {
        NotificationChannel k = canal(c);
        return NotificationManagerCompat.from(c).areNotificationsEnabled() && k.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    /* ------------------------------------------------------------------ por dentro */

    private static SharedPreferences dados(Context c) {
        return c.getSharedPreferences("lembretes", Context.MODE_PRIVATE);
    }

    private static JSONArray lista(Context c, String chave) {
        try {
            return new JSONArray(dados(c).getString(chave, "[]"));
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    private static JSONObject objeto(String s) {
        try {
            return new JSONObject(String.valueOf(s));
        } catch (JSONException e) {
            return null;
        }
    }

    private static Set<String> chaves(JSONArray a) {
        Set<String> s = new HashSet<>();
        for (int i = 0; i < a.length(); i++) s.add(a.optJSONObject(i).optString("key"));
        return s;
    }

    private static PendingIntent alarme(Context c) {
        Intent i = new Intent(c, Lembretes.class).setAction(TOCAR).addFlags(Intent.FLAG_RECEIVER_FOREGROUND);
        return PendingIntent.getBroadcast(c, 0, i, Widgets.MODO);
    }

    /** Um alarme só, para o próximo aviso. Na hora exata, mesmo com o celular parado há tempo. */
    @SuppressLint("MissingPermission")
    private static void programar(Context c) {
        long agora = System.currentTimeMillis(), proximo = Long.MAX_VALUE;
        for (String k : new String[] { "lista", "adiados" }) {
            JSONArray a = lista(c, k);
            for (int i = 0; i < a.length(); i++) {
                long hora = a.optJSONObject(i).optLong("at");
                if (hora > agora) proximo = Math.min(proximo, hora);
            }
        }
        AlarmManager m = c.getSystemService(AlarmManager.class);
        if (proximo == Long.MAX_VALUE) m.cancel(alarme(c));
        else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !m.canScheduleExactAlarms())
            m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, proximo, alarme(c));
        else m.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, proximo, alarme(c));
    }

    @SuppressLint("MissingPermission")
    private static void buscarDeHoraEmHora(Context c) {
        JobScheduler s = c.getSystemService(JobScheduler.class);
        if (s.getPendingJob(TAREFA) != null) return;
        s.schedule(
            new JobInfo.Builder(TAREFA, new ComponentName(c, Busca.class))
                .setPeriodic(HORA)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPersisted(true)
                .build()
        );
    }

    private static NotificationChannel canal(Context c) {
        NotificationManager m = c.getSystemService(NotificationManager.class);
        NotificationChannel k = m.getNotificationChannel(CANAL);
        if (k != null) return k;
        k = new NotificationChannel(CANAL, "Lembretes", NotificationManager.IMPORTANCE_HIGH);
        k.setDescription("A hora que você marcou em tarefas e hábitos.");
        m.createNotificationChannel(k);
        return k;
    }

    private static void mostrar(Context c, JSONObject x) {
        canal(c);
        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) return;
        String chave = x.optString("key"), texto = x.optString("text");
        Uri u = Uri.parse("geg://aviso/" + Uri.encode(chave));
        Intent abrir = new Intent(c, MainActivity.class).setAction(Intent.ACTION_VIEW).setData(u).putExtra("ir", x.optString("go"));
        NotificationCompat.Builder n = new NotificationCompat.Builder(c, CANAL)
            .setSmallIcon(R.drawable.aviso)
            .setContentTitle(x.optString("title"))
            .setContentIntent(PendingIntent.getActivity(c, 0, abrir, Widgets.MODO))
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setWhen(x.optLong("at"))
            .setShowWhen(true);
        if (!texto.isEmpty()) n.setContentText(texto);
        try {
            n.setColor(Color.parseColor(new WidgetDados(c).aparencia().optString("base")));
        } catch (IllegalArgumentException e) {
            n.setColor(c.getColor(R.color.marca));
        }
        JSONObject toque = x.optJSONObject("tap");
        if (toque != null) n.addAction(0, toque.optString("type").equals("task") ? "Concluir" : "Feito", acao(c, FEITO, u, x));
        n.addAction(0, "Em 1 hora", acao(c, ADIAR, u, x));
        NotificationManagerCompat.from(c).notify(chave, AVISO, n.build());
    }

    private static PendingIntent acao(Context c, String acao, Uri u, JSONObject x) {
        Intent i = new Intent(c, Lembretes.class)
            .setAction(acao)
            .setData(u)
            .putExtra("aviso", x.toString())
            .addFlags(Intent.FLAG_RECEIVER_FOREGROUND);
        return PendingIntent.getBroadcast(c, 0, i, Widgets.MODO);
    }
}
