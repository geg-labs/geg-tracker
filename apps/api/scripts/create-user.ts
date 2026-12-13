/**
 * Cria (ou redefine a senha de) um usuário no D1.
 *
 *   pnpm --filter @geg/api create-user -- --local
 *   pnpm --filter @geg/api create-user -- --remote
 *
 * A senha é digitada no terminal (sem eco), transformada em hash localmente e só o hash vai ao banco.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { uuidv7 } from '@geg/schemas';
import { hashPassword } from '../src/auth/password';

const target = process.argv.includes('--remote') ? '--remote' : '--local';

const rl = createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: Boolean(process.stdin.isTTY),
});
const output = rl as unknown as { _writeToOutput: (s: string) => void };
const writeToOutput = output._writeToOutput.bind(rl);
let muted = false;
// Enquanto `muted`, nada do que é digitado aparece no terminal.
output._writeToOutput = (s: string) => {
  if (!muted) writeToOutput(s);
};
// O iterador guarda as linhas em buffer (funciona também com entrada via pipe).
const lines = rl[Symbol.asyncIterator]();

async function ask(question: string, hidden = false): Promise<string> {
  process.stdout.write(question);
  muted = hidden;
  const { value } = await lines.next();
  if (hidden) {
    muted = false;
    process.stdout.write('\n');
  }
  return typeof value === 'string' ? value : '';
}

const sqlString = (s: string) => `'${s.replace(/'/g, "''")}'`;

async function main() {
  console.log(`Criando usuário no D1 (${target.slice(2)}).`);
  const username = (await ask('Username: ')).trim();
  const name = (await ask('Nome: ')).trim() || username;
  const timezone = (await ask('Fuso (America/Sao_Paulo): ')).trim() || 'America/Sao_Paulo';
  const password = await ask('Senha: ', true);
  const confirm = await ask('Confirme a senha: ', true);
  rl.close();

  if (!/^[a-z0-9_.-]{1,64}$/i.test(username)) throw new Error('Username inválido.');
  if (password.length < 12) throw new Error('Use uma senha com pelo menos 12 caracteres.');
  if (password !== confirm) throw new Error('As senhas não conferem.');
  Intl.DateTimeFormat(undefined, { timeZone: timezone }); // valida o fuso

  const h = await hashPassword(password);
  const now = Date.now();
  const sql = `INSERT INTO users (id, username, name, timezone, day_start, password_hash, password_salt, password_iterations, created_at, updated_at)
VALUES (${sqlString(uuidv7())}, ${sqlString(username)}, ${sqlString(name)}, ${sqlString(timezone)}, '04:00', ${sqlString(h.hash)}, ${sqlString(h.salt)}, ${h.iterations}, ${now}, ${now})
ON CONFLICT(username) DO UPDATE SET password_hash = excluded.password_hash, password_salt = excluded.password_salt,
  password_iterations = excluded.password_iterations, updated_at = excluded.updated_at;
DELETE FROM sessions WHERE user_id = (SELECT id FROM users WHERE username = ${sqlString(username)});
`;

  const dir = mkdtempSync(path.join(tmpdir(), 'geg-user-'));
  const file = path.join(dir, 'user.sql');
  try {
    writeFileSync(file, sql, { mode: 0o600 });
    execFileSync('pnpm', ['exec', 'wrangler', 'd1', 'execute', 'DB', target, '--file', file], {
      stdio: 'inherit',
      cwd: path.join(import.meta.dirname, '..'),
    });
    console.log(`Usuário "${username}" pronto. Sessões anteriores foram encerradas.`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
