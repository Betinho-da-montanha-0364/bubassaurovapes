import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const built = new URL('./.medusa/server/', import.meta.url);
const root = new URL('./', import.meta.url);
const config = new URL('medusa-config.js', built);
const cli = fileURLToPath(new URL('node_modules/@medusajs/cli/cli.js', root));
const cwd = fileURLToPath(existsSync(config) ? built : root);
const result = spawnSync(process.execPath, [cli, 'db:migrate'], {
  cwd,
  stdio: 'inherit',
  env: { ...process.env, TS_NODE_TRANSPILE_ONLY: 'true' },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;

if (process.exitCode === 0 && process.env.MEDUSA_IMPORT_ON_START === 'true' && existsSync(config)) {
  const imported = spawnSync(process.execPath,[cli,'exec','./src/scripts/import-catalog.js'],{
    cwd, stdio:'inherit'
  });
  if (imported.status !== 0) console.error('A importação de rascunhos não foi concluída. O painel continuará disponível.');
}

if (process.exitCode === 0 && process.env.MEDUSA_INITIAL_ADMIN_EMAIL && process.env.MEDUSA_INITIAL_ADMIN_PASSWORD && existsSync(config)) {
  const admin = spawnSync(process.execPath,[cli,'user','--email',process.env.MEDUSA_INITIAL_ADMIN_EMAIL,
    '--password',process.env.MEDUSA_INITIAL_ADMIN_PASSWORD],{cwd,stdio:'ignore'});
  if (admin.status === 0) console.log('Administrador inicial criado.');
  else console.log('Administrador inicial não criado. Verifique se já existe uma conta com esse e-mail.');
}
