# Ligar o Google Agenda

**No Android há um jeito sem nada disto**: em Configurações, "Google Agenda", "Usar a agenda do celular". O que segue é só para ligar
direto pela conta do Google, que funciona também sem o app do Android.

Feito uma vez, por quem cuida da conta. No fim, "Google Agenda" aparece em Configurações, e cada pessoa conecta a sua.

## 1. Criar o cliente no Google

1. Abra <https://console.cloud.google.com/projectcreate> e crie um projeto, por exemplo "geg-tracker".
2. Abra <https://console.cloud.google.com/apis/library/calendar-json.googleapis.com>, confira se o projeto é o novo e toque em
   "Ativar".
3. Abra <https://console.cloud.google.com/auth/overview> e toque em "Começar". Nome do app: GEG Tracker. Público: **Externo**. Nos
   e-mails, use o seu.
4. Em "Público-alvo", toque em **"Publicar app"**. Sem isso a conexão cai a cada 7 dias. Não é preciso pedir a verificação.
5. Em "Clientes", crie um cliente do tipo **Aplicativo da Web**. Em "URIs de redirecionamento autorizados", ponha exatamente:

   ```
   https://geg-tracker.gabrielescorelguerra.workers.dev/api/v1/calendar/callback
   ```

6. O Google mostra o **ID do cliente** e a **chave secreta**. Deixe essa página aberta: a chave só aparece agora.

## 2. Guardar no Cloudflare

1. Abra <https://dash.cloudflare.com>, depois Workers & Pages, `geg-tracker`, Settings, "Variables and Secrets".
2. Adicione os dois com o tipo **Secret** e toque em "Deploy":
   - `GOOGLE_CLIENT_ID`: o ID do cliente;
   - `GOOGLE_CLIENT_SECRET`: a chave secreta.

Os dois nunca vão para o repositório, que é público, nem para uma conversa.

## 3. Conectar

Em Configurações, abra "Google Agenda" e toque em "Conectar" (no app do Android, "Usar a conta do Google"). O Google avisa que o app não foi verificado: toque em
"Avançado" e em "Acessar GEG Tracker". O aviso aparece porque o app é seu e não passou pela revisão do Google.

## Se algo der errado

- **redirect_uri_mismatch**: o endereço do passo 1.5 está diferente. Tem de ser igual, sem barra no fim.
- **"Google Agenda" não aparece em Configurações**: falta um dos dois segredos, ou o nome dele está errado.
- **"Precisa conectar de novo"**: a autorização foi retirada no Google, o app não foi publicado (passo 1.4) ou a chave secreta mudou.
