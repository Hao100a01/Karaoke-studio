import {_electron as electron} from 'playwright';
import {mkdir,mkdtemp,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
await mkdir('artifacts',{recursive:true});const dir=await mkdtemp(resolve('artifacts/v03-'));
const executable=process.env.ATFUTA_TEST_EXECUTABLE;
const app=await electron.launch({...(executable?{executablePath:resolve(executable)}:{}),args:executable?[]:['.'],env:{...process.env,ATFUTA_PORT:'0',ATFUTA_DATA_DIR:dir,YOUTUBE_API_KEY:''},timeout:30000});
const report={at:new Date().toISOString(),checks:[],errors:[]};
try{
  const control=await app.firstWindow();control.on('pageerror',error=>report.errors.push(error.message));
  await control.getByRole('heading',{name:'Sân khấu của bạn'}).waitFor();
  await control.getByLabel('Tên bài hát hoặc ca sĩ',{exact:true}).fill('sóng gió karaoke');
  const opened=app.waitForEvent('window');
  await control.getByRole('button',{name:'Tìm trên YouTube',exact:true}).click();
  const browser=await opened;
  await browser.getByLabel('Tên bài hát hoặc ca sĩ',{exact:true}).waitFor();
  assert.equal(await browser.getByRole('button',{name:'Thêm bài đang chọn',exact:true}).count(),0);
  await app.evaluate(async({webContents,BrowserWindow})=>{
    const windowIds=new Set(BrowserWindow.getAllWindows().map(window=>window.webContents.id));
    const view=webContents.getAllWebContents().find(item=>!windowIds.has(item.id)&&item.getType()==='window');
    if(!view)throw new Error('Missing isolated YouTube view');
    if(!view.isLoading()&&view.getURL())return;
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('YouTube load timed out')),30000);
      view.once('did-finish-load',()=>{clearTimeout(timer);resolve(true);});
      view.on('did-fail-load',(_event,code,description,_url,isMain)=>{if(isMain&&code!==-3){clearTimeout(timer);reject(new Error(description));}});
    });
  });
  report.browserState=await browser.evaluate(()=>window.atfuta.youtubeSelection());
  report.controlledPages=app.context().pages().map(page=>page.url());
  const youtubePage=app.context().pages().find(page=>page.url().startsWith('https://www.youtube.com/results'));
  if(!youtubePage)throw new Error('YouTube view is not available for visual result validation');
  await youtubePage.locator('a[href*="/watch?v="]:visible').first().waitFor({state:'visible',timeout:30000});
  const isolated=await app.evaluate(({webContents,BrowserWindow})=>{
    const windowIds=new Set(BrowserWindow.getAllWindows().map(window=>window.webContents.id));
    const view=webContents.getAllWebContents().find(item=>!windowIds.has(item.id)&&item.getType()==='window');
    if(!view)return null;const preferences=view.getLastWebPreferences();
    return {url:view.getURL(),muted:view.isAudioMuted(),sandbox:preferences.sandbox,node:preferences.nodeIntegration,preload:preferences.preload??''};
  });
  report.pages=await app.evaluate(({webContents})=>webContents.getAllWebContents().map(item=>({id:item.id,type:item.getType(),url:item.getURL()})));
  report.isolation=isolated;
  assert.ok(isolated?.muted&&isolated.sandbox&&!isolated.node&&!isolated.preload);
  report.checks.push('Official YouTube results load inside isolated muted app view, with no host preload/Node access');
  await browser.screenshot({path:join(dir,'search-toolbar.png'),fullPage:true});
  const remotePng=await app.evaluate(async({webContents,BrowserWindow})=>{
    const windowIds=new Set(BrowserWindow.getAllWindows().map(window=>window.webContents.id));
    const view=webContents.getAllWebContents().find(item=>!windowIds.has(item.id)&&item.getType()==='window');
    return (await view.capturePage()).toPNG().toString('base64');
  });
  await writeFile(join(dir,'youtube-results.png'),Buffer.from(remotePng,'base64'));
  // Real user click in actual official results, not programmatic loadURL.
  const resultLink=youtubePage.locator('a[href*="/watch?v="]:visible').first();
  const href=await resultLink.getAttribute('href');
  const selectedId=new URL(href,'https://www.youtube.com').searchParams.get('v');
  assert.ok(selectedId);
  const watchDocuments=[];
  youtubePage.on('request',request=>{if(request.isNavigationRequest()&&request.frame()===youtubePage.mainFrame()&&new URL(request.url()).pathname==='/watch')watchDocuments.push(request.url());});
  const closed=browser.waitForEvent('close');
  await resultLink.click({noWaitAfter:true});
  await closed;
  await control.locator('.queue li').first().waitFor();
  const state=await control.evaluate(async()=>{const c=await window.atfuta.bootstrap();return (await fetch(c.baseUrl+'/api/v1/state',{headers:{Authorization:'Bearer '+c.token}})).json();});
  assert.equal(state.queue.length,1);
  assert.equal(state.queue[0].videoId,selectedId);
  assert.ok(state.queue[0].title&&state.queue[0].title!==selectedId);
  assert.equal(state.player.current,null);
  assert.deepEqual(watchDocuments,[]);
  report.watchDocumentRequests=watchDocuments;
  report.selectedTitle=state.queue[0].title;
  report.checks.push('One real result click automatically enqueues exactly once with title, closes picker and leaves karaoke playback unchanged');
  await control.getByRole('button',{name:'Kết nối & cài đặt'}).click();
  assert.equal(await control.getByRole('heading',{name:'YouTube API',exact:true}).count(),0);
  await control.getByRole('button',{name:'Tạo mã tham gia mới',exact:true}).click();
  await control.waitForFunction(()=>/^\d{6}$/.test(document.getElementById('pair-code')?.value??''));
  const code=await control.getByLabel('Mã phòng nhập tay').inputValue();assert.match(code,/^\d{6}$/);
  const pairingAccess=await control.evaluate(async(joinCode)=>{
    const config=await window.atfuta.bootstrap();
    const res=await fetch(`${config.baseUrl}/api/v1/auth/pair`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pairingToken:joinCode,name:'Mã phòng thử',deviceName:'HTTP test'})});
    if(!res.ok)return {pairedStatus:res.status};
    const paired=await res.json();const headers={Authorization:`Bearer ${paired.token}`,'Content-Type':'application/json'};
    const state=await(await fetch(`${config.baseUrl}/api/v1/state`,{headers})).json();
    const priority=await fetch(`${config.baseUrl}/api/v1/queue/${state.queue[0].id}/priority`,{method:'POST',headers,body:JSON.stringify({revision:state.revision,idempotencyKey:crypto.randomUUID()})});
    const control=await fetch(`${config.baseUrl}/api/v1/player/volume`,{method:'POST',headers,body:JSON.stringify({volume:60})});
    return {pairedStatus:res.status,role:paired.device.role,priorityStatus:priority.status,controlStatus:control.status};
  },code);
  assert.deepEqual(pairingAccess,{pairedStatus:200,role:'admin',priorityStatus:200,controlStatus:200});
  report.pairingAccess=pairingAccess;
  report.checks.push('Six-digit room code immediately authorizes queue insertion and playback controls without any host role grant');
  const network=await control.getByLabel('Card mạng và địa chỉ máy tính').inputValue();report.preferredNetwork=network;
  await control.screenshot({path:join(dir,'connection.png'),fullPage:true});
}catch(error){report.failure=error.stack;process.exitCode=1;}
finally{await app.close();await writeFile(join(dir,'results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({artifactDir:dir,...report},null,2));}
