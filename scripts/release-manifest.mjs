import {readFile,writeFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {extractFile} from '@electron/asar';
import {normalize} from 'node:path';
const {version}=JSON.parse(await readFile('package.json','utf8'));
const files=(await readdir('releases')).filter(name=>name.includes(`-v${version}-`)&&(name.endsWith('.exe')||name.endsWith('.apk')));
const artifacts=[];
for(const name of files){const contents=await readFile(`releases/${name}`);artifacts.push({name,bytes:contents.length,sha256:createHash('sha256').update(contents).digest('hex')});}
const main=await readFile('dist/main.cjs');
const packagedMain=extractFile('releases/win-unpacked/resources/app.asar',normalize('dist/main.cjs'));
const mainBundleSha256=createHash('sha256').update(main).digest('hex');
if(createHash('sha256').update(packagedMain).digest('hex')!==mainBundleSha256)throw new Error('Packaged executable contains a stale main bundle. Rebuild before releasing.');
const rendererFiles=['dist/renderer/index.html',...(await readdir('dist/renderer/assets')).map(name=>`dist/renderer/assets/${name}`)];
for(const path of rendererFiles){
  const built=await readFile(path);const packaged=extractFile('releases/win-unpacked/resources/app.asar',normalize(path));
  if(!built.equals(packaged))throw new Error(`Packaged renderer differs from the build: ${path}`);
}
const manifest={version,createdAt:new Date().toISOString(),channel:'development',productionReady:false,mainBundleSha256,packagedMainMatchesBuild:true,packagedRendererMatchesBuild:true,artifacts};
await writeFile(`releases/manifest-v${version}.json`,JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify(manifest,null,2));
