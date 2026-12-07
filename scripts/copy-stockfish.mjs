import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const srcDir = path.join(root, 'node_modules', 'stockfish', 'src');
const destDir = path.join(root, 'public', 'engine');

if (!fs.existsSync(srcDir)) {
  console.log('[copy-stockfish] stockfish package not installed yet, skipping.');
  process.exit(0);
}

fs.mkdirSync(destDir, { recursive: true });
const files = fs.readdirSync(srcDir);

// Prefer single-threaded lite build (no SharedArrayBuffer / COOP-COEP needed, low RAM)
const liteSingleJs =
  files.find((f) => /lite-single.*\.js$/i.test(f) && !f.endsWith('.map')) ||
  files.find((f) => /single.*\.js$/i.test(f) && !f.endsWith('.map'));

if (!liteSingleJs) {
  console.log('[copy-stockfish] No single-threaded stockfish js found in', srcDir);
  process.exit(0);
}

const baseName = liteSingleJs.replace(/\.js$/i, '');
const matchingAssets = files.filter(
  (f) => f === liteSingleJs || (f.startsWith(baseName) && f.endsWith('.wasm')),
);

for (const file of matchingAssets) {
  const from = path.join(srcDir, file);
  const to = path.join(destDir, file);
  fs.copyFileSync(from, to);
}

// Write manifest json so client engine controller knows exact worker filename
fs.writeFileSync(
  path.join(destDir, 'manifest.json'),
  JSON.stringify({ workerFile: `/engine/${liteSingleJs}` }, null, 2),
);
console.log(`[copy-stockfish] Copied ${matchingAssets.join(', ')} -> public/engine/`);
