import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { inflateRawSync } from 'node:zlib';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const android = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const expected = {
  registrant: 'Lio/flutter/plugins/GeneratedPluginRegistrant;',
  camera: 'Ldev/steenbakker/mobile_scanner/MobileScannerPlugin;',
  secureStorage: 'Lcom/it_nomads/fluttersecurestorage/FlutterSecureStoragePlugin;',
};
const optionalRead = (file) => readFile(file).catch((error) => {
  if (error.code === 'ENOENT') return null;
  throw error;
});

function dexEntries(zip) {
  let end = -1;
  for (let index = zip.length - 22; index >= Math.max(0, zip.length - 65557); index--) {
    if (zip.readUInt32LE(index) === 0x06054b50) { end = index; break; }
  }
  if (end < 0) throw new Error('APK central directory is missing.');
  const count = zip.readUInt16LE(end + 10);
  let cursor = zip.readUInt32LE(end + 16);
  const dexFiles = [];
  for (let index = 0; index < count; index++) {
    const nameBytes = zip.readUInt16LE(cursor + 28);
    const extraBytes = zip.readUInt16LE(cursor + 30);
    const commentBytes = zip.readUInt16LE(cursor + 32);
    const name = zip.subarray(cursor + 46, cursor + 46 + nameBytes).toString('utf8');
    if (/^classes(?:\d+)?\.dex$/.test(name)) {
      const local = zip.readUInt32LE(cursor + 42);
      const dataStart = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
      const compressed = zip.subarray(dataStart, dataStart + zip.readUInt32LE(cursor + 20));
      const method = zip.readUInt16LE(cursor + 10);
      dexFiles.push(method === 0 ? compressed : method === 8 ? inflateRawSync(compressed) : null);
    }
    cursor += 46 + nameBytes + extraBytes + commentBytes;
  }
  return dexFiles;
}

function declaredClasses(dex, targets) {
  if (!dex || dex.toString('ascii', 0, 4) !== 'dex\n') throw new Error('Unsupported APK DEX format.');
  const stringIds = dex.readUInt32LE(60);
  const typeIds = dex.readUInt32LE(68);
  const count = dex.readUInt32LE(96);
  const classes = dex.readUInt32LE(100);
  const found = new Set();
  for (let index = 0; index < count; index++) {
    const type = dex.readUInt32LE(classes + index * 32);
    const stringId = dex.readUInt32LE(typeIds + type * 4);
    let offset = dex.readUInt32LE(stringIds + stringId * 4);
    while (dex[offset++] & 0x80) { /* Skip UTF-16 length ULEB128. */ }
    const end = dex.indexOf(0, offset);
    const name = dex.toString('utf8', offset, end);
    if (targets.has(name)) found.add(name);
  }
  return found;
}

export async function verifyNativePlugins({ inspectApk = true, strict = false } = {}) {
  const pubspec = await readFile(resolve(android, 'pubspec.yaml'), 'utf8');
  if (/^\s+webview_flutter:/m.test(pubspec)) {
    expected.webView = 'Lio/flutter/plugins/webviewflutter/WebViewFlutterPlugin;';
  }
  if (/^\s+sqflite:/m.test(pubspec)) {
    expected.sqlite = 'Lcom/tekartik/sqflite/SqflitePlugin;';
  }
  const metadata = await optionalRead(resolve(android, '.flutter-plugins-dependencies'));
  const registrant = await optionalRead(resolve(android, 'android/app/src/main/java/io/flutter/plugins/GeneratedPluginRegistrant.java'));
  const result = { checkedAt: new Date().toISOString(),
    metadataPresent: metadata !== null, registrantSourcePresent: registrant !== null,
    sourcePlugins: Object.fromEntries(Object.entries(expected).map(([name, descriptor]) =>
      [name, registrant?.includes(descriptor.slice(1, -1).split('/').at(-1)) ?? false])),
  };
  if (inspectApk) {
    const apk = await readFile(resolve(android, 'build/app/outputs/flutter-apk/app-debug.apk'));
    const apkTargets = { ...expected, mainActivity: 'Lstudio/atfuta/atfuta_remote/MainActivity;' };
    if (expected.webView) apkTargets.nativeMuteBridge = 'Lstudio/atfuta/atfuta_remote/MutedWebViewPlugin;';
    const found = new Set();
    for (const dex of dexEntries(apk)) for (const name of declaredClasses(dex, new Set(Object.values(apkTargets)))) found.add(name);
    result.apkDeclaredClasses = Object.fromEntries(Object.entries(apkTargets).map(([name, descriptor]) => [name, found.has(descriptor)]));
  }
  await mkdir(resolve(android, '.artifacts'), { recursive: true });
  await writeFile(resolve(android, '.artifacts/native-plugins.json'), JSON.stringify(result, null, 2));
  if (strict && (!result.metadataPresent || !result.registrantSourcePresent ||
      Object.values(result.sourcePlugins).some((value) => !value) ||
      (result.apkDeclaredClasses && Object.values(result.apkDeclaredClasses).some((value) => !value)))) {
    throw new Error(`Native plugin registration is incomplete: ${JSON.stringify(result)}`);
  }
  return result;
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(await verifyNativePlugins({ inspectApk: !process.argv.includes('--preflight'), strict: process.argv.includes('--strict') }), null, 2));
}
