import { readFile, writeFile } from 'node:fs/promises';
const manifest=JSON.parse(await readFile('package.json','utf8'));
for(const section of ['dependencies','devDependencies'])for(const name of Object.keys(manifest[section])){
  const dependency=JSON.parse(await readFile(`node_modules/${name}/package.json`,'utf8'));
  manifest[section][name]=dependency.version;
}
await writeFile('package.json',`${JSON.stringify(manifest,null,2)}\n`);
