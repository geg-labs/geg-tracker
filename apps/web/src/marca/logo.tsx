/* Logo real do GEG Tracker (enviada pelo usuário em android.zip, 2026-12-17), no lugar do `IconeApp` do DS.
`Logo` é o ícone inteiro (fundo com o pattern, glifo e sombra longa), recortado com o raio do `IconeApp`.
`Glifo` são as três barras retas do ícone, medidas do `ic_launcher_monochrome`, em `currentColor`. */
import logo from './logo-128.png';

/** L1: a logo fica sempre laranja (é a marca) · L2: a logo acompanha a cor principal. Em validação. */
export type VarianteLogo = 'fixa' | 'cor';
let VARIANTE_LOGO: VarianteLogo = 'fixa';
export const definirVarianteLogo = (v: VarianteLogo) => {
  VARIANTE_LOGO = v;
};

export function Logo({ tamanho }: { tamanho: number }) {
  const raio = 'calc(var(--geg-raio-cartao) * .6 + 2px)';
  const img = (
    <img
      className="geg-logo"
      src={logo}
      width={tamanho}
      height={tamanho}
      alt=""
      draggable={false}
      style={{ borderRadius: raio, display: 'block', flex: 'none' }}
    />
  );
  if (VARIANTE_LOGO === 'fixa') return img;
  // Tingida: o pattern e a sombra mantêm a luminosidade e ganham o matiz da cor principal.
  return (
    <span
      className="geg-logo-cor"
      style={{
        display: 'block',
        flex: 'none',
        width: tamanho,
        height: tamanho,
        borderRadius: raio,
        background: 'var(--geg-primaria)',
        isolation: 'isolate',
        overflow: 'hidden',
      }}
    >
      {img}
    </span>
  );
}

export function Glifo({ tamanho }: { tamanho: number }) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 116 116"
      fill="currentColor"
      aria-hidden="true"
    >
      <rect x="0" y="36" width="29" height="80" />
      <rect x="44" y="0" width="28" height="116" />
      <rect x="87" y="65" width="29" height="51" />
    </svg>
  );
}
