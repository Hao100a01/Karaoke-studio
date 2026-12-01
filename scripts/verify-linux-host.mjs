import {_electron as electron} from 'playwright';
import {mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';

if(process.platform!=='linux')throw new Error('Bài kiểm tra này yêu cầu Linux và X server (xvfb-run trên CI).');
const dataDir=await mkdtemp(join(tmpdir(),'atfuta-linux-'));
let app;
const checks=[];
try{
  app=await electron.launch({executablePath:resolve('releases/linux-unpacked/atfuta-karaoke-studio'),args:process.env.CI?['--no-sandbox']:[],env:{...process.env,ATFUTA_PORT:'0',ATFUTA_DATA_DIR:dataDir},timeout:60000});
  const page=await app.firstWindow();
  await page.waitForFunction(()=>Boolean(window.atfuta),{timeout:30000});
  const boot=await page.evaluate(()=>window.atfuta.bootstrap());
  assert.match(boot.baseUrl,/^http:\/\/127\.0\.0\.1:\d+$/);
  const request=async(path,method='GET',body)=>{
    const response=await fetch(`${boot.baseUrl}/api/v1${path}`,{method,headers:{authorization:`Bearer ${boot.token}`,...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
    assert.equal(response.status,200,`${method} ${path}`);return response.json();
  };
  const health=await request('/health');assert.equal(health.service,'atfuta-karaoke-host');checks.push('native Linux Electron/backend/SQLite startup');
  const pairing=await request('/auth/pairing','POST',{});
  const paired=await request('/auth/pair','POST',{pairingToken:pairing.joinCode,name:'Linux smoke',deviceName:'CI fixture'});
  assert.equal(paired.device.role,'admin');checks.push('pairing code grants controls');
  const state=await request('/state');
  await request('/queue','POST',{videoId:'2-k2ziSu9b8',title:'Kiểm thử Linux',revision:state.revision,idempotencyKey:randomUUID()});
  await request('/player/next','POST',{});
  assert.equal((await request('/state')).player.current.videoId,'2-k2ziSu9b8');checks.push('queue mutation and forward playback command');
  await page.evaluate(()=>window.atfuta.openDisplay());
  await page.waitForTimeout(1000);assert.equal(app.windows().length,2);checks.push('separate native playback window created (YouTube playback not asserted)');
  await mkdir('artifacts',{recursive:true});
  await page.screenshot({path:'artifacts/linux-host.png'});
  await writeFile('artifacts/linux-host.json',JSON.stringify({platform:process.platform,checks,physicalPlayback:'NOT_VERIFIED'},null,2));
  console.log(JSON.stringify({checks}));
}finally{
  await app?.close();await rm(dataDir,{recursive:true,force:true});
}
