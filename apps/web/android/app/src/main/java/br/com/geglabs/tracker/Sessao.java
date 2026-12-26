package br.com.geglabs.tracker;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Token da sessão cifrado (AES-GCM) com uma chave que nunca sai do Android Keystore. */
final class Sessao {

    private static final String CHAVE = "geg-sessao";
    private static final String COFRE = "AndroidKeyStore";
    private static final String CIFRA = "AES/GCM/NoPadding";
    private final SharedPreferences dados;

    Sessao(Context c) {
        dados = c.getSharedPreferences("sessao", Context.MODE_PRIVATE);
    }

    private SecretKey chave() throws Exception {
        KeyStore cofre = KeyStore.getInstance(COFRE);
        cofre.load(null);
        SecretKey k = (SecretKey) cofre.getKey(CHAVE, null);
        if (k != null) return k;
        KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, COFRE);
        g.init(
            new KeyGenParameterSpec.Builder(CHAVE, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build()
        );
        return g.generateKey();
    }

    void guardar(String token) throws Exception {
        Cipher c = Cipher.getInstance(CIFRA);
        c.init(Cipher.ENCRYPT_MODE, chave());
        byte[] cifrado = c.doFinal(token.getBytes(StandardCharsets.UTF_8));
        dados
            .edit()
            .putString("iv", Base64.encodeToString(c.getIV(), Base64.NO_WRAP))
            .putString("token", Base64.encodeToString(cifrado, Base64.NO_WRAP))
            .apply();
    }

    /** Sem sessão, ou se ela não puder ser lida: null (a pessoa entra de novo). */
    String ler() {
        String iv = dados.getString("iv", null);
        String token = dados.getString("token", null);
        if (iv == null || token == null) return null;
        try {
            Cipher c = Cipher.getInstance(CIFRA);
            c.init(Cipher.DECRYPT_MODE, chave(), new GCMParameterSpec(128, Base64.decode(iv, Base64.NO_WRAP)));
            return new String(c.doFinal(Base64.decode(token, Base64.NO_WRAP)), StandardCharsets.UTF_8);
        } catch (Exception e) {
            apagar();
            return null;
        }
    }

    void apagar() {
        dados.edit().clear().apply();
    }
}
