import {readFile,copyFile,mkdir,writeFile,access} from 'node:fs/promises';
import {join} from 'node:path';
const date='2026-11-30';
const source=`artifacts/audit-${date}`,target=`docs/testing/evidence/audit-${date}`;
await mkdir(target,{recursive:true});
for(const name of ['root-tests.json','android-check.json','android-check.log','backend-probes.json','ui-audit.json','npm-audit.json','artifact-check.json','windows-songs-800.png','windows-songs-1480.png','windows-settings-1024.png']){
  if(name.endsWith('.log'))await writeFile(join(target,name),(await readFile(join(source,name),'utf8')).replace(/[ \t]+$/gm,''));
  else await copyFile(join(source,name),join(target,name));
}
for(const name of ['controls-portrait.png','queue-portrait.png','controls-landscape-large-text.png'])await copyFile(`apps/android/.artifacts/${name}`,join(target,`android-${name}`));
try{await access(join(target,'tasks-before-audit.md'));}catch{await copyFile('TASKS.md',join(target,'tasks-before-audit.md'));}
await mkdir('tests/probes',{recursive:true});
await copyFile(join(source,'backend-probe.ts'),'tests/probes/review-2026-11-30.ts');
const root=JSON.parse(await readFile(join(source,'root-tests.json'),'utf8'));
const android=JSON.parse(await readFile(join(source,'android-check.json'),'utf8'));
const npm=JSON.parse(await readFile(join(source,'npm-audit.json'),'utf8'));
const artifacts=JSON.parse(await readFile(join(source,'artifact-check.json'),'utf8'));
const summary={date,baselineCommit:'4fe5c97',hostVersion:'0.3.2',androidVersion:'0.3.1',rootTests:{passed:root.numPassedTests,total:root.numTotalTests,success:root.success},android,dependencyVulnerabilities:npm.metadata.vulnerabilities,dependencyTotal:npm.metadata.dependencies.total,releaseArtifactsMatch:artifacts.reports.every(x=>x.hashMatches&&x.sizeMatches),bundlesMatch:artifacts.bundles.every(x=>x.matches),openFindings:5,scope:'Code, isolated API probes, packaged Windows UI and Flutter widgets. No physical Android/HDMI/LAN acceptance.'};
await writeFile(join(target,'summary.json'),JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify(summary,null,2));
