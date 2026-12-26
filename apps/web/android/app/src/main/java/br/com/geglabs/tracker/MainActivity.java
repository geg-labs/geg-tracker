package br.com.geglabs.tracker;

import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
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

    /** A abertura do sistema fica até a nossa, idêntica no primeiro quadro, estar desenhada. */
    volatile boolean pronta = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen abertura = SplashScreen.installSplashScreen(this);
        long comeco = SystemClock.uptimeMillis();
        abertura.setKeepOnScreenCondition(() -> !pronta && SystemClock.uptimeMillis() - comeco < ESPERA_MAXIMA_MS);
        abertura.setOnExitAnimationListener((v) -> v.remove());

        registerPlugin(GegPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        encaixar();
        voltar();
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
