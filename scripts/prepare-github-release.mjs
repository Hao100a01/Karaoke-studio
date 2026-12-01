import {spawnSync} from 'node:child_process';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
function git(args,input){const r=spawnSync('git',args,{input,encoding:'utf8',maxBuffer:64*1024*1024,windowsHide:true});if(r.status!==0)throw new Error(r.stderr);return r.stdout;}
const {version}=JSON.parse(await readFile('package.json','utf8'));
await mkdir('artifacts',{recursive:true});
const objects=git(['rev-list','--objects','--all']).trim().split('\n').map(line=>{const index=line.indexOf(' ');return {sha:index<0?line:line.slice(0,index),path:index<0?'':line.slice(index+1)};});
const metadata=git(['cat-file','--batch-check=%(objectname) %(objecttype) %(objectsize)'],objects.map(x=>x.sha).join('\n')+'\n').trim().split('\n');
const issues=[];let blobs=0,totalBytes=0;
const signatures=[['private-key',/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],['github-token',/\bgh[pousr]_[A-Za-z0-9]{30,}\b/],['github-fine-token',/github_pat_[A-Za-z0-9_]{50,}/],['google-api-key',/AIza[0-9A-Za-z_-]{35}/]];
for(let i=0;i<objects.length;i++){
 const [,type,rawSize]=metadata[i].split(' ');if(type!=='blob')continue;
 const object=objects[i],size=Number(rawSize);blobs++;totalBytes+=size;
 if(size>95*1024*1024)issues.push({path:object.path,kind:'oversized-git-blob',bytes:size});
 if(/(?:^|\/)\.env$|\.(?:jks|keystore|p12|pfx|sqlite|sqlite-wal|sqlite-shm)$/i.test(object.path))issues.push({path:object.path,kind:'sensitive-file-type'});
 if(size<5*1024*1024&&!/\.(png|ico|jpg|zip)$/i.test(object.path)){
  const content=git(['cat-file','blob',object.sha]);for(const [kind,pattern] of signatures)if(pattern.test(content))issues.push({path:object.path,kind});
 }
}
const manifest=JSON.parse(await readFile(`releases/manifest-v${version}.json`,'utf8'));
const assets=[];
for(const asset of manifest.artifacts){const data=await readFile('releases/'+asset.name);const hash=createHash('sha256').update(data).digest('hex');if(hash!==asset.sha256||data.length!==asset.bytes)throw new Error('Artifact mismatch: '+asset.name);assets.push(asset);}
const head=git(['rev-parse','HEAD']).trim();
const report={version,head,trackedFiles:git(['ls-files','-z']).split('\0').filter(Boolean).length,commits:Number(git(['rev-list','--count','HEAD']).trim()),historyBlobs:blobs,historyBlobBytes:totalBytes,issues,assets};
await writeFile(`artifacts/github-preflight-v${version}.json`,JSON.stringify(report,null,2)+'\n');
if(issues.length){console.log(JSON.stringify({issues}));throw new Error('Publication preflight requires review.');}
if(process.argv.includes('--package')){
 const name=`ATFUTA-Karaoke-Studio-Source-v${version}.zip`;
 git(['archive','--format=zip',`--prefix=ATFUTA-Karaoke-Studio-v${version}/`,'-o',`releases/${name}`,'HEAD']);
 for(const file of [name,`manifest-v${version}.json`]){const data=await readFile('releases/'+file);assets.push({name:file,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')});}
 await writeFile(`releases/SHA256SUMS-v${version}.txt`,assets.map(a=>`${a.sha256}  ${a.name}`).join('\n')+'\n');
}
console.log(JSON.stringify({version,head,trackedFiles:report.trackedFiles,commits:report.commits,historyBlobs:blobs,historyBlobBytes:totalBytes,issues:issues.length,assets:assets.map(x=>({name:x.name,bytes:x.bytes}))},null,2));
