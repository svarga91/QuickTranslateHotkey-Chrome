// Builds quick-translate-hotkey-<version>.zip for the Chrome Web Store. Only the files the extension
// needs go in (an allow-list), so notes, tests and scripts stay out.
import { readFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const FILES = ['manifest.json', 'src', 'images/icon-16.png', 'images/icon-32.png', 'images/icon-48.png', 'images/icon-128.png', 'LICENSE'];

const manifest = JSON.parse(readFileSync('manifest.json', 'utf8'));
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
if (manifest.version !== pkg.version) {
  console.error(`Version mismatch: manifest.json ${manifest.version}, package.json ${pkg.version}.`);
  process.exit(1);
}
// On Windows, use the built-in bsdtar: Git Bash puts GNU tar (no zip support) first in PATH.
const TAR = process.platform === 'win32' ? `${process.env.SystemRoot || 'C:\\Windows'}\\System32\\tar.exe` : 'tar';
const out = `quick-translate-hotkey-${manifest.version}.zip`;
rmSync(out, { force: true });
// bsdtar (Windows 10+, macOS) writes zip files with -a; on Linux use: zip -r <out> <files>
execFileSync(TAR, ['-a', '-cf', out, ...FILES], { stdio: 'inherit' });
console.log(execFileSync(TAR, ['-tf', out], { encoding: 'utf8' }));
console.log(`Created ${out}`);
