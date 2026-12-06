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
