import {_electron as electron} from 'playwright';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
const baseline=process.argv.includes('--baseline');
const dir=await mkdtemp(join(tmpdir(),'atfuta-tv-player-'));
const reports=[];
let current=null;
const state=()=>({revision:0,queue:[],devices:[],player:{current,state:current?'LOADING':'IDLE',desiredState:current?'PLAYING':'IDLE',commandAction:current?'LOAD':'NONE',requestedPositionSeconds:0,positionSeconds:0,durationSeconds:0,volume:30,muted:false,commandId:current?'load-1':'idle'}});
const assets=new Map(await Promise.all([['/player','host-player.html'],['/player.js','host-player.js'],['/player.css','host-player.css']].map(async([url,name])=>[url,await readFile('apps/android/assets/'+name)])));
const server=createServer(async(req,res)=>{
 res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
 if(assets.has(req.url)){res.setHeader('Content-Type',req.url.endsWith('.js')?'text/javascript':req.url.endsWith('.css')?'text/css':'text/html');return res.end(assets.get(req.url));}
 res.setHeader('Content-Type','application/json');
 if(req.url==='/player/bootstrap')return res.end(JSON.stringify({token:'fixture-only-not-a-real-host-token'}));
 if(req.url==='/api/v1/state')return res.end(JSON.stringify(state()));
 if(req.url==='/api/v1/player/report'){let body='';for await(const chunk of req)body+=chunk;reports.push(JSON.parse(body));return res.end('{}');}
 res.statusCode=404;res.end('{}');
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url=`http://127.0.0.1:${server.address().port}/player`;
await writeFile(join(dir,'main.cjs'),`const {app,BrowserWindow}=require('electron');app.whenReady().then(()=>{const w=new BrowserWindow({show:false,width:1280,height:720,webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true}});w.loadURL(${JSON.stringify(url)});});app.on('window-all-closed',()=>app.quit());`);
let app;
try{
 app=await electron.launch({args:[join(dir,'main.cjs')],timeout:30000});const page=await app.firstWindow();
 await page.waitForTimeout(12000);
 const idle={status:await page.locator('#status').innerText(),iframes:await page.locator('iframe').count(),reports:[...reports]};
 await mkdir('artifacts',{recursive:true});
 await page.screenshot({path:`artifacts/tv-player-${baseline?'baseline':'fixed'}-idle.png`});
 if(!baseline){
  assert.equal(idle.iframes,0,'No YouTube player may initialize without a current song');
  assert.equal(reports.length,0,'No empty-player error may be reported');
  assert.match(idle.status,/chưa có bài|chọn bài/i);
  assert.equal(await page.locator('#play').isDisabled(),true);
  current={id:'bad-item',videoId:'invalid-id',title:'Invalid fixture'};
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Video ID không hợp lệ'),{timeout:5000});
  assert.equal(await page.locator('iframe').count(),0,'Malformed data must not initialize YouTube');
  current={id:'00000000-0000-4000-8000-000000000001',videoId:'M7lc1UVf-VE',title:'Official YouTube demo',channel:'YouTube',thumbnail:'',durationSeconds:0,requestedBy:'Fixture',deviceId:'fixture',addedAt:new Date().toISOString()};
  await page.waitForFunction(()=>Boolean(document.querySelector('iframe[src*="M7lc1UVf-VE"]')),{timeout:30000});
  await page.waitForTimeout(12000);
  const errors=reports.filter(x=>x.state==='ERROR');assert.equal(errors.length,0,JSON.stringify(errors));
  assert(reports.some(x=>x.state==='PLAYING'&&x.positionSeconds>2),'Real YouTube video must progress beyond two seconds');
  await page.screenshot({path:'artifacts/tv-player-fixed-playing.png'});
 }
 const result={baseline,idle,selectedStatus:await page.locator('#status').innerText(),reports,physicalAndroid:'NOT_VERIFIED'};
 await writeFile(`artifacts/tv-player-${baseline?'baseline':'fixed'}.json`,JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}finally{await app?.close();await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true});}
