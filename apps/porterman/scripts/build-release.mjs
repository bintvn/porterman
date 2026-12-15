import { cp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));

await rm('./release', { recursive: true, force: true });
await cp('./package.json', './release/package.json');
await cp('./dist', './release/dist', { recursive: true });
await cp('./CHANGELOG.md', './release/CHANGELOG.md');
await cp('./LICENSE', './release/LICENSE');
await cp('./README.md', './release/README.md');

const packageJson = await readFile('./release/package.json');
const newPackageJson = JSON.parse(packageJson);
newPackageJson.name = 'porterman';

delete newPackageJson.scripts;
delete newPackageJson.devDependencies;

await writeFile('./release/package.json', JSON.stringify(newPackageJson, null, 2), 'utf-8');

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

run('pnpm', ['pack'], './release');

const archiveName = `${newPackageJson.name}-${newPackageJson.version}.tgz`;
await rename(`./release/${archiveName}`, `./${archiveName}`);
await rm('./release', { recursive: true, force: true });
