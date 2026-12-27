package br.com.geglabs.tracker;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Typeface;
import androidx.core.graphics.PathParser;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Desenha um widget inteiro num bitmap, em dp, e diz onde cada toque cai. É desenho, e não views, porque um widget não
 * aceita a fonte do app, os anéis nem a cobrinha. Não depende de Context: dá para desenhar fora do aparelho.
 * Os dados vêm de `GET /widgets`; as cores, os ícones e a cobrinha, das telas (`apps/web/src/nativo/widgets.ts`).
 */
final class WidgetDesenho {

    static final class Zona {

        final RectF onde;
        final String fala;
        /** O que o toque registra, ou para onde vai no app. Só um dos dois. */
        final JSONObject toque;
        final String abre;

        Zona(RectF onde, String fala, JSONObject toque, String abre) {
            this.onde = onde;
            this.fala = fala;
            this.toque = toque;
            this.abre = abre;
        }
    }

    private static final String[] DIAS = { "Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado" };
    private static final String[] MESES = {
        "Janeiro",
        "Fevereiro",
        "Março",
        "Abril",
        "Maio",
        "Junho",
        "Julho",
        "Agosto",
        "Setembro",
        "Outubro",
        "Novembro",
        "Dezembro",
    };
    private static final float CENTRO = 0, ESQ = -1, DIR = 1;
    private static final float MARGEM = 16;

    final List<Zona> zonas = new ArrayList<>();
    /** O widget lido em voz alta. */
    String fala = "";

    private final JSONObject dados;
    private final JSONObject ap;
    private final String fundo;
    private final Typeface media;
    private final Typeface forte;
    private final float w;
    private final float h;
    private final float dens;
    private final float raio;
    private final float letra;
    /** O resumo é mesmo do dia de hoje (sem internet, pode ser de ontem). */
    private final boolean deHoje;

    private final int superficie, texto, texto2, trilho, acento, sobreAcento, aviso;
    private final Paint tinta = new Paint(Paint.ANTI_ALIAS_FLAG);
    private Canvas c;

    WidgetDesenho(
        JSONObject dados,
        JSONObject ap,
        String fundo,
        Typeface media,
        Typeface forte,
        float w,
        float h,
        float dens,
        float raio,
        float letra,
        boolean deHoje
    ) {
        this.dados = dados;
        this.ap = ap;
        this.fundo = fundo;
        this.media = media;
        this.forte = forte;
        this.w = w;
        this.h = h;
        this.dens = dens;
        this.raio = raio;
        this.letra = letra;
        this.deHoje = deHoje;
        boolean cor = fundo.equals("cor");
        superficie = cor(cor ? "funda" : "superficie");
        texto = cor ? Color.WHITE : cor("texto");
        texto2 = cor ? alfa(Color.WHITE, 0.84f) : cor("texto2");
        trilho = alfa(texto, cor ? 0.26f : 0.13f);
        acento = cor ? Color.WHITE : cor("primaria");
        sobreAcento = cor ? superficie : cor("sobrePrimaria");
        aviso = cor ? Color.WHITE : cor("primariaTexto");
    }

    /** `tipo`: hoje_lista, hoje_dia, hab_aneis, hab_semana, hab_um, obj_barras, obj_mes, obj_registrar, nova_botao, nova_barra. */
    Bitmap desenhar(String tipo, String habito) throws JSONException {
        Bitmap b = Bitmap.createBitmap(Math.max(1, Math.round(w * dens)), Math.max(1, Math.round(h * dens)), Bitmap.Config.ARGB_8888);
        c = new Canvas(b);
        c.scale(dens, dens);
        Path forma = new Path();
        forma.addRoundRect(new RectF(0, 0, w, h), raio, raio, Path.Direction.CW);
        tinta.setStyle(Paint.Style.FILL);
        tinta.setColor(superficie);
        c.drawPath(forma, tinta);
        if (!fundo.equals("neutro")) cobrinha(forma);
        if (tipo.startsWith("nova")) {
            if (tipo.equals("nova_botao")) novaBotao();
            else novaBarra();
            return b;
        }
        abrir(tipo.startsWith("hoje") ? "inicio" : tipo.startsWith("hab") ? "habitos" : "mes");
        if (dados == null) return semDados(b, "Abra o app para entrar");
        switch (tipo) {
            case "hoje_lista":
                hojeLista();
                break;
            case "hoje_dia":
                hojeDia();
                break;
            case "hab_aneis":
                habAneis();
                break;
            case "hab_semana":
                habSemana();
                break;
            case "hab_um":
                habUm(habito);
                break;
            case "obj_barras":
                objBarras();
                break;
            case "obj_mes":
                objMes();
                break;
            default:
                objRegistrar();
        }
        return b;
    }

    private Bitmap semDados(Bitmap b, String s) {
        fala = s;
        recado(s, h / 2);
        return b;
    }

    /** Uma frase no meio, em duas linhas se o widget for estreito. */
    private void recado(String s, float cy) {
        float max = w - 24;
        int meio = s.length() / 2, corte = -1;
        for (int i = 0; i < s.length(); i++)
            if (s.charAt(i) == ' ' && (corte < 0 || Math.abs(i - meio) < Math.abs(corte - meio))) corte = i;
        if (corte < 0 || medir(s, 14, true) <= max) texto(s, w / 2, cy, 14, true, texto2, CENTRO, max);
        else {
            texto(s.substring(0, corte), w / 2, cy - 10, 14, true, texto2, CENTRO, max);
            texto(s.substring(corte + 1), w / 2, cy + 10, 14, true, texto2, CENTRO, max);
        }
    }

    /* ---------------------------------------------------------------- hoje */
    private List<JSONObject> lista(String chave) throws JSONException {
        JSONArray a = dados.getJSONArray(chave);
        List<JSONObject> r = new ArrayList<>();
        for (int i = 0; i < a.length(); i++) r.add(a.getJSONObject(i));
        return r;
    }

    private float cabecalho(String titulo, boolean barra) throws JSONException {
        List<JSONObject> ts = lista("tasks");
        int feitas = 0;
        for (JSONObject t : ts) if (t.getBoolean("done")) feitas++;
        String conta = ts.isEmpty() ? "" : feitas + " de " + ts.size();
        float cy = 14 + 16;
        float x = MARGEM + texto(titulo, MARGEM, cy, 16, true, texto, ESQ, w - 134);
        mais(w - MARGEM - 16, cy, 16);
        zona(w - 60, 0, w, 54, "Nova tarefa", null, "nova");
        float fim = w - MARGEM - 32 - 12;
        fim -= texto(conta, fim, cy, 13, false, texto2, DIR, 80);
        if (barra && !ts.isEmpty() && fim - x - 24 > 48) barra(x + 12, cy, fim - x - 24, feitas / (float) ts.size(), -1, acento);
        fala = titulo + (conta.isEmpty() ? "" : ", " + conta);
        return 14 + 32 + 4;
    }

    private void hojeLista() throws JSONException {
        float y = cabecalho(deHoje ? "Hoje" : dataLonga(), true);
        tarefas(y, h - 10);
    }

    private void hojeDia() throws JSONException {
        float y = cabecalho(dataLonga(), false);
        List<JSONObject> hs = lista("habits");
        boolean comAneis = !hs.isEmpty() && h - y > 44 + 58;
        tarefas(y, comAneis ? h - 62 : h - 10);
        if (comAneis) aneis(hs, h - 14 - 22, 40, false);
    }

    private void tarefas(float y, float fim) throws JSONException {
        List<JSONObject> ts = lista("tasks");
        int abertas = 0;
        for (JSONObject t : ts) if (!t.getBoolean("done")) abertas++;
        if (abertas == 0) {
            recado(ts.isEmpty() ? "Nada para hoje" : "Tudo feito por hoje", (y + fim) / 2);
            return;
        }
        int cabem = Math.max(1, (int) ((fim - y) / 44));
        // Sobram tarefas: a última linha vira "Mais n", se não houver espaço embaixo.
        boolean sobra = abertas > cabem && fim - y - cabem * 44 < 18 && cabem > 1;
        int linhas = Math.min(ts.size(), sobra ? cabem - 1 : cabem);
        for (int i = 0; i < linhas; i++) {
            if (i > 0) linha(MARGEM, y, w - MARGEM, y, trilho, 1);
            tarefa(ts.get(i), y);
            y += 44;
        }
        float my = y + (sobra ? 16 : 9);
        if (abertas > linhas && my + 8 <= h - 6) texto("Mais " + (abertas - linhas), MARGEM + 27, my, 13, false, texto2, ESQ, 200);
    }

    private void tarefa(JSONObject t, float y) throws JSONException {
        boolean ok = t.getBoolean("done");
        boolean mae = t.optBoolean("parent");
        String nome = t.getString("title");
        float cy = y + 22, cx = MARGEM + 8.5f;
        if (ok) {
            circulo(cx, cy, 8.5f, acento, 0);
            certo(cx, cy, 13, sobreAcento);
        } else circulo(cx, cy, 7.5f, texto2, 2);
        if (mae && !ok) circulo(cx, cy, 2.5f, texto2, 0);
        icone(t.optString("icon"), cx + 27, cy, 17, ok ? texto2 : tom(t));
        float x = cx + 45, fim = w - MARGEM;
        String prazo = ok ? null : t.optString("due");
        if ("today".equals(prazo) || "late".equals(prazo))
            fim -= 10 + texto("late".equals(prazo) ? "Venceu" : "Hoje", fim, cy, 13, false, aviso, DIR, 70);
        texto(nome, x, cy, 15, false, ok ? texto2 : texto, ESQ, fim - x);
        if (mae) {
            zona(0, y, 48, y + 44, nome + ", abrir", null, "inicio");
            return;
        }
        boolean repete = !t.isNull("day");
        JSONObject q = toque("task", t).put("repeats", repete).put("done", !ok);
        zona(0, y, 48, y + 44, (ok ? "Reabrir: " : "Concluir: ") + nome, q, null);
    }

    /* ---------------------------------------------------------------- hábitos */
    private static double valor(JSONObject x) {
        double meta = x.optDouble("goal", 0);
        double v = x.optDouble("value", 0);
        return meta > 0 ? Math.min(1, v / meta) : v > 0 ? 1 : 0;
    }

    /** Um toque: fecha o dia ou soma o passo; com o dia fechado, limpa. Em "só anotar" sem passo, abre o app. */
    private void zonaHabito(JSONObject x, float a, float b, float d, float e) throws JSONException {
        boolean livre = x.isNull("goal");
        double v = x.getDouble("value"), meta = x.optDouble("goal", 0), passo = x.optDouble("step", 0);
        String nome = x.getString("name");
        if (livre && !(passo > 0)) {
            zona(a, b, d, e, nome + ", registrar no app", null, "habitos");
            return;
        }
        if (!livre && v >= meta) {
            zona(a, b, d, e, nome + ", feito hoje. Desmarcar", toque("clear", x), null);
            return;
        }
        double soma = passo > 0 ? passo : meta - v;
        String como = passo > 0 ? ", hoje " + num(v) + (livre ? "" : " de " + num(meta)) + ". Somar " + num(soma) : ", marcar hoje";
        zona(a, b, d, e, nome + como, toque("add", x).put("amount", soma), null);
    }

    private void aneis(List<JSONObject> hs, float cy, float tam, boolean nomes) throws JSONException {
        float util = w - 2 * MARGEM;
        int cabem = Math.max(1, Math.min(hs.size(), (int) (util / (nomes ? 58 : 50))));
        float passo = util / cabem;
        // Poucos hábitos ficam juntos, à esquerda, em vez de espalhados.
        passo = Math.min(passo, 84);
        for (int i = 0; i < cabem; i++) {
            JSONObject x = hs.get(i);
            float cx = MARGEM + passo * i + (nomes ? passo / 2 : passo == util / cabem ? passo / 2 : tam / 2);
            float ay = nomes ? cy - 8 : cy;
            anel(x, cx, ay, tam);
            if (nomes) texto(curto(x.getString("name"), passo - 6), cx, ay + tam / 2 + 10, 12, false, texto2, CENTRO, passo - 6);
            zonaHabito(x, cx - passo / 2, Math.max(0, ay - 26), cx + passo / 2, Math.min(h, ay + (nomes ? 42 : 26)));
        }
    }

    /** "Ligar para a família" → "Ligar": corta em palavras inteiras enquanto não couber. */
    private String curto(String s, float max) {
        String r = s;
        while (medir(r, 12, false) > max && r.indexOf(' ') > 0) r = r.substring(0, r.lastIndexOf(' '));
        while (!r.equals(s) && r.matches(".* (a|o|de|da|do|para|com|e|em|na|no)")) r = r.substring(0, r.lastIndexOf(' '));
        return r;
    }

    private void anel(JSONObject x, float cx, float cy, float tam) {
        float r = (tam - 3) / 2;
        double v = valor(x);
        int t = tom(x);
        if (v >= 1) circulo(cx, cy, tam / 2, t, 0);
        else {
            circulo(cx, cy, r, trilho, 2.5f);
            if (v > 0) {
                pincel(t, 2.5f);
                c.drawArc(new RectF(cx - r, cy - r, cx + r, cy + r), -90, (float) (360 * v), false, tinta);
            }
        }
        icone(x.optString("icon"), cx, cy, tam * 0.46f, v >= 1 ? superficie : t);
    }

    private boolean vazio(List<JSONObject> xs, String s) {
        if (!xs.isEmpty()) return false;
        recado(s, h / 2);
        fala = s;
        return true;
    }

    private void habAneis() throws JSONException {
        List<JSONObject> hs = lista("habits");
        if (vazio(hs, "Nenhum hábito ainda")) return;
        fala = "Hábitos de hoje";
        aneis(hs, h / 2, Math.min(44, Math.max(32, h - 42)), h >= 72);
    }

    private void habSemana() throws JSONException {
        List<JSONObject> hs = lista("habits");
        if (vazio(hs, "Nenhum hábito ainda")) return;
        fala = "Hábitos, últimos sete dias";
        float cel = 22, vao = 5, alt = 25, topo = 17;
        int n = Math.max(1, Math.min(hs.size(), (int) ((h - 2 * 12 - topo) / (alt + vao))));
        float total = topo + n * (alt + vao);
        float y = (h - total) / 2;
        // Estreito, mostra menos dias para o nome caber.
        int nd = w < 300 ? 5 : 7;
        float x0 = w - MARGEM - nd * cel - (nd - 1) * vao;
        int hoje = diaDaSemana();
        for (int d = 7 - nd; d < 7; d++) {
            float cx = x0 + (d - 7 + nd) * (cel + vao) + cel / 2;
            String l = DIAS[(hoje + d + 1) % 7].substring(0, 1);
            texto(l, cx, y + topo / 2 - 2, 12, d == 6, d == 6 ? texto : texto2, CENTRO, cel);
        }
        y += topo;
        for (int i = 0; i < n; i++) {
            JSONObject x = hs.get(i);
            JSONArray dias = x.getJSONArray("week");
            int t = tom(x);
            texto(x.getString("name"), MARGEM, y + (alt + vao) / 2, 14, false, texto, ESQ, x0 - MARGEM - 10);
            for (int d = 7 - nd; d < 7; d++) {
                float a = x0 + (d - 7 + nd) * (cel + vao), b = y + vao / 2;
                celula(a, b, cel, alt, 7, t, dias.getDouble(d), d == 6 ? texto : 0);
            }
            zonaHabito(x, w - MARGEM - cel - 14, y, w, y + alt + vao);
            y += alt + vao;
        }
    }

    /** Um dia: o fundo, a parte cumprida subindo de baixo, e o contorno de hoje. */
    private void celula(float a, float b, float lado, float alt, float r, int t, double v, int contorno) {
        caixa(a, b, a + lado, b + alt, r, trilho, 0);
        if (v > 0) {
            c.save();
            c.clipRect(a, b + (float) (alt * (1 - v)), a + lado, b + alt);
            caixa(a, b, a + lado, b + alt, r, t, 0);
            c.restore();
        }
        if (contorno != 0) caixa(a + 1, b + 1, a + lado - 1, b + alt - 1, r - 1, contorno, r > 5 ? 2 : 1.5f);
    }

    private void habUm(String id) throws JSONException {
        List<JSONObject> hs = lista("habits");
        if (vazio(hs, "Nenhum hábito ainda")) return;
        JSONObject x = hs.get(0);
        for (JSONObject y : hs) if (y.getString("id").equals(id)) x = y;
        int t = tom(x);
        double v = valor(x);
        boolean ok = v >= 1;
        String nome = x.getString("name");
        float cy = 14 + 17, bx = w - MARGEM - 17;
        texto(nome, MARGEM, cy, 16, true, texto, ESQ, bx - 17 - 8 - MARGEM);
        if (ok) circulo(bx, cy, 17, t, 0);
        else {
            circulo(bx, cy, 16, v > 0 ? trilho : t, 2);
            if (v > 0) {
                pincel(t, 2);
                c.drawArc(new RectF(bx - 16, cy - 16, bx + 16, cy + 16), -90, (float) (360 * v), false, tinta);
            }
        }
        boolean soma = !ok && x.optDouble("step", 0) > 0;
        if (soma) cruz(bx, cy, 13, t, 2);
        else certo(bx, cy, 18, ok ? superficie : t);
        zonaHabito(x, bx - 34, 0, w, 60);

        int dias = dados.getInt("daysInMonth"), hoje = Integer.parseInt(dados.getString("day").substring(8));
        float vao = 3;
        // Tantas colunas quantas deixarem os quadradinhos o maior possível no espaço que há.
        float util = w - 2 * MARGEM, altura = Math.max(24, h - 100 - 14), lado = 0;
        int colunas = 11;
        for (int k = 6; k <= 16; k++) {
            int ls = (dias + k - 1) / k;
            float l = Math.min((util - (k - 1) * vao) / k, (altura - (ls - 1) * vao) / ls);
            if (l >= lado) {
                lado = l;
                colunas = k;
            }
        }
        int linhas = (dias + colunas - 1) / colunas;
        float gy = h - 14 - linhas * lado - (linhas - 1) * vao;
        JSONArray mes = x.getJSONArray("month");
        for (int d = 0; d < dias; d++) {
            float a = MARGEM + (d % colunas) * (lado + vao), b = gy + (d / colunas) * (lado + vao);
            if (d >= hoje) caixa(a + 0.5f, b + 0.5f, a + lado - 0.5f, b + lado - 0.5f, 3, trilho, 1);
            else celula(a, b, lado, lado, 3, t, mes.optDouble(d, 0), d == hoje - 1 ? texto : 0);
        }
        double meta = x.getDouble("commitment");
        String un = x.isNull("goal") ? x.optString("unit", "") : "dias";
        if (x.isNull("unit") && x.isNull("goal")) un = "";
        String feito = num(x.getDouble("done"));
        float my = (48 + gy) / 2 + 1;
        float lx = MARGEM + texto(feito, MARGEM, my, 26, true, texto, ESQ, w - 60);
        String resto = (meta > 0 ? "de " + num(meta) + " " + un : un + " no mês").trim();
        texto(resto, lx + 6, my + 4, 13, false, texto2, ESQ, w - MARGEM - lx - 6);
        fala = nome + ", " + feito + " " + resto;
    }

    /* ---------------------------------------------------------------- objetivos */
    private double passou() throws JSONException {
        return Integer.parseInt(dados.getString("day").substring(8)) / (double) dados.getInt("daysInMonth");
    }

    private void objBarras() throws JSONException {
        List<JSONObject> os = lista("goals");
        if (vazio(os, "Nenhum objetivo este mês")) return;
        int resta = dados.getInt("daysInMonth") - Integer.parseInt(dados.getString("day").substring(8));
        float cy = 14 + 14;
        float lm = texto(mes(), MARGEM, cy, 16, true, texto, ESQ, w - 2 * MARGEM);
        String falta = resta == 0 ? "último dia" : resta == 1 ? "falta 1 dia" : "faltam " + resta + " dias";
        if (medir(falta, 13, false) < w - 2 * MARGEM - lm - 12) texto(falta, w - MARGEM, cy, 13, false, texto2, DIR, w);
        float topo = 48;
        int n = Math.max(1, Math.min(os.size(), (int) ((h - topo - 8) / 36)));
        float passo = Math.min(44, (h - topo - 10) / n);
        for (int i = 0; i < n; i++) {
            JSONObject o = os.get(i);
            float y = topo + i * passo + 9;
            int t = tom(o);
            double v = o.getDouble("progress");
            icone(o.optString("icon"), MARGEM + 8, y, 16, t);
            float p = texto(Math.round(v * 100) + "%", w - MARGEM, y, 14, true, texto, DIR, 60);
            texto(o.getString("title"), MARGEM + 25, y, 14, false, texto, ESQ, w - 2 * MARGEM - 25 - p - 10);
            barra(MARGEM + 25, y + 17, w - 2 * MARGEM - 25, v, passou(), t);
        }
        fala = "Objetivos de " + mes().toLowerCase(Locale.ROOT);
    }

    private void objMes() throws JSONException {
        if (vazio(lista("goals"), "Nenhum objetivo")) return;
        double v = dados.getDouble("progress");
        texto("Objetivos", MARGEM, 14 + 11, 16, true, texto, ESQ, w - 2 * MARGEM);
        String n = String.valueOf(Math.round(v * 100));
        // Baixo demais para o número ter a linha dele: vai ao lado do título.
        if (h < 116) texto(n + "%", w - MARGEM, 14 + 11, 22, true, texto, DIR, 90);
        else {
            float tam = Math.min(50, Math.max(30, h * 0.29f));
            float cy = (36 + h - 50) / 2;
            float x = MARGEM + texto(n, MARGEM, cy, tam, true, texto, ESQ, w);
            texto("%", x + 2, cy + tam * 0.17f, tam * 0.48f, true, texto, ESQ, 40);
        }
        barra(MARGEM, h - 14 - 13 - 14, w - 2 * MARGEM, v, passou(), acento);
        String s = Math.round(passou() * 100) + "% do mês passou";
        if (medir(s, 13, false) > w - 2 * MARGEM) s = Math.round(passou() * 100) + "% do mês";
        texto(s, MARGEM, h - 14 - 7, 13, false, texto2, ESQ, w - 2 * MARGEM);
        fala = "Objetivos: " + n + "%. " + s;
    }

    private void objRegistrar() throws JSONException {
        List<JSONObject> qs = lista("quantities");
        if (vazio(qs, "Nada para somar este mês")) return;
        fala = "Registrar nos objetivos";
        int n = Math.max(1, Math.min(qs.size(), (int) ((h - 20) / 46)));
        float passo = Math.min(56, (h - 24) / n);
        float y = (h - n * passo) / 2;
        for (int i = 0; i < n; i++, y += passo) {
            JSONObject q = qs.get(i);
            int t = tom(q);
            float cy = y + passo / 2;
            double v = q.getDouble("value"), meta = q.getDouble("commitment"), soma = q.optDouble("step", 0);
            String nome = q.getString("name");
            icone(q.optString("icon"), MARGEM + 9, cy, 18, t);
            String b = soma > 0 ? "+" + num(soma) : "+";
            float larg = Math.max(56, medir(b, 14, true) + 24);
            float bx = w - MARGEM - larg;
            caixa(bx, cy - 18, w - MARGEM, cy + 18, 18, alfa(t, 0.2f), 0);
            texto(b, bx + larg / 2, cy, 14, true, texto, CENTRO, larg);
            float x = MARGEM + 30, util = bx - 12 - x;
            String un = q.isNull("unit") ? "" : " " + q.getString("unit");
            String conta = num(v) + (meta > 0 ? " de " + num(meta) : "") + un;
            // O nome cede espaço antes da conta, que é o que muda.
            float lc = Math.min(medir(conta, 13, false), util * 0.62f);
            float ln = texto(nome, x, cy - 6, 14, true, texto, ESQ, util - lc - 8);
            texto(conta, x + ln + 8, cy - 6, 13, false, texto2, ESQ, lc + 1);
            barra(x, cy + 11, util, meta > 0 ? v / meta : 0, passou(), t);
            if (soma > 0) zona(bx - 6, y, w, y + passo, nome + ", somar " + num(soma) + un, toque("add", q).put("amount", soma), null);
            else zona(bx - 6, y, w, y + passo, nome + ", registrar no app", null, "mes");
        }
    }

    /* ---------------------------------------------------------------- nova tarefa */
    private void novaBotao() {
        fala = "Nova tarefa";
        zona(0, 0, w, h, fala, null, "nova");
        cruz(w / 2, h / 2, Math.min(w, h) * 0.32f, acento, 2.8f);
    }

    private void novaBarra() {
        fala = "Nova tarefa";
        zona(0, 0, w, h, fala, null, "nova");
        float cy = h / 2, k = 18 / 116f, x = MARGEM + 2, y = cy - 9;
        // As três barras da marca (`Glifo`).
        float[][] g = { { 0, 36, 29, 116 }, { 44, 0, 72, 116 }, { 87, 65, 116, 116 } };
        for (float[] r : g) caixa(x + r[0] * k, y + r[1] * k, x + r[2] * k, y + r[3] * k, 0, acento, 0);
        float m = Math.min(20, h / 2 - 8);
        texto("Nova tarefa", x + 32, cy, 16, false, texto2, ESQ, w - 120);
        mais(w - MARGEM - m, cy, m);
    }

    /* ---------------------------------------------------------------- peças */
    private JSONObject toque(String tipo, JSONObject x) throws JSONException {
        return new JSONObject().put("type", tipo).put("day", dados.getString("day")).put("id", x.getString("id"));
    }

    private void zona(float a, float b, float d, float e, String fala, JSONObject toque, String abre) {
        zonas.add(new Zona(new RectF(a, b, d, e), fala, toque, abre));
    }

    private void abrir(String onde) {
        zona(0, 0, w, h, "", null, onde);
    }

    private int cor(String chave) {
        return ler(ap.optString(chave), Color.GRAY);
    }

    private static int ler(String s, int senao) {
        try {
            return Color.parseColor(s);
        } catch (RuntimeException e) {
            return senao;
        }
    }

    /** A cor da área, já ajustada ao tema pelas telas; uma cor livre que elas ainda não viram vai como está. */
    private int tom(JSONObject x) {
        if (fundo.equals("cor")) return Color.WHITE;
        String nome = x.optString("color");
        JSONObject tons = ap.optJSONObject("tons");
        String s = tons == null ? "" : tons.optString(nome);
        return ler(s.isEmpty() ? nome : s, texto2);
    }

    private static int alfa(int cor, float a) {
        return (Math.round(Color.alpha(cor) * a) << 24) | (cor & 0xffffff);
    }

    /** Traço (`grossura` > 0) ou preenchimento. */
    private void pincel(int cor, float grossura) {
        tinta.setColor(cor);
        tinta.setStyle(grossura > 0 ? Paint.Style.STROKE : Paint.Style.FILL);
        tinta.setStrokeWidth(grossura);
        tinta.setStrokeCap(Paint.Cap.ROUND);
        tinta.setStrokeJoin(Paint.Join.ROUND);
    }

    private void circulo(float cx, float cy, float r, int cor, float grossura) {
        pincel(cor, grossura);
        c.drawCircle(cx, cy, r, tinta);
    }

    private void caixa(float a, float b, float d, float e, float r, int cor, float grossura) {
        pincel(cor, grossura);
        c.drawRoundRect(new RectF(a, b, d, e), r, r, tinta);
    }

    private void linha(float a, float b, float d, float e, int cor, float grossura) {
        pincel(cor, grossura);
        c.drawLine(a, b, d, e, tinta);
    }

    private void certo(float cx, float cy, float tam, int cor) {
        float k = tam / 16;
        linha(cx + (3.6f - 8) * k, cy + 0.4f * k, cx + (6.5f - 8) * k, cy + 3.3f * k, cor, 2 * k);
        linha(cx + (6.5f - 8) * k, cy + 3.3f * k, cx + (12.4f - 8) * k, cy - 3 * k, cor, 2 * k);
    }

    private void cruz(float cx, float cy, float tam, int cor, float grossura) {
        linha(cx - tam / 2, cy, cx + tam / 2, cy, cor, grossura);
        linha(cx, cy - tam / 2, cx, cy + tam / 2, cor, grossura);
    }

    private void mais(float cx, float cy, float r) {
        circulo(cx, cy, r, acento, 0);
        cruz(cx, cy, r * 0.68f, sobreAcento, 2);
    }

    private void barra(float x, float cy, float larg, double v, double marca, int cor) {
        if (larg < 8) return;
        caixa(x, cy - 2.5f, x + larg, cy + 2.5f, 2.5f, trilho, 0);
        float f = (float) (larg * Math.max(0, Math.min(1, v)));
        if (f > 0) caixa(x, cy - 2.5f, x + Math.max(5, f), cy + 2.5f, 2.5f, cor, 0);
        if (marca >= 0) {
            float m = x + (float) (larg * marca);
            caixa(m - 1, cy - 5.5f, m + 1, cy + 5.5f, 1, texto, 0);
        }
    }

    private void icone(String nome, float cx, float cy, float tam, int cor) {
        JSONObject todos = ap.optJSONObject("icones");
        String d = todos == null ? "" : todos.optString(nome, todos.optString("folder"));
        if (d.isEmpty()) return;
        c.save();
        c.translate(cx - tam / 2, cy - tam / 2);
        c.scale(tam / 24, tam / 24);
        pincel(cor, 2);
        c.drawPath(PathParser.createPathFromPathData(d), tinta);
        c.restore();
    }

    /** A cobrinha das telas, cobrindo o widget todo e recortada na forma dele. */
    private void cobrinha(Path forma) {
        JSONObject x = ap.optJSONObject("cobrinha");
        if (x == null) return;
        JSONArray t = x.optJSONArray("tracos");
        float cw = (float) x.optDouble("largura", 412), ch = (float) x.optDouble("altura", 212);
        float k = Math.max(w / cw, h / ch);
        c.save();
        c.clipPath(forma);
        c.translate((w - cw * k) / 2, (h - ch * k) / 2);
        c.scale(k, k);
        pincel(fundo.equals("cor") ? alfa(Color.WHITE, 0.12f) : alfa(cor("base"), 0.1f), 20);
        for (int i = 0; t != null && i < t.length(); i++) c.drawPath(PathParser.createPathFromPathData(t.optString(i)), tinta);
        c.restore();
    }

    private void fonte(float tam, boolean negrito) {
        tinta.setTypeface(negrito ? forte : media);
        tinta.setTextSize(tam * letra);
        tinta.setLetterSpacing(negrito && tam >= 16 ? -0.025f : 0);
    }

    private float medir(String s, float tam, boolean negrito) {
        fonte(tam, negrito);
        return tinta.measureText(s);
    }

    /** Uma linha de texto centrada em `cy`, cortada com reticências em `max`. Devolve a largura usada. */
    private float texto(String s, float x, float cy, float tam, boolean negrito, int cor, float lado, float max) {
        fonte(tam, negrito);
        float larg = tinta.measureText(s);
        if (larg > max) {
            int n = s.length();
            while (n > 0 && tinta.measureText(s.substring(0, n).trim() + "…") > max) n--;
            s = n == 0 ? "" : s.substring(0, n).trim() + "…";
            larg = tinta.measureText(s);
        }
        tinta.setStyle(Paint.Style.FILL);
        tinta.setColor(cor);
        float a = lado == ESQ ? x : lado == DIR ? x - larg : x - larg / 2;
        c.drawText(s, a, cy + tam * letra * 0.355f, tinta);
        return larg;
    }

    private static String num(double n) {
        return new DecimalFormat("#,##0.##", new DecimalFormatSymbols(new Locale("pt", "BR"))).format(n);
    }

    /* Datas do resumo (AAAA-MM-DD), sem fuso. */
    private int diaDaSemana() throws JSONException {
        String[] p = dados.getString("day").split("-");
        int a = Integer.parseInt(p[0]), m = Integer.parseInt(p[1]), d = Integer.parseInt(p[2]);
        int[] t = { 0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4 };
        if (m < 3) a--;
        return (a + a / 4 - a / 100 + a / 400 + t[m - 1] + d) % 7;
    }

    private String dataLonga() throws JSONException {
        return DIAS[diaDaSemana()] + ", " + Integer.parseInt(dados.getString("day").substring(8));
    }

    private String mes() throws JSONException {
        return MESES[Integer.parseInt(dados.getString("day").substring(5, 7)) - 1];
    }
}
