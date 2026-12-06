import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = new URL('./',import.meta.url);
const cli = fileURLToPath(new URL('node_modules/@medusajs/cli/cli.js',root));
const built = new URL('./.medusa/server/',root);
const run = spawnSync(process.execPath,[cli,'exec','./src/scripts/import-catalog.js'],{
  cwd:fileURLToPath(built), stdio:'inherit'
});
if (run.error) throw run.error;
process.exitCode = run.status ?? 1;
