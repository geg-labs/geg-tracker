package br.com.geglabs.tracker;

import android.Manifest;
import android.content.Intent;
import android.graphics.Color;
import android.os.Build;
import android.provider.Settings;
import android.view.View;
import android.view.Window;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** O que as telas pedem ao Android; o outro lado é `apps/web/src/nativo/nativo.ts`. */
@CapacitorPlugin(
    name = "Geg",
    permissions = @Permission(alias = GegPlugin.AVISOS, strings = { Manifest.permission.POST_NOTIFICATIONS })
)
public class GegPlugin extends Plugin {

    private static final Pattern RGB = Pattern.compile("rgba?\\((\\d+), (\\d+), (\\d+).*");
    static final String AVISOS = "avisos";
    private Sessao sessao;

    @Override
    public void load() {
        sessao = new Sessao(getContext());
    }

    @PluginMethod
    public void inicio(PluginCall call) {
        String token = sessao.ler();
        getActivity().runOnUiThread(() -> {
            JSObject r = new JSObject();
            if (token != null) r.put("token", token);
            r.put("desvio", desvio());
            String ir = ((MainActivity) getActivity()).pegarIr();
            if (ir != null) r.put("ir", ir);
            call.resolve(r);
        });
    }

    /** O sistema centraliza a marca na tela inteira; as nossas telas ficam entre as barras. */
    private float desvio() {
        View decor = getActivity().getWindow().getDecorView();
        WindowInsetsCompat w = ViewCompat.getRootWindowInsets(decor);
        if (w == null) return 0;
        Insets i = w.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
        return (i.bottom - i.top) / 2f / getContext().getResources().getDisplayMetrics().density;
    }

    @PluginMethod
    public void guardarSessao(PluginCall call) {
        try {
            sessao.guardar(call.getString("token"));
            Widgets.atualizar(getContext(), 0);
            call.resolve();
        } catch (Exception e) {
            call.reject("Não deu para guardar a sessão");
        }
    }

    @PluginMethod
    public void apagarSessao(PluginCall call) {
        sessao.apagar();
        new WidgetDados(getContext()).esquecer();
        Widgets.desenharTodos(getContext());
        call.resolve();
    }

    /** Cores, ícones e cobrinha para os widgets (`widgets.ts`). */
    @PluginMethod
    public void widgets(PluginCall call) {
        new WidgetDados(getContext()).guardarAparencia(call.getData().toString());
        Widgets.atualizar(getContext(), 0);
        call.resolve();
    }

    /** Algo foi salvo na conta: os widgets e os lembretes buscam de novo. */
    @PluginMethod
    public void mudou(PluginCall call) {
        Widgets.atualizar(getContext(), 0);
        call.resolve();
    }

    /**
     * Os avisos aparecem? `pedir`: "se-nunca" pergunta só na primeira vez, "marcar" pergunta enquanto o Android deixar e
     * "ligar" abre os ajustes quando ele não deixa mais. Antes do Android 13 não há o que perguntar.
     */
    @PluginMethod
    public void avisos(PluginCall call) {
        String pedir = call.getString("pedir", "");
        if (Lembretes.pode(getContext()) || pedir.isEmpty()) {
            responder(call);
            return;
        }
        PermissionState p = Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU ? getPermissionState(AVISOS) : PermissionState.GRANTED;
        if (p == PermissionState.PROMPT || (p == PermissionState.PROMPT_WITH_RATIONALE && !pedir.equals("se-nunca"))) {
            requestPermissionForAlias(AVISOS, call, "respondeu");
            return;
        }
        if (pedir.equals("ligar"))
            getActivity().startActivity(
                new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName())
            );
        responder(call);
    }

    @PermissionCallback
    private void respondeu(PluginCall call) {
        responder(call);
    }

    private void responder(PluginCall call) {
        JSObject r = new JSObject();
        r.put("pode", Lembretes.pode(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void pronto(PluginCall call) {
        getActivity().runOnUiThread(((MainActivity) getActivity())::telaPronta);
        call.resolve();
    }

    /** Cor atrás das barras do sistema, e se os ícones delas são claros (fundo escuro). */
    @PluginMethod
    public void barras(PluginCall call) {
        Integer cor = lerCor(call.getString("fundo", ""));
        boolean escuro = call.getBoolean("escuro", true);
        getActivity().runOnUiThread(() -> {
            Window w = getActivity().getWindow();
            if (cor != null) w.getDecorView().setBackgroundColor(cor);
            WindowInsetsControllerCompat c = WindowCompat.getInsetsController(w, w.getDecorView());
            c.setAppearanceLightStatusBars(!escuro);
            c.setAppearanceLightNavigationBars(!escuro);
            call.resolve();
        });
    }

    private static Integer lerCor(String s) {
        Matcher m = RGB.matcher(s);
        if (m.matches()) return Color.rgb(numero(m, 1), numero(m, 2), numero(m, 3));
        try {
            return Color.parseColor(s);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private static int numero(Matcher m, int i) {
        return Integer.parseInt(m.group(i));
    }

    /** A próxima abertura já vem na cor da pessoa: no Android 12 em diante, a do sistema; antes, a da MainActivity. */
    @PluginMethod
    public void corAbertura(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            int tema = temaDe(call.getString("cor", ""));
            getActivity().runOnUiThread(() -> getActivity().getSplashScreen().setSplashScreenTheme(tema));
        } else {
            Integer base = lerCor(call.getString("base", ""));
            if (base != null) MainActivity.guardada(getContext()).edit().putInt("cor", base).apply();
        }
        call.resolve();
    }

    private static int temaDe(String cor) {
        switch (cor) {
            case "terracota":
                return R.style.Abertura_Terracota;
            case "verde":
                return R.style.Abertura_Verde;
            case "petroleo":
                return R.style.Abertura_Petroleo;
            case "azul":
                return R.style.Abertura_Azul;
            case "tokyo":
                return R.style.Abertura_Tokyo;
            case "roxo":
                return R.style.Abertura_Roxo;
            case "rosa":
                return R.style.Abertura_Rosa;
            default:
                return R.style.Abertura;
        }
    }
}
