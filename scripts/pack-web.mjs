import { execFileSync } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const destination = resolve(process.argv[2] || 'dist');
const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
const revision = execFileSync('git', ['rev-parse', '--short=12', 'HEAD'], {
  encoding: 'utf8',
}).trim();
const stage = mkdtempSync(join(tmpdir(), 'openim-web-'));

try {
  // The Web app supplies its own matched Core WASM, SQL WASM and Go runtime.
  for (const file of ['lib', 'LICENSE', 'README.md']) {
    cpSync(file, join(stage, file), { recursive: true });
  }
  const { name, version, license, main, module, types, exports } = manifest;
  const pkg = {
    name,
    version: version + '.fork.g' + revision,
    private: true,
    license,
    main,
    module,
    types,
    exports,
  };
  writeFileSync(
    join(stage, 'package.json'),
    JSON.stringify(pkg, null, 2) + '\n'
  );
  mkdirSync(destination, { recursive: true });
  execFileSync(
    'npm',
    ['pack', '--ignore-scripts', '--silent', '--pack-destination', destination],
    {
      cwd: stage,
      stdio: 'inherit',
    }
  );
} finally {
  rmSync(stage, { recursive: true, force: true });
}
