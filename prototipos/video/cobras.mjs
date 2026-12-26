import { tracosCobrinha } from '@geg-labs/core';
import { writeFileSync } from 'node:fs';
writeFileSync(new URL('./telas/cobras.js', import.meta.url), 'window.COBRAS=' + JSON.stringify(tracosCobrinha('atravessa', 0.3, 20)));
