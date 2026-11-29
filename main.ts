// Ember Fist entry driver (Node 22, standard library only): copy game/ and
// screenshots/ beside this file into MAKEFUN_OUTPUT_DIR and write the dossier
// the judge reads, with the vendored make.fun builder.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_SCHEMA, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse, so the run fails here first.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

let wrote = false;
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  wrote = true;
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalText(out, caps, err));
  process.exitCode = 1;
}
if (wrote) confirmOutput(out);

/** Re-read the output dir after the build: game/ must be there, the screenshots
 * must be present, and dossier.json must parse with the right schema. Prints one
 * confirmation line; throws when anything is missing so a bad build fails loud. */
function confirmOutput(dir) {
  const gameDir = join(dir, 'game');
  if (!isDir(gameDir)) throw new Error(`confirmOutput: ${dir} has no game/`);
  const shotsDir = join(dir, 'screenshots');
  const shots = isDir(shotsDir) ? readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort() : [];
  if (shots.length === 0) throw new Error(`confirmOutput: ${dir} has no screenshots`);
  const dossier = JSON.parse(readFileSync(join(dir, 'dossier.json'), 'utf8'));
  if (dossier.schema !== DOSSIER_SCHEMA) throw new Error(`confirmOutput: dossier schema is ${dossier.schema}`);
  console.log(`output confirmed: game/, screenshots/ (${shots.length} JPEGs) and dossier.json are all present`);
}

// ---- refusal report: every reason buildDossier would refuse, in plain words ----

function isDir(path) {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function countTree(dir) {
  let files = 0;
  let bytes = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const cur = stack.pop();
    let entries;
    try {
      entries = readdirSync(cur, { withFileTypes: true });
    } catch {
      return null;
    }
    for (const e of entries) {
      const p = join(cur, e.name);
      if (e.isDirectory()) stack.push(p);
      else if (e.isFile()) {
        files++;
        bytes += lstatSync(p).size;
      } else return null;
    }
  }
  return { files, bytes };
}

/** Every refusal buildDossier would make of the output dir, one line each. */
function refusalText(dir, caps, err) {
  const found = [];
  const gameDir = join(dir, 'game');
  if (!isDir(gameDir)) {
    found.push('dossier: game/ is missing or not a directory');
  } else {
    const index = join(gameDir, 'index.html');
    if (!existsSync(index)) found.push('dossier: game/index.html is missing');
    else if (lstatSync(index).size > 1024 * 1024) found.push('dossier cap: game/index.html is over 1 MiB');
    const tree = countTree(gameDir);
    if (tree === null) found.push('dossier: game/ holds a link or special file, or cannot be read');
    else {
      if (tree.files > (caps.game_max_files ?? Infinity)) found.push(`dossier cap: game/ holds ${tree.files} files (max ${caps.game_max_files})`);
      if (tree.bytes > (caps.game_max_bytes ?? Infinity)) found.push(`dossier cap: game/ comes to ${tree.bytes} bytes (max ${caps.game_max_bytes})`);
    }
  }
  const shotsDir = join(dir, 'screenshots');
  if (!isDir(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > (caps.screenshots?.max ?? 4)) found.push(`dossier cap: screenshots/ has ${shots.length} files (max ${caps.screenshots?.max})`);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const p = join(shotsDir, name);
      const size = lstatSync(p).size;
      if (size > (caps.screenshots?.max_bytes ?? 262144)) found.push(`dossier cap: screenshots/${name} is ${size} bytes (max ${caps.screenshots?.max_bytes})`);
      const head = Buffer.alloc(8);
      const fd = openSync(p, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length} ${found.length === 1 ? 'reason' : 'reasons'}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
