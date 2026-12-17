# Ícones do app Android

Ícones do launcher enviados pelo usuário (2026-12-17): `res/mipmap-*` com o ícone adaptativo (fundo com o
pattern da logo, frente com o glifo, versão monocromática) e `play_store_512.png`. Na etapa 3b (Capacitor,
ADR 21), copie `res/` para `android/app/src/main/res/` depois do `npx cap add android`.

O favicon e os ícones da web (`apps/web/public/icones/`) foram gerados do `play_store_512.png`.

Atenção: em `ic_launcher_background.png` o pattern só cobre o quadrado central (de 72 a 360 px no xxxhdpi); as
bordas ficam lisas. Em launchers que cortam pouco do ícone adaptativo, as bordas lisas podem aparecer.

A textura do painel do login (`apps/web/src/marca/padrao.png`) é gerada no mesmo estilo do pattern do ícone
(reação-difusão em labirinto), mas emenda lado a lado. O pattern do ícone é um recorte único, sem emenda, e
ampliado para cobrir o painel ficava grande demais.
