package br.com.geglabs.tracker;

import android.content.Context;
import android.content.SharedPreferences;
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

public class MainActivity extends BridgeActivity {

    /** Se a tela nunca avisar que está pronta, a abertura do sistema sai assim mesmo. */
    private static final long ESPERA_MAXIMA_MS = 4000;

    /** A primeira abertura fica até a das telas, idêntica no primeiro quadro, estar desenhada. */
    private volatile boolean pronta = false;
    /** Antes do Android 12: a primeira abertura é nossa (ver values/styles.xml). */
    private View capa;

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
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        encaixar();
        voltar();
        if (!doSistema) cobrir();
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
