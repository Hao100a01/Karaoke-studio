import { spawn } from 'node:child_process';
import { mkdir, writeFile, readFile, stat } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyNativePlugins } from './verify-native-plugins.mjs';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const androidRoot = resolve(projectRoot, 'apps/android');
const flutterRoot = resolve(projectRoot, '.local-tools/flutter');
const javaHome = resolve(projectRoot, '.local-tools/jdk/jdk-17.0.21.1+2');
const sdkRoot = 'D:/atfuta-karaoke-sdk';
const artifactRoot = resolve(androidRoot, '.artifacts');
await mkdir(artifactRoot, { recursive: true });

// Same Dart/snapshot entry used by the official flutter.bat after bootstrap.
// All configuration applies only to this child process; no global environment edits.
const dart = resolve(flutterRoot, 'bin/cache/dart-sdk/bin/dart.exe');
const snapshot = resolve(flutterRoot, 'bin/cache/flutter_tools.snapshot');
const packageConfig = resolve(flutterRoot, 'packages/flutter_tools/.dart_tool/package_config.json');
await Promise.all([stat(dart), stat(snapshot), stat(packageConfig)]);

const startedAt = new Date().toISOString();
const output = [];
const env = {
    ...process.env,
    JAVA_HOME: javaHome,
    FLUTTER_ROOT: flutterRoot,
    ANDROID_HOME: sdkRoot,
    ANDROID_SDK_ROOT: sdkRoot,
    ANDROID_USER_HOME: resolve(androidRoot, '.android-cache'),
    PUB_CACHE: resolve(androidRoot, '.pub-cache'),
    GRADLE_USER_HOME: resolve(androidRoot, '.gradle-cache'),
    FLUTTER_SUPPRESS_ANALYTICS: 'true', DART_SUPPRESS_ANALYTICS: 'true', CI: 'true',
};
async function flutter(args) {
  const child = spawn(dart, [`--packages=${packageConfig}`, snapshot, ...args], {
    cwd: androidRoot, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], env,
  });
  for (const stream of [child.stdout, child.stderr]) {
    stream.on('data', (data) => { process.stdout.write(data); output.push(data.toString()); });
  }
  return new Promise((done, reject) => { child.once('error', reject); child.once('close', done); });
}
let exitCode = 1;
let phase = 'pub-get';
let failure = null;
let nativePlugins = null;
await writeFile(resolve(artifactRoot, 'build-apk.json'), JSON.stringify({ startedAt, phase, exitCode: null }));
try {
  if (await flutter(['pub', 'get']) !== 0) throw new Error('Flutter pub get failed.');
  phase = 'analyze';
  if (await flutter(['analyze', '--no-pub']) !== 0) throw new Error('Flutter analysis failed.');
  phase = 'test';
  if (await flutter(['test', '--no-pub', '--concurrency', '2', '--timeout', '60s']) !== 0) throw new Error('Flutter tests failed.');
  phase = 'native-plugin-preflight';
  await verifyNativePlugins({ inspectApk: false, strict: true });
  phase = 'assembleDebug';
  if (await flutter(['build', 'apk', '--debug', '--no-pub']) !== 0) throw new Error('Flutter APK build failed.');
  phase = 'native-plugin-dex-verification';
  nativePlugins = await verifyNativePlugins({ strict: true });
  phase = 'complete';
  exitCode = 0;
} catch (error) {
  failure = error.message;
  process.stderr.write(`${failure}\n`);
}
await writeFile(resolve(artifactRoot, 'build-apk.log'), output.join(''), 'utf8');
const apk = resolve(androidRoot, 'build/app/outputs/flutter-apk/app-debug.apk');
let apkBytes = null;
if (exitCode === 0) apkBytes = (await stat(apk)).size;
const lock = await readFile(resolve(androidRoot, 'pubspec.lock'), 'utf8');
await writeFile(resolve(artifactRoot, 'build-apk.json'), JSON.stringify({
  startedAt, completedAt: new Date().toISOString(), exitCode,
  mode: 'debug', sdkRoot, javaHome, flutterRoot, apk: exitCode === 0 ? apk : null,
  apkBytes, lockfilePresent: lock.length > 0, phase, failure, nativePlugins,
}, null, 2));
if (exitCode !== 0) process.exitCode = 1;
