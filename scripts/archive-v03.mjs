import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
const target='docs/testing/evidence/0.3.0';
await mkdir(target,{recursive:true});
await copyFile('apps/android/build/app/outputs/flutter-apk/app-debug.apk','releases/ATFUTA-Karaoke-Remote-v0.3.0-development.apk');
for(const [source,name] of [
  ['apps/android/.artifacts/build-apk.json','android-build.json'],
  ['apps/android/.artifacts/apk-inspection.json','android-inspection.json'],
])await copyFile(source,join(target,name));
if(process.argv[2])await copyFile(resolve(process.argv[2],'results.json'),join(target,'windows-search.json'));
if(process.argv[3])await copyFile(resolve(process.argv[3],'results.json'),join(target,'windows-playback.json'));
await copyFile('releases/manifest-v0.3.0.json',join(target,'release-manifest.json'));
const badge=await readFile('apps/android/.artifacts/apk-badging.txt','utf8');
if(!badge.includes("versionCode='3'")||!badge.includes("versionName='0.3.0'"))throw new Error('APK version does not match 0.3.0+3');
await writeFile(join(target,'android-version.txt'),badge.split('\n').filter(line=>/^(package:|sdkVersion:|targetSdkVersion:)/.test(line)).join('\n')+'\n');
console.log(target);
