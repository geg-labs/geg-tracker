package br.com.geglabs.tracker;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ImageView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {

    /** Se a tela nunca avisar que está pronta, a abertura do sistema sai assim mesmo. */
    private static final long ESPERA_MAXIMA_MS = 4000;

    /** A primeira abertura fica até a das telas, idêntica no primeiro quadro, estar desenhada. */
    private volatile boolean pronta = false;
    /** Antes do Android 12: a primeira abertura é nossa (ver values/styles.xml). */
    private View capa;

    /** Aonde ir ao abrir, quando se veio de um widget ou de um aviso: inicio, habitos, mes, nova ou tarefa/id. */
    private String ir;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        boolean doSistema = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S;
        if (doSistema) {
            SplashScreen abertura = SplashScreen.installSplashScreen(this);
            long comeco = SystemClock.uptimeMillis();
            abertura.setKeepOnScreenCondition(() -> !pronta && SystemClock.uptimeMillis() - comeco < ESPERA_MAXIMA_MS);
            abertura.setOnExitAnimationListener((v) -> v.remove());
        }

        registerPlugin(GegPlugin.class);
        // Recriada pelo Android ou aberta pelos recentes, a tela ainda carrega o toque de antes, que já foi atendido.
        boolean dosRecentes = (getIntent().getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0;
        if (savedInstanceState != null) ir = savedInstanceState.getString("ir");
        else if (!dosRecentes) ir = ondeIr(getIntent());
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        encaixar();
        voltar();
        if (!doSistema) cobrir();
    }

    /** Recriada antes de as telas perguntarem, o pedido do widget continua de pé. */
    @Override
    public void onSaveInstanceState(Bundle s) {
        super.onSaveInstanceState(s);
        s.putString("ir", ir);
    }

    /** De um widget ou aviso, o lugar vem no extra. Do navegador só se aceita a volta do Google Agenda, com o que ele mandou. */
    private static String ondeIr(Intent i) {
        Uri u = i.getData();
        if (u == null || !"geg-tracker".equals(u.getScheme())) return i.getStringExtra("ir");
        return u.getEncodedQuery() == null ? null : "agenda?" + u.getEncodedQuery();
    }

    String pegarIr() {
        String x = ir;
        ir = null;
        return x;
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        String onde = ondeIr(i);
        if (onde == null || getBridge() == null) return;
        getBridge().getWebView().evaluateJavascript("window.gegIr && window.gegIr(" + JSONObject.quote(onde) + ")", null);
    }

    /** Saindo do app: os widgets pegam o que mudou, depois de um instante para ele terminar de salvar. */
    @Override
    public void onStop() {
        super.onStop();
        Widgets.atualizar(this, 1500);
        Widgets.FILA.execute(() -> Agenda.atualizar(getApplicationContext()));
    }

    /** A cor principal da última vez, para a abertura antes do Android 12. */
    static SharedPreferences guardada(Context c) {
        return c.getSharedPreferences("abertura", Context.MODE_PRIVATE);
    }

    private void cobrir() {
        ImageView v = new ImageView(this);
        v.setBackgroundColor(guardada(this).getInt("cor", getColor(R.color.marca)));
        v.setImageResource(R.drawable.marca_abertura);
        v.setScaleType(ImageView.ScaleType.CENTER);
        ViewGroup janela = (ViewGroup) getWindow().getDecorView();
        janela.addView(v, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        capa = v;
        v.postDelayed(this::telaPronta, ESPERA_MAXIMA_MS);
    }

    /** As telas já estão desenhadas por baixo. */
    void telaPronta() {
        pronta = true;
        if (capa == null) return;
        ((ViewGroup) capa.getParent()).removeView(capa);
        capa = null;
    }

    /** As telas ficam entre as barras do sistema e acima do teclado; as faixas usam a cor do fundo da janela. */
    private void encaixar() {
        View conteudo = findViewById(android.R.id.content);
        ViewCompat.setOnApplyWindowInsetsListener(conteudo, (v, insets) -> {
            Insets i = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime()
            );
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return WindowInsetsCompat.CONSUMED;
        });
    }

    /** Voltar fecha um passo por vez dentro do app (nativo.ts); sem nada para fechar, sai para a tela inicial. */
    private void voltar() {
        getOnBackPressedDispatcher().addCallback(
            this,
            new OnBackPressedCallback(true) {
                @Override
                public void handleOnBackPressed() {
                    if (getBridge() == null) {
                        finish();
                        return;
                    }
                    getBridge()
                        .getWebView()
                        .evaluateJavascript("window.gegVoltar ? window.gegVoltar() : false", (r) -> {
                            if (!"true".equals(r)) moveTaskToBack(true);
                        });
                }
            }
        );
    }
}
