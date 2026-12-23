#!/usr/bin/env node
// Verify docs/r2-upload-manifest.json against the files under r2-assets/.
//
// Manifest format (version 1):
// {
//   "version": 1,
//   "assets": [
//     {
//       "localPath": "r2-assets/astro-public/learning/example-960.webp",
//       "key": "astro-public/learning/example-960.webp",
//       "sha256": "<64 lowercase hex chars>",
//       "bytes": 12345,
//       "sourceUrl": "https://…",
//       "licence": "CC BY 4.0",
//       "attribution": "Photo by …"
//     }
//   ]
// }
//
// Rules enforced:
// - key must start with "astro-public/", use only [A-Za-z0-9._/-], no "..",
//   no leading/trailing slash, no empty segments, image extension only.
// - localPath must be exactly "r2-assets/" + key (no path traversal possible).
// - sha256 and bytes must match the file on disk.
// - The set of files under r2-assets/ must equal the manifest set exactly:
//   no missing files, no extra (unlisted) files.
// - sourceUrl must be an https URL; licence and attribution non-empty.
// - Duplicate keys are rejected.
//
// Usage:
//   node scripts/verify-r2-manifest.mjs [--manifest docs/r2-upload-manifest.json]
//                                       [--root .] [--print-urls]
// There is no --env: astro-public assets live under a single media/astro-public
// prefix (the staging/prod split was dropped 2026-12-22), so every public URL is
//   https://public-media.essexfr.org/media/<key>
// where key already starts with "astro-public/". Any unknown argument
// (including --env) is rejected with exit code 2.
// Exit code 0 = manifest and files agree. Prints a summary table.
// With --print-urls, prints one public URL per asset after the summary,
// prefixed with "URL " so callers can grep them.

import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PUBLIC_BASE = 'https://public-media.essexfr.org';
export const ASSETS_DIR = 'r2-assets';
const IMAGE_EXT = /\.(webp|jpe?g|png|avif|svg)$/i;
const KEY_RE = /^astro-public\/[A-Za-z0-9._/-]+$/;

export function validateManifestShape(manifest) {
  const errors = [];
  if (!manifest || typeof manifest !== 'object') {
    return ['manifest is not a JSON object'];
  }
  if (manifest.version !== 1) errors.push(`manifest.version must be 1, got ${JSON.stringify(manifest.version)}`);
  if (!Array.isArray(manifest.assets)) {
    errors.push('manifest.assets must be an array');
    return errors;
  }
  const seen = new Set();
  manifest.assets.forEach((a, i) => {
    const at = `assets[${i}]`;
    if (!a || typeof a !== 'object') { errors.push(`${at}: not an object`); return; }
    if (typeof a.key !== 'string' || !KEY_RE.test(a.key)) {
      errors.push(`${at}: key must match astro-public/<path> with safe characters, got ${JSON.stringify(a.key)}`);
    } else {
      if (a.key.includes('..') || a.key.includes('//') || a.key.endsWith('/')) {
        errors.push(`${at}: key contains "..", "//" or trailing slash: ${a.key}`);
      }
      if (!IMAGE_EXT.test(a.key)) errors.push(`${at}: key must end with an image extension: ${a.key}`);
      if (seen.has(a.key)) errors.push(`${at}: duplicate key ${a.key}`);
      seen.add(a.key);
    }
    if (a.localPath !== `${ASSETS_DIR}/${a.key}`) {
      errors.push(`${at}: localPath must be exactly "${ASSETS_DIR}/${a.key}", got ${JSON.stringify(a.localPath)}`);
    }
    if (typeof a.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(a.sha256)) {
      errors.push(`${at}: sha256 must be 64 lowercase hex chars`);
    }
    if (!Number.isInteger(a.bytes) || a.bytes <= 0) {
      errors.push(`${at}: bytes must be a positive integer`);
    }
    if (typeof a.sourceUrl !== 'string' || !/^https:\/\//.test(a.sourceUrl)) {
      errors.push(`${at}: sourceUrl must be an https URL`);
    }
    if (typeof a.licence !== 'string' || a.licence.trim() === '') {
      errors.push(`${at}: licence must be a non-empty string`);
    }
    if (typeof a.attribution !== 'string' || a.attribution.trim() === '') {
      errors.push(`${at}: attribution must be a non-empty string`);
    }
  });
  return errors;
}

function listFilesRecursive(dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFilesRecursive(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

export function verifyManifest(manifest, root = '.') {
  const errors = validateManifestShape(manifest);
  if (errors.length > 0) return { errors, assets: [] };

  const manifestPaths = new Set(manifest.assets.map((a) => a.localPath));
  const diskPaths = listFilesRecursive(join(root, ASSETS_DIR)).map((full) =>
    relative(root, full).split(sep).join('/'),
  );
  for (const p of diskPaths) {
    if (!manifestPaths.has(p)) errors.push(`extra file not in manifest: ${p}`);
  }
  for (const a of manifest.assets) {
    const full = join(root, a.localPath);
    if (!existsSync(full)) { errors.push(`missing file: ${a.localPath}`); continue; }
    const buf = readFileSync(full);
    if (buf.length !== a.bytes) {
      errors.push(`${a.localPath}: bytes mismatch, manifest ${a.bytes}, disk ${buf.length}`);
    }
    const digest = createHash('sha256').update(buf).digest('hex');
    if (digest !== a.sha256) {
      errors.push(`${a.localPath}: sha256 mismatch, manifest ${a.sha256}, disk ${digest}`);
    }
    if (statSync(full).size !== buf.length) errors.push(`${a.localPath}: size changed while reading`);
  }
  return { errors, assets: manifest.assets };
}

export function publicUrl(key) {
  return `${PUBLIC_BASE}/media/${key}`;
}

function main(argv) {
  const args = { manifest: 'docs/r2-upload-manifest.json', root: '.', printUrls: false };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--manifest') args.manifest = argv[++i];
    else if (argv[i] === '--root') args.root = argv[++i];
    else if (argv[i] === '--print-urls') args.printUrls = true;
    else { console.error(`unknown argument: ${argv[i]}`); process.exit(2); }
  }
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(join(args.root, args.manifest), 'utf8'));
  } catch (err) {
    console.error(`cannot read manifest ${args.manifest}: ${err.message}`);
    process.exit(1);
  }
  const { errors, assets } = verifyManifest(manifest, args.root);
  if (errors.length > 0) {
    console.error(`R2 manifest verification FAILED (${errors.length} error(s)):`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  const totalBytes = assets.reduce((sum, a) => sum + a.bytes, 0);
  console.log(`R2 manifest OK: ${assets.length} asset(s), ${totalBytes} bytes total`);
  for (const a of assets) {
    console.log(`  ${a.key}  ${a.bytes} bytes  sha256:${a.sha256.slice(0, 12)}…  ${a.licence}`);
    if (args.printUrls) console.log(`URL ${publicUrl(a.key)}`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main(process.argv.slice(2));
}
