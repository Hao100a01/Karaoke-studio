import {spawn} from 'node:child_process';
if(process.platform!=='linux')throw new Error('Build gói Linux trên Linux hoặc CI ubuntu-latest.');
const child=spawn(process.execPath,['node_modules/electron-builder/cli.js','--linux','AppImage','deb','--x64','--publish','never'],{stdio:'inherit'});
child.on('error',error=>{console.error(error.message);process.exitCode=1;});
child.on('exit',code=>{process.exitCode=code??1;});
