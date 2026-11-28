import {spawn} from 'node:child_process';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
if(!process.argv.includes('--accept-reviewed-license'))throw new Error('Đọc apps/android/ANDROID-SDK-LICENSE.txt và thêm --accept-reviewed-license chỉ khi bạn đồng ý thỏa thuận này.');
const sdk='D:/atfuta-karaoke-sdk';
const java=resolve('.local-tools/jdk/jdk-17.0.21.1+2/bin/java.exe');
const agreement=(await readFile('apps/android/ANDROID-SDK-LICENSE.txt','utf8')).split('--- SOURCE REFERENCE')[0].trim();
const normalize=value=>value.replace(/\s+/g,' ').trim();
const packages=['platform-tools','platforms;android-36','build-tools;36.0.0','ndk;28.2.13676358'];
const child=spawn(java,['-classpath',`${sdk}/cmdline-tools/latest/lib/sdkmanager-classpath.jar`,'com.android.sdklib.tool.sdkmanager.SdkManagerCli',`--sdk_root=${sdk}`,...packages],{
  stdio:['pipe','pipe','pipe'],windowsHide:true,
  env:{...process.env,ANDROID_HOME:sdk,ANDROID_SDK_ROOT:sdk,ANDROID_USER_HOME:resolve('apps/android/.android-cache')},
});
let buffer='',accepted=false,unexpected=false;
function output(data){
  const chunk=data.toString();process.stdout.write(chunk);buffer+=chunk;
  if(!/Accept\?\s*\(y\/N\):\s*$/.test(buffer))return;
  const licenses=[...buffer.matchAll(/License\s+([A-Za-z0-9_-]+):/g)];
  const id=licenses.at(-1)?.[1];
  if(id==='android-sdk-license'&&!accepted&&normalize(buffer).includes(normalize(agreement))){
    // The caller explicitly approved this reviewed agreement. No other licenses accepted.
    child.stdin.write('y\n');accepted=true;buffer='';
  }else{unexpected=true;child.stdin.end('n\n');console.error('Stopped: agreement differs from the one approved by the user.');}
}
child.stdout.on('data',output);child.stderr.on('data',output);
const code=await new Promise((done,reject)=>{child.once('error',reject);child.once('close',done);});
await mkdir('artifacts',{recursive:true});
await writeFile('artifacts/android-sdk-install.json',JSON.stringify({at:new Date().toISOString(),sdk,packages,acceptedLicense:accepted?'android-sdk-license':null,unexpectedLicense:unexpected,exitCode:code},null,2));
if(code!==0||unexpected)process.exitCode=1;
