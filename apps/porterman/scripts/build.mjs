import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { cp, mkdir, rm } from 'node:fs/promises';
import { extname, resolve } from 'node:path';

const portermanDir = resolve(import.meta.dirname, '..');
const uiDir = resolve(portermanDir, '..', 'ui');
const uiDistDir = resolve(uiDir, 'dist');
const targetUiDistDir = resolve(portermanDir, 'dist', 'ui');

function run(command, args, cwd) {
  const options = { cwd, stdio: 'inherit' };
  const pnpmPath = command === 'pnpm' ? process.env.npm_execpath : undefined;

  const result =
    pnpmPath && extname(pnpmPath).toLowerCase() === '.exe'
      ? spawnSync(pnpmPath, args, options)
      : pnpmPath
        ? spawnSync(process.execPath, [pnpmPath, ...args], options)
        : process.platform === 'win32'
          ? spawnSync(
              [command, ...args.map((arg) => (/\s/.test(arg) ? `"${arg}"` : arg))].join(' '),
              { ...options, shell: true },
            )
          : spawnSync(command, args, options);

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

console.log('Building apps/ui...');
run('pnpm', ['build'], uiDir);

if (!existsSync(uiDistDir)) {
  throw new Error(`Hasil build tidak ditemukan di: ${uiDistDir}`);
}

console.log('Building apps/porterman...');
run('pnpm', ['run', 'clean'], portermanDir);
run('pnpm', ['run', 'build:esm'], portermanDir);
run('pnpm', ['run', 'build:cjs'], portermanDir);

console.log('Copying apps/ui/dist to apps/porterman/dist/ui...');
await rm(targetUiDistDir, { recursive: true, force: true });
await mkdir(targetUiDistDir, { recursive: true });
await cp(uiDistDir, targetUiDistDir, { recursive: true });

console.log('Build selesai.');
