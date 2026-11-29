// Ember Clash hand-in (Node 22, standard library only). The game is plain static
// files under game/ plus screenshots/; this program copies both into the output
// directory and writes dossier.json with the vendored make.fun library, which
// is what the judge reads. Outside the grader, MAKEFUN_OUTPUT_DIR stands in
// for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Start from a clean output directory so a stale file from an earlier run can
// never leak into the entry; both runs of the grader then write the same bytes.
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the dossier's bytes; the
// rest refuse an entry the scorer would refuse, so a local run fails loudly
// here instead of silently at grading time.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(outDir, caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals, in this entry's own words ----
// buildDossier stops at the first problem it meets; these helpers re-walk the
// output the same way and list every problem, so one failed run names them all.

interface Found {
  path: string;
  problem: string;
}

/** Every plain entry under `dir`, as relative paths with sizes and kinds. */
function listTree(dir: string): { entries: Found[]; files: { rel: string; bytes: number }[]; dirs: string[] } {
  const problems: Found[] = [];
  const files: { rel: string; bytes: number }[] = [];
  const dirs: string[] = [];
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    let children;
    try {
      children = readdirSync(rel === '' ? dir : join(dir, rel), { withFileTypes: true });
    } catch {
      problems.push({ path: rel === '' ? dir : rel, problem: 'cannot be read' });
      continue;
    }
    for (const child of children) {
      const childRel = rel === '' ? child.name : `${rel}/${child.name}`;
      let st;
      try {
        st = lstatSync(join(dir, childRel));
      } catch {
        problems.push({ path: childRel, problem: 'cannot be statted' });
        continue;
      }
      if (st.isDirectory()) {
        dirs.push(childRel);
        stack.push(childRel);
      } else if (st.isFile()) {
        files.push({ rel: childRel, bytes: st.size });
      } else {
        problems.push({ path: childRel, problem: 'is a link or special file, not a plain file' });
      }
    }
  }
  return { entries: problems, files, dirs };
}

/** Every cap or rule the output breaks, as one line each. */
function findRefusals(outDir: string, caps: DossierCaps): string[] {
  const lines: string[] = [];
  const num = (v: number): string => v.toLocaleString('en-US');

  const gameDir = join(outDir, 'game');
  if (!existsSync(gameDir)) {
    lines.push('dossier: game/ is missing (the static game, its index.html at its root)');
  } else {
    const tree = listTree(gameDir);
    lines.push(...tree.entries.map((e) => `dossier: game/${e.path} ${e.problem}`));
    const totalEntries = tree.files.length + tree.dirs.length;
    if (totalEntries > caps.game_max_files) {
      lines.push(`dossier cap: game/ has ${num(totalEntries)} files and directories (max ${num(caps.game_max_files)})`);
    }
    const totalBytes = tree.files.reduce((sum, f) => sum + f.bytes, 0);
    if (totalBytes > caps.game_max_bytes) {
      lines.push(`dossier cap: game/ files come to ${num(totalBytes)} bytes (max ${num(caps.game_max_bytes)})`);
    }
    for (const f of tree.files) {
      if (Buffer.byteLength(f.rel) > (caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)) {
        lines.push(`dossier cap: game/${f.rel} is a path of ${num(Buffer.byteLength(f.rel))} bytes (max ${num(caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)})`);
      }
    }
    const index = tree.files.find((f) => f.rel === 'index.html');
    if (tree.dirs.includes('index.html')) lines.push('dossier: game/index.html is a directory, not the page');
    else if (!index) lines.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
    else if (index.bytes > INDEX_HTML_MAX_BYTES) lines.push(`dossier cap: game/index.html is ${num(index.bytes)} bytes (max ${num(INDEX_HTML_MAX_BYTES)})`);
  }

  const shotsDir = join(outDir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsDir)) {
    lines.push('dossier: screenshots/ is missing (it holds the game screenshots, the first by name the cover)');
  } else {
    let names: string[] = [];
    try {
      names = readdirSync(shotsDir, { withFileTypes: true })
        .filter((e) => e.isFile() && !e.name.startsWith('.'))
        .map((e) => e.name)
        .sort();
    } catch {
      lines.push('dossier: screenshots/ cannot be read');
    }
    if (names.length === 0) lines.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (names.length > maxShots) lines.push(`dossier cap: screenshots/ has ${num(names.length)} files (max ${num(maxShots)})`);
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of names) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        lines.push(`dossier: screenshots/${name} has a name outside letters, digits and . _ -`);
      }
      const path = join(shotsDir, name);
      if (lstatSync(path).size > maxShotBytes) {
        lines.push(`dossier cap: screenshots/${name} is ${num(lstatSync(path).size)} bytes (max ${num(maxShotBytes)})`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        lines.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  }
  return lines;
}

/** The stderr text main.ts prints when buildDossier refuses the entry. */
function refusalReport(outDir: string, caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try {
    found = findRefusals(outDir, caps);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still name it.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
