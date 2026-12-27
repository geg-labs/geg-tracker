package br.com.geglabs.tracker;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.RemoteViews;
import android.widget.ScrollView;
import android.widget.TextView;
import androidx.core.graphics.ColorUtils;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/** A escolha do fundo de um widget (e de qual hábito, no de um só), com ele de verdade desenhado em cima. */
public class WidgetEscolha extends Activity {

    private static final String[][] FUNDOS = { { "neutro", "Neutro" }, { "cobra", "Cobrinha leve" }, { "cor", "Cor cheia" } };

    private int id;
    private String tipo;
    private String fundo;
    private String habito;
    private AppWidgetManager m;
    private WidgetDados dados;
    private JSONObject ap;
    private Typeface media;
    private Typeface forte;
    private FrameLayout previa;
    private final List<Runnable> pintar = new ArrayList<>();

    @Override
    protected void onCreate(Bundle s) {
        super.onCreate(s);
        id = getIntent().getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
        // Voltar sem confirmar: a tela inicial não põe o widget.
        setResult(RESULT_CANCELED, resultado());
        m = AppWidgetManager.getInstance(this);
        tipo = Widgets.tipoDe(m, id);
        if (tipo == null) {
            finish();
            return;
        }
        dados = new WidgetDados(this);
        ap = dados.aparencia();
        fundo = s != null ? s.getString("fundo") : dados.fundo(id, tipo);
        habito = s != null ? s.getString("habito") : dados.habito(id);
        media = getResources().getFont(R.font.jakarta_media);
        forte = getResources().getFont(R.font.jakarta_forte);
        montar();
    }

    @Override
    protected void onSaveInstanceState(Bundle s) {
        super.onSaveInstanceState(s);
        s.putString("fundo", fundo);
        s.putString("habito", habito);
    }

    private Intent resultado() {
        return new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id);
    }

    private int cor(String chave) {
        try {
            return Color.parseColor(ap.optString(chave));
        } catch (RuntimeException e) {
            return Color.GRAY;
        }
    }

    private int dp(float n) {
        return Math.round(n * getResources().getDisplayMetrics().density);
    }

    private void montar() {
        int fundoTela = cor("superficie");
        LinearLayout tudo = new LinearLayout(this);
        tudo.setOrientation(LinearLayout.VERTICAL);
        tudo.setBackgroundColor(fundoTela);

        previa = new FrameLayout(this);
        previa.setBackgroundColor(ColorUtils.blendARGB(fundoTela, cor("base"), 0.35f));
        previa.setPadding(dp(20), dp(28), dp(20), dp(28));
        tudo.addView(previa, new LinearLayout.LayoutParams(-1, -2));

        LinearLayout corpo = new LinearLayout(this);
        corpo.setOrientation(LinearLayout.VERTICAL);
        corpo.setPadding(dp(20), dp(20), dp(20), dp(12));
        titulo(corpo, "Fundo");
        for (String[] f : FUNDOS)
            opcao(
                corpo,
                f[1],
                () -> fundo.equals(f[0]),
                () -> fundo = f[0]
            );
        if (tipo.equals("hab_um")) habitos(corpo);
        ScrollView rola = new ScrollView(this);
        rola.addView(corpo);
        tudo.addView(rola, new LinearLayout.LayoutParams(-1, 0, 1));

        TextView ok = new TextView(this);
        ok.setText("Pronto");
        ok.setTypeface(forte);
        ok.setTextSize(17);
        ok.setGravity(Gravity.CENTER);
        ok.setTextColor(cor("sobrePrimaria"));
        ok.setBackground(caixa(cor("primaria"), 16));
        ok.setOnClickListener((v) -> {
            dados.escolher(id, fundo, habito);
            Widgets.desenharTodos(this);
            Widgets.atualizar(this, 0);
            setResult(RESULT_OK, resultado());
            finish();
        });
        botao(ok);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, dp(52));
        p.setMargins(dp(20), dp(4), dp(20), dp(16));
        tudo.addView(ok, p);

        setContentView(tudo);
        boolean claro = ColorUtils.calculateLuminance(fundoTela) > 0.5;
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        WindowCompat.getInsetsController(getWindow(), tudo).setAppearanceLightStatusBars(claro);
        WindowCompat.getInsetsController(getWindow(), tudo).setAppearanceLightNavigationBars(claro);
        ViewCompat.setOnApplyWindowInsetsListener(tudo, (v, w) -> {
            Insets i = w.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            v.setPadding(i.left, 0, i.right, i.bottom);
            previa.setPadding(dp(20), i.top + dp(28), dp(20), dp(28));
            return WindowInsetsCompat.CONSUMED;
        });
        pintarTudo();
    }

    private void habitos(LinearLayout corpo) {
        JSONObject r = dados.resumo();
        JSONArray hs = r == null ? null : r.optJSONArray("habits");
        if (hs == null || hs.length() == 0) return;
        titulo(corpo, "Hábito");
        boolean achou = false;
        for (int i = 0; i < hs.length(); i++) achou |= hs.optJSONObject(i).optString("id").equals(habito);
        if (!achou) habito = hs.optJSONObject(0).optString("id");
        for (int i = 0; i < hs.length(); i++) {
            String h = hs.optJSONObject(i).optString("id");
            opcao(
                corpo,
                hs.optJSONObject(i).optString("name"),
                () -> h.equals(habito),
                () -> habito = h
            );
        }
    }

    private void titulo(LinearLayout em, String s) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTypeface(forte);
        t.setTextSize(17);
        t.setTextColor(cor("texto"));
        t.setPadding(0, em.getChildCount() == 0 ? 0 : dp(20), 0, dp(6));
        ViewCompat.setAccessibilityHeading(t, true);
        em.addView(t);
    }

    private interface Vale {
        boolean e();
    }

    /** Uma linha com a bolinha de escolha. */
    private void opcao(LinearLayout em, String nome, Vale vale, Runnable escolher) {
        LinearLayout l = new LinearLayout(this);
        l.setGravity(Gravity.CENTER_VERTICAL);
        l.setMinimumHeight(dp(48));
        View b = new View(this);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(dp(20), dp(20));
        p.rightMargin = dp(14);
        l.addView(b, p);
        TextView t = new TextView(this);
        t.setText(nome);
        t.setTextSize(16);
        t.setTextColor(cor("texto"));
        l.addView(t);
        l.setContentDescription(nome);
        l.setOnClickListener((v) -> {
            escolher.run();
            pintarTudo();
        });
        ViewCompat.setAccessibilityDelegate(l, new Radio(vale));
        em.addView(l, new LinearLayout.LayoutParams(-1, -2));
        pintar.add(() -> {
            boolean e = vale.e();
            GradientDrawable d = new GradientDrawable();
            d.setShape(GradientDrawable.OVAL);
            d.setStroke(dp(e ? 6 : 2), cor(e ? "primaria" : "texto2"));
            b.setBackground(d);
            t.setTypeface(e ? forte : media);
        });
    }

    private static final class Radio extends androidx.core.view.AccessibilityDelegateCompat {

        private final Vale vale;

        Radio(Vale vale) {
            this.vale = vale;
        }

        @Override
        public void onInitializeAccessibilityNodeInfo(View v, androidx.core.view.accessibility.AccessibilityNodeInfoCompat n) {
            super.onInitializeAccessibilityNodeInfo(v, n);
            n.setClassName("android.widget.RadioButton");
            n.setCheckable(true);
            n.setChecked(vale.e());
        }
    }

    private static void botao(View v) {
        ViewCompat.setAccessibilityDelegate(
            v,
            new androidx.core.view.AccessibilityDelegateCompat() {
                @Override
                public void onInitializeAccessibilityNodeInfo(View x, androidx.core.view.accessibility.AccessibilityNodeInfoCompat n) {
                    super.onInitializeAccessibilityNodeInfo(x, n);
                    n.setClassName("android.widget.Button");
                }
            }
        );
    }

    private GradientDrawable caixa(int cor, float raio) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(cor);
        d.setCornerRadius(dp(raio));
        return d;
    }

    /** O widget como vai ficar, nas medidas dele, sem reagir a toques. */
    private void pintarTudo() {
        for (Runnable r : pintar) r.run();
        float[] t = Widgets.tamanho(tipo);
        float cabe = getResources().getConfiguration().screenWidthDp - 40;
        float w = Math.min(t[0], cabe);
        RemoteViews v = Widgets.desenho(this, id, tipo, fundo, habito, w, t[1], 2);
        View a = v.apply(getApplicationContext(), previa);
        a.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        View zonas = a.findViewById(R.id.zonas);
        if (zonas != null) ((ViewGroup) zonas).removeAllViews();
        previa.removeAllViews();
        previa.addView(a, new FrameLayout.LayoutParams(dp(w), dp(t[1]), Gravity.CENTER));
    }
}
