import { spawn } from 'node:child_process';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyNativePlugins } from './verify-native-plugins.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const android = resolve(root, 'apps/android');
const apk = resolve(android, 'build/app/outputs/flutter-apk/app-debug.apk');
const artifacts = resolve(android, '.artifacts');
const sdk = 'D:/atfuta-karaoke-sdk';
const data = await readFile(apk);
const nativePlugins = await verifyNativePlugins({ strict: true });
if (data.readUInt32LE(0) !== 0x04034b50) throw new Error('APK is not a ZIP archive.');
let end = -1;
for (let cursor = data.length - 22; cursor >= Math.max(0, data.length - 65557); cursor--) {
  if (data.readUInt32LE(cursor) === 0x06054b50) { end = cursor; break; }
}
if (end < 0) throw new Error('APK ZIP central directory was not found.');
const count = data.readUInt16LE(end + 10);
let cursor = data.readUInt32LE(end + 16);
const entries = [];
for (let index = 0; index < count; index++) {
  if (data.readUInt32LE(cursor) !== 0x02014b50) throw new Error('APK central directory is corrupt.');
  const nameBytes = data.readUInt16LE(cursor + 28);
  const extraBytes = data.readUInt16LE(cursor + 30);
  const commentBytes = data.readUInt16LE(cursor + 32);
  entries.push(data.subarray(cursor + 46, cursor + 46 + nameBytes).toString('utf8'));
  cursor += 46 + nameBytes + extraBytes + commentBytes;
}
for (const required of ['AndroidManifest.xml', 'classes.dex', 'resources.arsc']) {
  if (!entries.includes(required)) throw new Error(`APK misses ${required}.`);
}
const flutterLibraries = entries.filter((name) => /^lib\/[^/]+\/libflutter\.so$/.test(name));
if (!flutterLibraries.length) throw new Error('APK contains no Flutter engine native library.');

async function run(binary, args) {
  const child = spawn(binary, args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '';
  child.stdout.on('data', (chunk) => { output += chunk; });
  child.stderr.on('data', (chunk) => { output += chunk; });
  const exitCode = await new Promise((done, reject) => {
    child.once('error', reject); child.once('close', done);
  });
  if (exitCode !== 0) throw new Error(`APK inspection tool failed (${exitCode}): ${output}`);
  return output;
}

const badging = await run(`${sdk}/build-tools/36.0.0/aapt.exe`, ['dump', 'badging', apk]);
if (!/package: name='studio\.atfuta\.atfuta_remote'/.test(badging)) {
  throw new Error('APK application ID does not match ATFUTA Remote.');
}
const signing = await run(resolve(root, '.local-tools/jdk/jdk-17.0.21.1+2/bin/java.exe'), [
  '-jar', `${sdk}/build-tools/36.0.0/lib/apksigner.jar`, 'verify', '--print-certs', apk,
]);
if (!/Android Debug/.test(signing)) throw new Error('Expected an explicitly debug-signed development APK.');

await mkdir(artifacts, { recursive: true });
await writeFile(resolve(artifacts, 'apk-badging.txt'), badging);
await writeFile(resolve(artifacts, 'apk-signing.txt'), signing);
const result = { checkedAt: new Date().toISOString(), apk, bytes: data.length,
  sha256: createHash('sha256').update(data).digest('hex'), zipEntries: entries.length,
  flutterLibraries, manifestAndDexPresent: true, packageIdVerified: true,
  signingVerified: true, signingMode: 'Android Debug', productionRelease: false,
  deviceExecution: 'NOT_VERIFIED', nativePlugins: nativePlugins.apkDeclaredClasses };
await writeFile(resolve(artifacts, 'apk-inspection.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
