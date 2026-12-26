# Ícones do app Android

Ícones do launcher enviados pelo usuário (2026-12-17): `res/mipmap-*` com o ícone adaptativo (fundo com o
pattern da logo, frente com o glifo, versão monocromática) e `play_store_512.png`. Já estão copiados em
`apps/web/android/app/src/main/res/`; ao trocar um ícone, troque nos dois lugares.

O favicon e os ícones da web (`apps/web/public/icones/`) foram gerados do `play_store_512.png`.

Atenção: em `ic_launcher_background.png` o pattern só cobre o quadrado central (de 72 a 360 px no xxxhdpi); as
bordas ficam lisas. Em launchers que cortam pouco do ícone adaptativo, as bordas lisas podem aparecer.


No app web, a logo real substitui o `IconeApp` do DS (`apps/web/src/marca/logo.tsx`, 2026-12-17): `Logo` é o
ícone em 128 px (`logo-128.png`, gerado do `play_store_512.png`) e `Glifo` são as três barras retas, medidas do
`ic_launcher_monochrome`, usadas em branco no painel do login.
