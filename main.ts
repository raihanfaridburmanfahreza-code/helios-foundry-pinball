// HELIOS FOUNDRY 3D — Make.fun Pinball Entry Packager (Node 22, standard library only).
// Copies static offline game/ (including vendored game/vendor/three.min.js) and screenshots/
// into /output (or MAKEFUN_OUTPUT_DIR) and emits deterministic /output/dossier.json.

import {
  closeSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const ROOT_DIR = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const SCORER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyAssets(srcRoot: string, dstRoot: string): void {
  mkdirSync(dstRoot, { recursive: true });
  cpSync(join(srcRoot, 'game'), join(dstRoot, 'game'), { recursive: true });
  const shotsOut = join(dstRoot, 'screenshots');
  mkdirSync(shotsOut, { recursive: true });
  const shotsIn = join(srcRoot, 'screenshots');
  if (existsSync(shotsIn)) {
    cpSync(shotsIn, shotsOut, { recursive: true });
  }
}

function inspectRefusals(dir: string, caps: DossierCaps): string[] {
  const issues: string[] = [];
  const gameRoot = join(dir, 'game');
  if (!existsSync(gameRoot) || !lstatSync(gameRoot).isDirectory()) {
    issues.push('dossier: game/ directory is missing');
  } else {
    const stack = [''];
    let count = 0;
    let totalBytes = 0;
    let hasIndex = false;
    while (stack.length > 0) {
      const rel = stack.pop()!;
      const abs = rel === '' ? gameRoot : join(gameRoot, rel);
      for (const entry of readdirSync(abs, { withFileTypes: true })) {
        const relPosix = rel === '' ? entry.name : `${rel}/${entry.name}`;
        if (Buffer.byteLength(relPosix) > (caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)) {
          issues.push(`dossier cap: game/${relPosix} path too long`);
        }
        count += 1;
        const st = lstatSync(join(gameRoot, relPosix));
        if (st.isDirectory()) stack.push(relPosix);
        else if (st.isFile()) {
          totalBytes += st.size;
          if (relPosix === 'index.html') {
            hasIndex = true;
            if (st.size > INDEX_HTML_MAX_BYTES) issues.push('dossier cap: game/index.html too large');
          }
        } else {
          issues.push(`dossier: game/${relPosix} is not a regular file or directory`);
        }
      }
    }
    if (!hasIndex) issues.push('dossier: game/index.html is missing');
    if (count > (caps.game_max_files ?? Infinity)) issues.push(`dossier cap: game/ entry count ${count}`);
    if (totalBytes > (caps.game_max_bytes ?? Infinity)) issues.push(`dossier cap: game/ bytes ${totalBytes}`);
  }

  const shotsRoot = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (existsSync(shotsRoot) && lstatSync(shotsRoot).isDirectory()) {
    const files = readdirSync(shotsRoot, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (files.length < 3 || files.length > maxShots) {
      issues.push(`dossier cap: screenshots/ count ${files.length}`);
    }
    const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of files) {
      const p = join(shotsRoot, name);
      const sz = lstatSync(p).size;
      if (sz > maxBytes) issues.push(`dossier cap: screenshots/${name} is ${sz} bytes`);
      const head = Buffer.alloc(8);
      const fd = openSync(p, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(pngSig) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        issues.push(`dossier: screenshots/${name} is not PNG or JPEG`);
      }
    }
  }
  return issues;
}

function main(): void {
  copyAssets(ROOT_DIR, OUTPUT_DIR);
  try {
    const bytes = buildDossier(OUTPUT_DIR, SCORER_CAPS);
    writeFileSync(join(OUTPUT_DIR, 'dossier.json'), bytes);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    const issues = inspectRefusals(OUTPUT_DIR, SCORER_CAPS);
    console.error([`main.ts: buildDossier refused (${err.message})`, ...issues.map((i) => `  - ${i}`)].join('\n'));
    process.exitCode = 1;
  }
}

main();
