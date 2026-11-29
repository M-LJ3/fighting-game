// Ember Fist — the make.fun entry driver for "Make the best two-player fighting
// game" (Node 22, standard library only). It copies this directory's game/ and
// screenshots/ into MAKEFUN_OUTPUT_DIR (default /output when the variable is unset)
// and writes /output/dossier.json with the vendored make.fun dossier builder.
//
// The dossier caps come from the bounty's own gate: the text may hold at most
// 163840 bytes, at most 4 screenshots each at most 256 KiB, and game/ at most 993
// entries, 48 MiB of files, and paths of at most 1000 bytes. Passing the same caps
// to the builder makes a local run refuse exactly where the scorer would.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Copy the entry's two trees into the output directory, fresh each run. */
function copyEntry(): void {
  mkdirSync(outDir, { recursive: true });
  cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  }
}

const fmt = (n: number): string => n.toLocaleString('en-US');
const isDir = (path: string): boolean => {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
};

/**
 * Every cap the output breaks, one line each, checked the same way the builder
 * checks them: the game tree (entries, bytes, path lengths, no links, index.html
 * present and under 1 MiB) and the screenshots (one to four images, each under
 * 256 KiB, PNG or JPEG by magic bytes). The builder stops at its first refusal;
 * this list shows all of them so a local run can fix everything at once.
 */
function outputRefusals(): string[] {
  const found: string[] = [];
  const gameDir = join(outDir, 'game');
  if (!isDir(gameDir)) {
    found.push('dossier: game/ is missing or not a directory');
  } else {
    let entries = 0;
    let bytes = 0;
    const stack: string[] = [''];
    let indexBytes: number | undefined;
    while (stack.length > 0) {
      const rel = stack.pop()!;
      let listing;
      try {
        listing = readdirSync(rel === '' ? gameDir : join(gameDir, rel), { withFileTypes: true });
      } catch {
        found.push(`dossier: game/${rel === '' ? '' : `${rel}/`} cannot be read`);
        continue;
      }
      for (const e of listing) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        if (Buffer.byteLength(path) > caps.game_path_max_bytes!) {
          found.push(`dossier cap: game/${path} is a path of ${fmt(Buffer.byteLength(path))} bytes (max ${fmt(caps.game_path_max_bytes!)})`);
        }
        entries++;
        const st = lstatSync(join(gameDir, path));
        if (st.isDirectory()) stack.push(path);
        else if (st.isFile()) {
          bytes += st.size;
          if (path === 'index.html') indexBytes = st.size;
        } else {
          found.push(`dossier: game/${path} is a symbolic link or special file`);
        }
      }
    }
    if (entries > caps.game_max_files!) found.push(`dossier cap: game/ has ${fmt(entries)} files and directories (max ${fmt(caps.game_max_files!)})`);
    if (bytes > caps.game_max_bytes!) found.push(`dossier cap: game/'s files come to ${fmt(bytes)} bytes (max ${fmt(caps.game_max_bytes!)})`);
    if (indexBytes === undefined) found.push('dossier: game/index.html is missing');
    else if (indexBytes > 1024 * 1024) found.push(`dossier cap: game/index.html is ${fmt(indexBytes)} bytes (max 1,048,576)`);
  }
  const shotsDir = join(outDir, 'screenshots');
  if (!isDir(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > caps.screenshots!.max) found.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max ${fmt(caps.screenshots!.max)})`);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      const size = lstatSync(path).size;
      if (size > caps.screenshots!.max_bytes) {
        found.push(`dossier cap: screenshots/${name} is ${fmt(size)} bytes (max ${fmt(caps.screenshots!.max_bytes)})`);
      }
      const head = readFileSync(path).subarray(0, 8);
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  }
  return found;
}

/** Build the entry: copy the trees, then write the dossier. */
function main(): void {
  copyEntry();
  try {
    writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
    console.log(`dossier.json written to ${join(outDir, 'dossier.json')}`);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    const found = outputRefusals();
    if (found.length === 0) {
      console.error(`main.ts: no dossier.json written: ${err.message}`);
    } else {
      console.error(
        [
          `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
          ...found.map((line) => `  ${line}`),
          `(buildDossier stopped at the first it met: ${err.message})`,
        ].join('\n'),
      );
    }
    process.exitCode = 1;
    return;
  }
  confirmOutput(outDir);
}

/**
 * A second look at what was just written: game/ with its index.html, screenshots/
 * with its three JPEGs, and a dossier.json that parses and names the dossier
 * schema. Any gap throws, so a bad output fails loudly instead of shipping.
 */
function confirmOutput(dir: string): void {
  const missing: string[] = [];
  const gameDir = join(dir, 'game');
  if (!isDir(gameDir)) missing.push('game/');
  else if (!existsSync(join(gameDir, 'index.html'))) missing.push('game/index.html');
  const shotsDir = join(dir, 'screenshots');
  const wanted = ['1-start.jpg', '2-play.jpg', '3-end.jpg'];
  if (!isDir(shotsDir)) missing.push('screenshots/');
  else for (const name of wanted) if (!existsSync(join(shotsDir, name))) missing.push(`screenshots/${name}`);
  const dossierPath = join(dir, 'dossier.json');
  if (!existsSync(dossierPath)) missing.push('dossier.json');
  else {
    const parsed = JSON.parse(readFileSync(dossierPath, 'utf8')) as { schema?: unknown };
    if (parsed.schema !== 'makefun/dossier/v1') missing.push('dossier.json (wrong schema)');
  }
  if (missing.length > 0) throw new Error(`main.ts: output incomplete, missing: ${missing.join(', ')}`);
  console.log('output confirmed: game/, screenshots/ (3 JPEGs) and dossier.json are all present');
}

main();
