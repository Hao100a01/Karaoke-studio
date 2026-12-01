import { spawn } from 'node:child_process';
import { resolve,delimiter } from 'node:path';
import {mkdir,writeFile,access} from 'node:fs/promises';
const npmCli=resolve('.local-tools/npm/package/bin/npm-cli.js');
let extraPath='';
try{
  await access(npmCli);
  const shim=resolve('.local-tools/npm-shim');await mkdir(shim,{recursive:true});
  await writeFile(resolve(shim,'npm.cmd'),`@echo off\r\n"${process.execPath}" "${npmCli}" %*\r\n`);
  extraPath=`${shim}${delimiter}`;
}catch{/* A normal Node installation already supplies npm on PATH. */}
const env={...process.env,PATH:`${extraPath}${process.env.PATH??''}`};
const child=spawn(process.execPath,['node_modules/electron-builder/cli.js','--win','nsis','portable','--x64','--publish','never'],{stdio:'inherit',env,windowsHide:true});
child.on('exit',code=>process.exit(code??1));
