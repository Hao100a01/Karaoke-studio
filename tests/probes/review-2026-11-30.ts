import {createServer} from '../../packages/backend/src/index';
import {writeFile} from 'node:fs/promises';
const token='audit-only-host-token-not-a-real-secret';
const header={authorization:`Bearer ${token}`};
const metadata={video:async(videoId:string)=>({videoId,title:`Fixture ${videoId}`,channel:'Audit fixture',thumbnail:'',durationSeconds:100})};
async function main(){
  const report:any={at:new Date().toISOString(),scope:'Isolated in-memory backend API probes with fixture metadata; no real playback or Android device',findings:[]};
  const server=createServer({databasePath:':memory:',hostToken:token,selectedMetadataProvider:metadata});
  async function request(url:string,payload:any={},auth=header){const r=await server.app.inject({method:'POST',url,headers:auth,payload});if(r.statusCode!==200)throw Error(`${url}: ${r.statusCode} ${r.body}`);return r.json();}
  async function add(id:string,auth=header){return (await request('/api/v1/queue',{videoId:id,revision:server.getState().revision,idempotencyKey:crypto.randomUUID()},auth)).item;}
  async function phone(name:string){const code=await request('/api/v1/auth/pairing');const paired=await request('/api/v1/auth/pair',{pairingToken:code.pairingToken,name});return {authorization:`Bearer ${paired.token}`};}
  try{
    const a=await phone('Singer A'),b=await phone('Singer B');
    await request('/api/v1/queue/mode',{mode:'fair',revision:0,idempotencyKey:crypto.randomUUID()});
    await add('M7lc1UVf-VE',a);await request('/api/v1/player/play');
    const bSong=await add('dQw4w9WgXcQ',b);const priority=await add('abcdefghijk',a);
    await request(`/api/v1/queue/${priority.id}/priority`,{revision:server.getState().revision,idempotencyKey:crypto.randomUUID()});
    const before=server.getState().queue.map(x=>({id:x.id,singer:x.requestedBy}));
    await add('ABCDEFGHIJK',a);
    const after=server.getState().queue.map(x=>({id:x.id,singer:x.requestedBy}));
    report.findings.push({id:'AUD-01',scenario:'Fair mode: prioritize A then add another A song',expectedNextId:priority.id,actualNextId:after[0]?.id,priorityLost:after[0]?.id!==priority.id,before,after});
    await request('/api/v1/queue/clear',{revision:server.getState().revision,idempotencyKey:crypto.randomUUID()});
    // Start a clean history so repeated Previous can be measured independently.
    server.store.db.prepare('DELETE FROM playback_history').run();
    await add('M7lc1UVf-VE');await add('dQw4w9WgXcQ');await add('abcdefghijk');
    await request('/api/v1/player/next');
    server.store.db.prepare('DELETE FROM playback_history').run();
    await request('/api/v1/player/next');await request('/api/v1/player/next');
    await request('/api/v1/player/previous');const first=server.getState().player.current?.videoId;
    await request('/api/v1/player/previous');const second=server.getState().player.current?.videoId;
    report.findings.push({id:'AUD-02',scenario:'Play A,B,C then press Previous twice',expected:['dQw4w9WgXcQ','M7lc1UVf-VE'],actual:[first,second],repeatsSameTrack:first===second});
  }finally{await server.close();}
  await writeFile('artifacts/audit-2026-11-30/backend-probes.json',JSON.stringify(report,null,2));
  console.log(JSON.stringify(report,null,2));
}
void main().catch(error=>{console.error(error);process.exitCode=1;});
