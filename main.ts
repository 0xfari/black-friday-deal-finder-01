// Black Friday deal finder — packaging step.
//
// The finished site lives in app/ next to this file: static pages, styles
// and scripts that open straight from app/index.html, with no build step
// and no network fetch at runtime. This script only assembles the hand-in:
// it mirrors app/ and any screenshots/ beside it into the destination
// folder, then asks the vendored make.fun helper to summarise that folder
// as dossier.json, which is what the judge reads.
//
// The helper in vendor/ is left untouched; the dossier it writes has to
// match the scorer's own copy byte for byte, so the caps below are the
// gate's caps, passed through unchanged.

import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

// Where the packaged entry goes when the caller says nothing.
const FALLBACK_DESTINATION = '/output';

// The scorer's caps, taken from the bounty gate: the text cap is the only
// one that shapes the dossier bytes; the rest make this fail exactly where
// the scorer would refuse the entry (too many / too large screenshots, or
// an app/ tree past its file or byte budget).
const DOSSIER_LIMITS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
} as const;

// Folder holding this file, resolved from its own module URL.
function entryFolder(): string {
  return fileURLToPath(new URL('.', import.meta.url));
}

// Destination folder: the environment's override, or the default above.
function destinationFolder(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? FALLBACK_DESTINATION;
}

// Make a folder, including any missing parents. Never removes anything:
// the destination folder itself is only ever created, never wiped.
function makeFolder(folder: string): void {
  fs.mkdirSync(folder, { recursive: true });
}

// Copy a whole tree, including nested folders.
function mirrorTree(source: string, target: string): void {
  fs.cpSync(source, target, { recursive: true });
}

// Stage the static payload: app/ always, screenshots/ only when present.
// The screenshots folder itself is created either way, so the dossier
// writer always finds the layout it expects.
function stagePayload(sourceRoot: string, targetRoot: string): void {
  mirrorTree(path.join(sourceRoot, 'app'), path.join(targetRoot, 'app'));
  const shotsTarget = path.join(targetRoot, 'screenshots');
  makeFolder(shotsTarget);
  const shotsSource = path.join(sourceRoot, 'screenshots');
  if (fs.existsSync(shotsSource)) {
    mirrorTree(shotsSource, shotsTarget);
  }
}

// Write the dossier for the staged folder.
function writeDossier(targetRoot: string): void {
  const dossier = buildDossier(targetRoot, DOSSIER_LIMITS);
  fs.writeFileSync(path.join(targetRoot, 'dossier.json'), dossier);
}

function run(): void {
  const sourceRoot = entryFolder();
  const targetRoot = destinationFolder();
  makeFolder(targetRoot);
  stagePayload(sourceRoot, targetRoot);
  writeDossier(targetRoot);
}

run();
