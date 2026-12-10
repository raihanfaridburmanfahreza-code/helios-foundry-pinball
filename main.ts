// HELIOS FOUNDRY — Make.fun Pinball Entry Packager (Node 22, standard library only).
// Copies static offline game/ and screenshots/ into /output (or MAKEFUN_OUTPUT_DIR)
// and emits deterministic /output/dossier.json using the unmodified vendor/makefun-game.ts SDK.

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

function copyEntryAssets(sourceRoot: string, targetRoot: string): void {
  mkdirSync(targetRoot, { recursive: true });
  cpSync(join(sourceRoot, 'game'), join(targetRoot, 'game'), { recursive: true });
  const screenshotsDest = join(targetRoot, 'screenshots');
  mkdirSync(screenshotsDest, { recursive: true });
  const screenshotsSrc = join(sourceRoot, 'screenshots');
  if (existsSync(screenshotsSrc)) {
    cpSync(screenshotsSrc, screenshotsDest, { recursive: true });
  }
}

function collectRefusals(dir: string, caps: DossierCaps): string[] {
  const issues: string[] = [];
  const fmt = (value: number): string => value.toLocaleString('en-US');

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
        const posixPath = rel === '' ? entry.name : `${rel}/${entry.name}`;
        const pathBytes = Buffer.byteLength(posixPath);
        if (pathBytes > (caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)) {
          issues.push(`dossier cap: game/${posixPath} exceeds path byte limit (${fmt(pathBytes)})`);
        }
        count += 1;
        const st = lstatSync(join(gameRoot, posixPath));
        if (st.isDirectory()) {
          stack.push(posixPath);
        } else if (st.isFile()) {
          totalBytes += st.size;
          if (posixPath === 'index.html') {
            hasIndex = true;
            if (st.size > INDEX_HTML_MAX_BYTES) {
              issues.push(`dossier cap: game/index.html is ${fmt(st.size)} bytes`);
            }
          }
        } else {
          issues.push(`dossier: game/${posixPath} must be a plain file or directory`);
        }
      }
    }
    if (!hasIndex) issues.push('dossier: game/index.html is missing');
    if (count > (caps.game_max_files ?? Infinity)) {
      issues.push(`dossier cap: game/ contains ${fmt(count)} entries`);
    }
    if (totalBytes > (caps.game_max_bytes ?? Infinity)) {
      issues.push(`dossier cap: game/ total size is ${fmt(totalBytes)} bytes`);
    }
  }

  const shotsRoot = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsRoot) || !lstatSync(shotsRoot).isDirectory()) {
    issues.push('dossier: screenshots/ directory is missing');
  } else {
    const names = readdirSync(shotsRoot, { withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();
    if (names.length < 3 || names.length > maxShots) {
      issues.push(`dossier cap: screenshots/ has ${names.length} files (expected 3..${maxShots})`);
    }
    const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of names) {
      const fullPath = join(shotsRoot, name);
      const size = lstatSync(fullPath).size;
      if (size > maxBytes) {
        issues.push(`dossier cap: screenshots/${name} is ${fmt(size)} bytes (max ${fmt(maxBytes)})`);
      }
      const header = Buffer.alloc(8);
      const fd = openSync(fullPath, 'r');
      try {
        readSync(fd, header, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = header.equals(pngSig);
      const isJpg = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
      if (!isPng && !isJpg) {
        issues.push(`dossier: screenshots/${name} is not a valid PNG or JPEG`);
      }
    }
  }

  return issues;
}

function main(): void {
  copyEntryAssets(ROOT_DIR, OUTPUT_DIR);
  try {
    const dossierBytes = buildDossier(OUTPUT_DIR, SCORER_CAPS);
    writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossierBytes);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    const issues = collectRefusals(OUTPUT_DIR, SCORER_CAPS);
    const lines = [
      `main.ts: buildDossier refused this entry (${err.message})`,
      ...issues.map((item) => `  - ${item}`),
    ];
    console.error(lines.join('\n'));
    process.exitCode = 1;
  }
}

main();
