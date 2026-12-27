import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@geg-labs/react/styles.css';
import '@geg-labs/fonts/jakarta.css';
import './tela/app.css';
import './app.css';
import './tela/toque.css';
import { prepararNativo } from './nativo/nativo';
import { Raiz } from './Raiz';
import { prepararToque } from './tela/toque';

prepararToque();
await prepararNativo();

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <Raiz />
  </StrictMode>,
);
