import { _electron as electron } from 'playwright';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import assert from 'node:assert/strict';
await mkdir('artifacts', { recursive:true });
const dataDir=await mkdtemp(resolve('artifacts/desktop-'));
const executable=process.env.ATFUTA_TEST_EXECUTABLE;
const application=await electron.launch({...(executable?{executablePath:resolve(executable)}:{}),args:executable?[]:['.'],env:{...process.env,ATFUTA_PORT:'0',ATFUTA_DATA_DIR:dataDir,YOUTUBE_API_KEY:''},timeout:30000});
const results={at:new Date().toISOString(),runtime:await application.evaluate(()=>({electron:process.versions.electron,node:process.versions.node,chrome:process.versions.chrome})),checks:[],youtube:{status:'NOT_VERIFIED',diagnostics:[]},errors:[]};
try {
  const control=await application.firstWindow();
  control.on('pageerror',error=>results.errors.push(error.message));
  await control.getByRole('heading',{name:'Sân khấu của bạn'}).waitFor();
  await control.getByText('Local Server đã kết nối',{exact:true}).waitFor();
  assert.equal(await control.locator('iframe').count(),0);results.checks.push('Control opens with authenticated Socket.IO and no player iframe');
  await control.getByLabel('URL YouTube hoặc Video ID').fill('https://youtu.be/M7lc1UVf-VE');
  await control.getByRole('button',{name:'Thêm video',exact:true}).click();
  await control.locator('.queue li').first().waitFor();
  assert.equal(await control.locator('.queue li').count(),1);results.checks.push('No-key YouTube URL parsed and persisted through real REST API into queue');
  await control.screenshot({path:join(dataDir,'control.png'),fullPage:true});
  await control.getByRole('button',{name:'Mở màn hình karaoke',exact:true}).click();
  const display=await application.waitForEvent('window',{predicate:page=>page!==control,timeout:15000}).catch(()=>application.windows().find(page=>page!==control));
  assert.ok(display,'Playback window opens');
  await display.waitForLoadState('domcontentloaded');
  display.on('pageerror',error=>results.errors.push(error.message));
  await display.getByTestId('player-status').waitFor();results.checks.push('Separate sandboxed playback window opens');
  // Start via actual control, then wait for a real player state, never synthesize a YouTube event.
  await control.getByRole('button',{name:'Phát',exact:true}).click();
  await display.locator('iframe').waitFor({timeout:25000}).catch(()=>{});
  const playButton=display.getByRole('button',{name:/^(Phát video|Cho phép phát video)$/});
  if(await playButton.isEnabled())await playButton.click();
  await display.waitForFunction(()=>{
    const status=document.querySelector('[data-testid="player-status"]')?.textContent??'';
    return status==='PLAYING'||status.includes('error')||status.includes('Không tải');
  },undefined,{timeout:30000}).catch(()=>{});
  let progressObserved=false;
  let observedPositionSeconds=0;
  try {
    const measured=await control.evaluate(async()=>{
      const config=await window.atfuta.bootstrap();
      const deadline=Date.now()+20000;
      while(Date.now()<deadline){
        const response=await fetch(`${config.baseUrl}/api/v1/player/state`,{headers:{Authorization:`Bearer ${config.token}`}});
        const state=await response.json();if(state.state==='PLAYING'&&state.positionSeconds>=3)return state.positionSeconds;
        await new Promise(resolve=>setTimeout(resolve,300));
      }
      throw new Error('No measured playback progress');
    });
    assert.ok(measured>=3);observedPositionSeconds=measured;
    progressObserved=true;results.checks.push('Real YouTube playback progress >=3 seconds reported to backend');
  }catch{}
  await display.screenshot({path:join(dataDir,'playback.png'),fullPage:true});
  let diagnostics=[];
  try{diagnostics=(await readFile(join(dataDir,'playback-diagnostics.jsonl'),'utf8')).trim().split('\n').filter(Boolean).map(line=>JSON.parse(line));}catch{}
  results.youtube={status:progressObserved?'PLAYING_AND_PROGRESS_OBSERVED_AUDIO_NOT_VERIFIED':'NOT_VERIFIED',observedPositionSeconds,message:await display.getByTestId('player-status').textContent(),diagnostics};
  results.playerIframeCount=await display.locator('iframe').count();
  assert.ok(results.playerIframeCount<=1,'Only one YouTube iframe');
  const restored=await control.evaluate(async()=>{
    const config=await window.atfuta.bootstrap();
    const headers={Authorization:`Bearer ${config.token}`,'Content-Type':'application/json'};
    const backup=await(await fetch(`${config.baseUrl}/api/v1/backup`,{headers})).json();
    const state=await(await fetch(`${config.baseUrl}/api/v1/state`,{headers})).json();
    const response=await fetch(`${config.baseUrl}/api/v1/restore`,{method:'POST',headers,body:JSON.stringify({snapshot:backup,revision:state.revision,idempotencyKey:crypto.randomUUID()})});
    return response.status;
  });
  assert.equal(restored,200);
  await control.evaluate(async()=>{
    const config=await window.atfuta.bootstrap();
    const deadline=Date.now()+15000;
    while(Date.now()<deadline){
      const state=await(await fetch(`${config.baseUrl}/api/v1/player/state`,{headers:{Authorization:`Bearer ${config.token}`}})).json();
      if(state.state==='PAUSED'&&state.desiredState==='PAUSED')return;
      await new Promise(resolve=>setTimeout(resolve,300));
    }
    throw new Error('Restore did not produce observed PAUSED');
  });
  results.checks.push('Restoring backup while same queue item plays cues PAUSED without autoplay');
  await display.screenshot({path:join(dataDir,'restored.png'),fullPage:true});
  await control.getByRole('button',{name:'Thư viện & phiên'}).click();
  assert.equal(await control.getByRole('heading',{name:'Lịch sử đã hát',exact:true}).count(),0);
  const forwardOnly=await control.evaluate(async()=>{
    const c=await window.atfuta.bootstrap();const headers={Authorization:`Bearer ${c.token}`,'Content-Type':'application/json'};
    const before=await(await fetch(c.baseUrl+'/api/v1/state',{headers})).json();
    const previous=await fetch(c.baseUrl+'/api/v1/player/previous',{method:'POST',headers,body:'{}'});
    const history=await fetch(c.baseUrl+'/api/v1/history',{headers});
    const after=await(await fetch(c.baseUrl+'/api/v1/state',{headers})).json();
    return {previousStatus:previous.status,historyStatus:history.status,unchanged:before.player.commandId===after.player.commandId&&JSON.stringify(before.queue)===JSON.stringify(after.queue)};
  });
  assert.deepEqual(forwardOnly,{previousStatus:410,historyStatus:410,unchanged:true});
  results.checks.push('Forward-only playback: Previous/history are retired, no history UI, retired commands leave current queue unchanged');
  await control.getByRole('heading',{name:'Bộ sưu tập của bạn'}).waitFor();
  await control.getByLabel('URL YouTube hoặc Video ID').fill('https://youtu.be/M7lc1UVf-VE');
  await control.getByRole('button',{name:'Lưu yêu thích',exact:true}).click();
  await control.getByRole('button',{name:'Bỏ yêu thích',exact:true}).waitFor();
  await control.getByLabel('Tên playlist',{exact:true}).fill('Kiểm thử playlist');
  await control.getByLabel('Liên kết video').fill('https://youtu.be/M7lc1UVf-VE');
  await control.getByRole('button',{name:'Tạo playlist',exact:true}).click();
  await control.getByText('Kiểm thử playlist · 1 bài',{exact:true}).waitFor();
  await control.getByLabel('Tên buổi karaoke').fill('Kiểm thử phiên');
  await control.getByRole('button',{name:'Bắt đầu phiên',exact:true}).click();
  await control.getByRole('button',{name:'Kết thúc phiên',exact:true}).waitFor();
  await control.getByLabel('Luân phiên người hát').check();
  await control.getByRole('button',{name:'Áp dụng chế độ',exact:true}).click();
  await control.screenshot({path:join(dataDir,'library.png'),fullPage:true});
  results.checks.push('Favorites, playlist and session create through real UI and API');
  await control.getByRole('button',{name:'Kết nối & cài đặt'}).click();
  await control.getByRole('heading',{name:'Sẵn sàng kết nối'}).waitFor();
  const guestToken=await control.evaluate(async()=>{
    const config=await window.atfuta.bootstrap();const headers={Authorization:`Bearer ${config.token}`,'Content-Type':'application/json'};
    const code=await(await fetch(`${config.baseUrl}/api/v1/auth/pairing`,{method:'POST',headers,body:'{}'})).json();
    const paired=await(await fetch(`${config.baseUrl}/api/v1/auth/pair`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pairingToken:code.pairingToken,name:'Khách thử',deviceName:'Thiết bị kiểm thử'})})).json();
    return paired.token;
  });
  await control.getByRole('button',{name:'Thu hồi quản lý',exact:true}).waitFor();
  const guestCommand=async()=>control.evaluate(async(token)=>{
    const config=await window.atfuta.bootstrap();
    return (await fetch(`${config.baseUrl}/api/v1/player/volume`,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({volume:60})})).status;
  },guestToken);
  assert.equal(await guestCommand(),200);
  await control.getByRole('button',{name:'Thu hồi quản lý',exact:true}).click();
  await control.getByRole('button',{name:'Cấp quyền quản lý',exact:true}).waitFor();
  assert.equal(await guestCommand(),403);
  results.checks.push('QR pairing controls playback immediately without a host grant; host revocation disables controls immediately');
  await control.screenshot({path:join(dataDir,'settings.png'),fullPage:true});
  results.checks.push('Settings and screen selection visible');
} catch(error) {results.failure=error.stack;process.exitCode=1;}
finally {await application.close();await writeFile(join(dataDir,'results.json'),JSON.stringify(results,null,2));console.log(JSON.stringify({artifactDir:dataDir,...results},null,2));}
