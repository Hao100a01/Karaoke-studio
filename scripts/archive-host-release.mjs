import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
const {version}=JSON.parse(await readFile('package.json','utf8'));
const [rootReport,playbackDir,searchDir]=process.argv.slice(2);
if(!rootReport||!playbackDir||!searchDir)throw new Error('Provide Vitest JSON report, packaged playback directory and packaged search directory.');
const tests=JSON.parse(await readFile(rootReport,'utf8'));
if(!tests.success||tests.numPassedTests!==tests.numTotalTests)throw new Error('Root tests did not all pass.');
const target=`docs/testing/evidence/${version}`;
await mkdir(target,{recursive:true});
await copyFile(rootReport,join(target,'root-tests.json'));
for(const [dir,file] of [[playbackDir,'windows-playback.json'],[searchDir,'windows-search.json']]){
  const report=JSON.parse(await readFile(resolve(dir,'results.json'),'utf8'));
  if(report.failure||report.errors.length)throw new Error(`Failed packaged report: ${dir}`);
  await copyFile(resolve(dir,'results.json'),join(target,file));
}
await copyFile(`releases/manifest-v${version}.json`,join(target,'release-manifest.json'));
const androidVersion=/^version: (\S+)$/m.exec(await readFile('apps/android/pubspec.yaml','utf8'))?.[1];
await writeFile(join(target,'summary.json'),JSON.stringify({version,rootTests:tests.numPassedTests,androidApk:androidVersion,physicalAndroid:'NOT_VERIFIED'},null,2)+'\n');
console.log(target);
