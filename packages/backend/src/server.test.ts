import { afterEach, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { io as client } from 'socket.io-client';
import { createServer } from './index.js';

const hostToken='test-only-host-token-000000000000';
const authorization={authorization:`Bearer ${hostToken}`};
const servers:ReturnType<typeof createServer>[]=[];
const folders:string[]=[];
function setup(path=':memory:') {
  const server=createServer({databasePath:path,hostToken,selectedMetadataProvider:{video:async()=>{throw new Error('No external metadata requests in integration fixtures.');}}});servers.push(server);return server;
}
async function pair(server:ReturnType<typeof createServer>,name='Guest',role:'guest'|'admin'='guest') {
  const pairing=await server.app.inject({method:'POST',url:'/api/v1/auth/pairing',headers:authorization});
  const token=pairing.json().pairingToken as string;
  const result=await server.app.inject({method:'POST',url:'/api/v1/auth/pair',payload:{pairingToken:token,name}});
  expect(result.statusCode).toBe(200);
  // Guest-restriction fixtures explicitly revoke the default room controls.
  if(role==='guest')expect((await server.app.inject({method:'PATCH',url:`/api/v1/devices/${result.json().device.id}/role`,headers:authorization,payload:{role:'guest'}})).statusCode).toBe(200);
  return {...result.json(),pairingToken:token} as {token:string;device:{id:string};pairingToken:string};
}
async function add(server:ReturnType<typeof createServer>,revision=0,idempotencyKey='test-key-0001',token=hostToken) {
  return server.app.inject({method:'POST',url:'/api/v1/queue',headers:{authorization:`Bearer ${token}`},payload:{videoId:'M7lc1UVf-VE',title:'Test-only metadata',revision,idempotencyKey}});
}
afterEach(async()=>{for(const server of servers.splice(0))await server.close();for(const folder of folders.splice(0))rmSync(folder,{recursive:true,force:true});});
describe('server foundation',()=>{
  it('only moves forward through queued entries and does not record played songs',async()=>{
    const server=setup();const items=[];
    for(let index=0;index<3;index++)items.push((await add(server,index,`forward-track-${index}`)).json().item);
    await server.app.inject({method:'POST',url:'/api/v1/player/play',headers:authorization,payload:{}});
    expect(server.getState().player.current?.id).toBe(items[0].id);
    const current=server.getState();
    expect((await server.app.inject({method:'POST',url:'/api/v1/player/previous',headers:authorization,payload:{}})).statusCode).toBe(410);
    expect(server.getState()).toEqual(current);
    for(const item of items.slice(1)){
      await server.app.inject({method:'POST',url:'/api/v1/player/next',headers:authorization,payload:{}});
      expect(server.getState().player.current?.id).toBe(item.id);
    }
    await server.app.inject({method:'POST',url:'/api/v1/player/next',headers:authorization,payload:{}});
    expect(server.getState().player.current).toBeNull();expect(server.getState().queue).toHaveLength(0);
    expect(server.store.db.prepare('SELECT COUNT(*) AS count FROM playback_history').get()?.count).toBe(0);
    expect((await server.app.inject({url:'/api/v1/history',headers:authorization})).statusCode).toBe(410);
  });
  it('ended and play-now do not create playback history',async()=>{
    const server=setup();const first=(await add(server)).json().item;const second=(await add(server,1,'forward-second')).json().item;
    await server.app.inject({method:'POST',url:'/api/v1/player/play',headers:authorization,payload:{}});
    await server.app.inject({method:'POST',url:'/api/v1/player/report',headers:authorization,payload:{state:'ENDED',queueItemId:first.id,videoId:first.videoId}});
    expect(server.getState().player.current?.id).toBe(second.id);
    const third=(await add(server,server.getState().revision,'forward-third')).json().item;
    expect((await server.app.inject({method:'POST',url:`/api/v1/queue/${third.id}/play`,headers:authorization,payload:{revision:server.getState().revision,idempotencyKey:'forward-play-now'}})).statusCode).toBe(200);
    expect(server.store.db.prepare('SELECT COUNT(*) AS count FROM playback_history').get()?.count).toBe(0);
  });
  it('new backups omit history and older backup history is ignored without deleting legacy rows',async()=>{
    const server=setup();const item=(await add(server)).json().item;
    server.store.db.prepare('INSERT INTO playback_history VALUES(?,?,?)').run(crypto.randomUUID(),JSON.stringify(item),new Date().toISOString());
    const snapshot=(await server.app.inject({url:'/api/v1/backup',headers:authorization})).json();
    expect(snapshot.history).toBeUndefined();
    const legacy={...snapshot,history:[{id:crypto.randomUUID(),item,playedAt:new Date().toISOString()}]};
    expect((await server.app.inject({method:'POST',url:'/api/v1/restore',headers:authorization,payload:{revision:1,idempotencyKey:'legacy-history-restore',snapshot:legacy}})).statusCode).toBe(200);
    expect(server.store.db.prepare('SELECT COUNT(*) AS count FROM playback_history').get()?.count).toBe(1);
    expect((await server.app.inject({url:'/api/v1/backup',headers:authorization})).json().history).toBeUndefined();
  });
  it.each(['QR','code'])('new %s pairing immediately controls playback and inserts next while preserving host-only actions and revocation',async(kind)=>{
    const server=setup();
    const issued=(await server.app.inject({method:'POST',url:'/api/v1/auth/pairing',headers:authorization})).json();
    const paired=await server.app.inject({method:'POST',url:'/api/v1/auth/pair',payload:{pairingToken:kind==='QR'?issued.pairingToken:issued.joinCode,name:'Phone'}});
    expect(paired.statusCode).toBe(200);expect(paired.json().device.role).toBe('admin');
    const {token,device}=paired.json();const headers={authorization:`Bearer ${token}`};
    expect((await server.app.inject({url:'/api/v1/state',headers})).json().devices.find((item:{id:string})=>item.id===device.id).role).toBe('admin');
    const first=(await add(server,0,'auto-admin-first',token)).json().item;
    expect((await server.app.inject({method:'POST',url:'/api/v1/player/play',headers,payload:{}})).statusCode).toBe(200);
    const playing=server.getState().player;
    await add(server,1,'auto-admin-second',token);
    const next=(await add(server,2,'auto-admin-third',token)).json().item;
    const priority={revision:3,idempotencyKey:'auto-admin-priority'};
    expect((await server.app.inject({method:'POST',url:`/api/v1/queue/${next.id}/priority`,headers,payload:priority})).statusCode).toBe(200);
    expect(server.getState().queue[0]?.id).toBe(next.id);
    expect(server.getState().player.current?.id).toBe(first.id);expect(server.getState().player.commandId).toBe(playing.commandId);
    expect((await server.app.inject({method:'POST',url:'/api/v1/player/pause',headers,payload:{}})).statusCode).toBe(200);
    for(const url of ['/api/v1/auth/pairing','/api/v1/backup'])expect((await server.app.inject({method:url.endsWith('pairing')?'POST':'GET',url,headers})).statusCode).toBe(403);
    expect((await server.app.inject({method:'PATCH',url:`/api/v1/devices/${device.id}/role`,headers,payload:{role:'admin'}})).statusCode).toBe(403);
    await server.app.inject({method:'PATCH',url:`/api/v1/devices/${device.id}/role`,headers:authorization,payload:{role:'guest'}});
    expect((await server.app.inject({method:'POST',url:'/api/v1/player/play',headers,payload:{}})).statusCode).toBe(403);
    expect((await server.app.inject({method:'POST',url:`/api/v1/queue/${next.id}/priority`,headers,payload:{revision:4,idempotencyKey:'revoked-priority'}})).statusCode).toBe(403);
  });
  it('requires auth and rejects unapproved browser origins',async()=>{
    const server=setup();
    expect((await server.app.inject('/api/v1/state')).statusCode).toBe(401);
    expect((await server.app.inject({url:'/api/v1/state',headers:{...authorization,origin:'https://evil.example'}})).statusCode).toBe(403);
    expect((await server.app.inject({url:'/api/v1/state',headers:authorization})).statusCode).toBe(200);
  });
  it('pairing is single-use and guest cannot administer the player',async()=>{
    const server=setup();const guest=await pair(server);
    expect((await server.app.inject({method:'POST',url:'/api/v1/auth/pair',payload:{pairingToken:guest.pairingToken,name:'Again'}})).statusCode).toBe(401);
    expect((await server.app.inject({method:'POST',url:'/api/v1/player/next',headers:{authorization:`Bearer ${guest.token}`},payload:{}})).statusCode).toBe(403);
    expect((await server.app.inject({method:'POST',url:`/api/v1/devices/${guest.device.id}/block`,headers:authorization})).statusCode).toBe(200);
    expect((await server.app.inject({url:'/api/v1/state',headers:{authorization:`Bearer ${guest.token}`}})).statusCode).toBe(401);
  });
  it('host grants admin controls and revokes them immediately without replacing the device token',async()=>{
    const server=setup();const guest=await pair(server);const headers={authorization:`Bearer ${guest.token}`};
    const change=(role:'guest'|'admin',authHeaders=authorization)=>server.app.inject({method:'PATCH',url:`/api/v1/devices/${guest.device.id}/role`,headers:authHeaders,payload:{role}});
    expect((await change('admin',headers)).statusCode).toBe(403);
    expect((await change('admin')).statusCode).toBe(200);
    expect(server.getState().devices.find(device=>device.id===guest.device.id)?.role).toBe('admin');
    expect((await server.app.inject({method:'POST',url:'/api/v1/player/volume',headers,payload:{volume:42}})).statusCode).toBe(200);
    const item=(await add(server)).json().item;
    expect((await server.app.inject({method:'DELETE',url:`/api/v1/queue/${item.id}`,headers,payload:{revision:1,idempotencyKey:'admin-remove-0001'}})).statusCode).toBe(200);
    expect((await server.app.inject({method:'POST',url:'/api/v1/player/report',headers,payload:{state:'PLAYING'}})).statusCode).toBe(403);
    expect((await server.app.inject({url:'/api/v1/backup',headers})).statusCode).toBe(403);
    expect((await change('guest',headers)).statusCode).toBe(403);
    expect((await change('guest')).statusCode).toBe(200);
    expect((await server.app.inject({method:'POST',url:'/api/v1/player/volume',headers,payload:{volume:20}})).statusCode).toBe(403);
    expect((await server.app.inject({method:'POST',url:'/api/v1/queue/clear',headers,payload:{revision:2,idempotencyKey:'demoted-clear-0001'}})).statusCode).toBe(403);
    await change('admin');await server.app.inject({method:'POST',url:`/api/v1/devices/${guest.device.id}/block`,headers:authorization});
    expect((await server.app.inject({method:'POST',url:'/api/v1/player/volume',headers,payload:{volume:10}})).statusCode).toBe(401);
  });
  it('persists automatic controls across restarts without regranting revoked permissions',async()=>{
    const folder=mkdtempSync(join(tmpdir(),'atfuta-roles-'));folders.push(folder);const path=join(folder,'studio.db');const first=setup(path);const guest=await pair(first,'Phone','admin');
    await first.close();
    const second=setup(path);expect(second.getState().devices.find(device=>device.id===guest.device.id)?.role).toBe('admin');
    expect((await second.app.inject({method:'POST',url:'/api/v1/player/volume',headers:{authorization:`Bearer ${guest.token}`},payload:{volume:35}})).statusCode).toBe(200);
    await second.app.inject({method:'PATCH',url:`/api/v1/devices/${guest.device.id}/role`,headers:authorization,payload:{role:'guest'}});await second.close();
    const third=setup(path);expect(third.getState().devices.find(device=>device.id===guest.device.id)?.role).toBe('guest');
    expect((await third.app.inject({method:'POST',url:'/api/v1/player/volume',headers:{authorization:`Bearer ${guest.token}`},payload:{volume:35}})).statusCode).toBe(403);
  });
  it('expired pairing tokens cannot join',async()=>{
    const server=createServer({databasePath:':memory:',hostToken,pairingTtlMs:-1});servers.push(server);
    const token=(await server.app.inject({method:'POST',url:'/api/v1/auth/pairing',headers:authorization})).json().pairingToken;
    const result=await server.app.inject({method:'POST',url:'/api/v1/auth/pair',payload:{pairingToken:token,name:'Late'}});expect(result.statusCode).toBe(401);expect(result.json().code).toBe('PAIRING_EXPIRED');
  });
  it('accepts a six-digit join code and consumes its long QR token at the same time',async()=>{
    const server=setup();const health=(await server.app.inject('/api/v1/health')).json();expect(health.service).toBe('atfuta-karaoke-host');expect(health.pairingTokenTtlSeconds).toBe(120);
    const issued=(await server.app.inject({method:'POST',url:'/api/v1/auth/pairing',headers:authorization})).json();expect(issued.joinCode).toMatch(/^\d{6}$/);
    expect((await server.app.inject({method:'POST',url:'/api/v1/auth/pair',payload:{pairingToken:` ${issued.joinCode} `,name:'Manual'}})).statusCode).toBe(200);
    const consumed=await server.app.inject({method:'POST',url:'/api/v1/auth/pair',payload:{pairingToken:issued.pairingToken,name:'Duplicate'}});expect(consumed.statusCode).toBe(401);expect(consumed.json().code).toBe('PAIRING_USED');
    const invalid=await server.app.inject({method:'POST',url:'/api/v1/auth/pair',payload:{pairingToken:'000000',name:'Wrong'}});expect(invalid.statusCode).toBe(401);expect(invalid.json().code).toBe('PAIRING_INVALID');
    const reverse=(await server.app.inject({method:'POST',url:'/api/v1/auth/pairing',headers:authorization})).json();
    await server.app.inject({method:'POST',url:'/api/v1/auth/pair',payload:{pairingToken:reverse.pairingToken,name:'QR'}});
    expect((await server.app.inject({method:'POST',url:'/api/v1/auth/pair',payload:{pairingToken:reverse.joinCode,name:'Duplicate code'}})).json().code).toBe('PAIRING_USED');
  });
  it('uses selected-video metadata without a Data API key and falls back gracefully when metadata fails',async()=>{
    const server=createServer({databasePath:':memory:',hostToken,selectedMetadataProvider:{video:async videoId=>{if(videoId==='dQw4w9WgXcQ')throw new Error('test unavailable');return {videoId,title:'Tên bài đã chọn',channel:'Channel',thumbnail:'',durationSeconds:0};}}});servers.push(server);
    const metadata=await server.app.inject({url:'/api/v1/songs/M7lc1UVf-VE',headers:authorization});expect(metadata.statusCode).toBe(200);expect(metadata.json().title).toBe('Tên bài đã chọn');
    const selected=await add(server);expect(selected.json().item.title).toBe('Tên bài đã chọn');
    const fallback=await server.app.inject({method:'POST',url:'/api/v1/queue',headers:authorization,payload:{videoId:'dQw4w9WgXcQ',title:'Tên do người dùng chọn',revision:1,idempotencyKey:'metadata-fallback-0001'}});expect(fallback.statusCode).toBe(200);expect(fallback.json().item.title).toBe('Tên do người dùng chọn');expect(fallback.json().item.durationSeconds).toBe(0);
    expect((await server.app.inject({url:'/api/v1/songs/search?q=karaoke',headers:authorization})).json().code).toBe('SEARCH_IN_YOUTUBE');
  });
  it('retries do not duplicate items and stale concurrent revisions conflict',async()=>{
    const server=setup();
    const results=await Promise.all([add(server,0,'concurrent-0001'),add(server,0,'concurrent-0002')]);
    expect(results.map(result=>result.statusCode).sort()).toEqual([200,409]);
    const successful=results.find(result=>result.statusCode===200)!;
    const key=results[0]?.statusCode===200?'concurrent-0001':'concurrent-0002';
    const retry=await add(server,0,key);
    expect(retry.json()).toEqual(successful.json());expect(server.getState().queue).toHaveLength(1);
    const second=await add(server,1,'second-queue-0001');
    expect(second.statusCode).toBe(200);expect(second.json().duplicate).toBe(true);
    expect(server.getState().queue[0]?.id).not.toBe(server.getState().queue[1]?.id);
  });
  it('guest can remove own item but not another guest item',async()=>{
    const server=setup();const one=await pair(server,'One');const two=await pair(server,'Two');
    const item=(await add(server,0,'own-track-0001',one.token)).json().item;
    const denied=await server.app.inject({method:'DELETE',url:`/api/v1/queue/${item.id}`,headers:{authorization:`Bearer ${two.token}`},payload:{revision:1,idempotencyKey:'remove-other-0001'}});
    expect(denied.statusCode).toBe(403);expect(server.getState().revision).toBe(1);
    expect((await server.app.inject({method:'DELETE',url:`/api/v1/queue/${item.id}`,headers:{authorization:`Bearer ${one.token}`},payload:{revision:1,idempotencyKey:'remove-own-0001'}})).statusCode).toBe(200);
  });
  it('rejects invalid ordering without changing the queue',async()=>{
    const server=setup();await add(server);
    expect((await server.app.inject({method:'POST',url:'/api/v1/queue/reorder',headers:authorization,payload:{ids:[],revision:1,idempotencyKey:'reorder-invalid-0001'}})).statusCode).toBe(400);
    expect(server.getState().revision).toBe(1);expect(server.getState().queue).toHaveLength(1);
  });
  it('persists queue and resumes paused after restart',async()=>{
    const folder=mkdtempSync(join(tmpdir(),'atfuta-backend-'));folders.push(folder);const path=join(folder,'studio.db');
    const first=setup(path);await add(first,0,'persist-0001');await add(first,1,'persist-0002');
    await first.app.inject({method:'POST',url:'/api/v1/player/play',headers:authorization,payload:{}});
    await first.app.inject({method:'POST',url:'/api/v1/player/report',headers:authorization,payload:{state:'PLAYING',positionSeconds:25,queueItemId:first.getState().player.current!.id}});
    const before=first.getState();expect(before.player.current).not.toBeNull();await first.close();
    const second=setup(path);expect(second.getState().queue).toEqual(before.queue);expect(second.getState().player.current).toEqual(before.player.current);expect(second.getState().player.state).toBe('IDLE');expect(second.getState().player.desiredState).toBe('PAUSED');expect(second.getState().player.requestedPositionSeconds).toBe(25);
  });
  it('auto-next handles duplicate ended reports for a previous video',async()=>{
    const server=setup();await add(server,0,'next-0001');
    await server.app.inject({method:'POST',url:'/api/v1/queue',headers:authorization,payload:{videoId:'dQw4w9WgXcQ',revision:1,idempotencyKey:'next-0002'}});
    await server.app.inject({method:'POST',url:'/api/v1/player/play',headers:authorization,payload:{}});
    const ended={method:'POST' as const,url:'/api/v1/player/report',headers:authorization,payload:{state:'ENDED',videoId:'M7lc1UVf-VE'}};
    expect((await server.app.inject(ended)).statusCode).toBe(200);expect(server.getState().player.current?.videoId).toBe('dQw4w9WgXcQ');
    expect((await server.app.inject(ended)).statusCode).toBe(409);
  });
  it('retires API search in favor of the in-app YouTube picker',async()=>{
    const server=setup();const result=await server.app.inject({url:'/api/v1/songs/search?q=karaoke',headers:authorization});
    expect(result.statusCode).toBe(410);expect(result.json().code).toBe('SEARCH_IN_YOUTUBE');
  });
  it('rejects stale end reports when the next queue entry repeats the same video',async()=>{
    const server=setup();await add(server,0,'repeat-0001');await add(server,1,'repeat-0002');
    await server.app.inject({method:'POST',url:'/api/v1/player/play',headers:authorization,payload:{}});
    const id=server.getState().player.current!.id;
    const ended={method:'POST' as const,url:'/api/v1/player/report',headers:authorization,payload:{state:'ENDED',videoId:'M7lc1UVf-VE',queueItemId:id}};
    expect((await server.app.inject(ended)).statusCode).toBe(200);
    expect((await server.app.inject(ended)).statusCode).toBe(409);
    expect(server.getState().player.current).not.toBeNull();
  });
  it('does not use additional provider quota when retrying an acknowledged addition',async()=>{
    let calls=0;
    const server=createServer({databasePath:':memory:',hostToken,selectedMetadataProvider:{video:async(videoId)=>{calls++;return {videoId,title:'Test provider',channel:'',thumbnail:'',durationSeconds:30};}}});servers.push(server);
    await add(server);await add(server);expect(calls).toBe(1);
  });
  it('keeps observed state separate from unacknowledged playback commands',async()=>{
    const server=setup();await add(server);
    await server.app.inject({method:'POST',url:'/api/v1/player/play',headers:authorization,payload:{}});
    expect(server.getState().player.state).toBe('LOADING');expect(server.getState().player.desiredState).toBe('PLAYING');
    await server.app.inject({method:'POST',url:'/api/v1/player/pause',headers:authorization,payload:{}});
    expect(server.getState().player.state).toBe('LOADING');expect(server.getState().player.commandAction).toBe('PAUSE');
    await server.app.inject({method:'POST',url:'/api/v1/player/report',headers:authorization,payload:{state:'PAUSED',queueItemId:server.getState().player.current!.id}});
    expect(server.getState().player.state).toBe('PAUSED');
    await server.app.inject({method:'POST',url:'/api/v1/player/play',headers:authorization,payload:{}});
    expect(server.getState().player.state).toBe('PAUSED');expect(server.getState().player.desiredState).toBe('PLAYING');
    await server.app.inject({method:'POST',url:'/api/v1/player/seek',headers:authorization,payload:{positionSeconds:42}});
    expect(server.getState().player.positionSeconds).toBe(0);expect(server.getState().player.requestedPositionSeconds).toBe(42);
  });
  it('advances stateVersion for commands and observations that share the same queue revision',async()=>{
    const server=setup();await add(server);
    await server.app.inject({method:'POST',url:'/api/v1/player/play',headers:authorization,payload:{}});
    const before=server.getState();expect(Number.isSafeInteger(before.stateVersion)).toBe(true);
    await server.app.inject({method:'POST',url:'/api/v1/player/pause',headers:authorization,payload:{}});
    const command=server.getState();expect(command.revision).toBe(before.revision);expect(command.stateVersion!).toBeGreaterThan(before.stateVersion!);
    await server.app.inject({method:'POST',url:'/api/v1/player/report',headers:authorization,payload:{state:'PAUSED',queueItemId:command.player.current!.id}});
    const report=server.getState();expect(report.revision).toBe(before.revision);expect(report.stateVersion!).toBeGreaterThan(command.stateVersion!);
    const queried=(await server.app.inject({url:'/api/v1/state',headers:authorization})).json();expect(queried.stateVersion).toBe(report.stateVersion);
  });
  it('round-robins singers in fair queue while preserving their song order',async()=>{
    const server=setup();const one=await pair(server,'One'),two=await pair(server,'Two');
    await add(server,0,'fair-one-0001',one.token);await add(server,1,'fair-one-0002',one.token);await add(server,2,'fair-two-0001',two.token);
    expect((await server.app.inject({method:'POST',url:'/api/v1/queue/mode',headers:authorization,payload:{revision:3,idempotencyKey:'fair-mode-0001',mode:'fair'}})).statusCode).toBe(200);
    expect(server.getState().queue.map(item=>item.requestedBy)).toEqual(['One','Two','One']);
    await server.app.inject({method:'POST',url:'/api/v1/player/next',headers:authorization,payload:{}});
    expect(server.getState().queue.map(item=>item.requestedBy)).toEqual(['Two','One']);
  });
  it('isolates favorites and playlists by owner and persists playlist order',async()=>{
    const server=setup();const one=await pair(server,'One'),two=await pair(server,'Two');
    const firstHeaders={authorization:`Bearer ${one.token}`},secondHeaders={authorization:`Bearer ${two.token}`};
    expect((await server.app.inject({method:'POST',url:'/api/v1/favorites',headers:firstHeaders,payload:{videoId:'M7lc1UVf-VE'}})).statusCode).toBe(200);
    expect((await server.app.inject({url:'/api/v1/favorites',headers:secondHeaders})).json().items).toEqual([]);
    const list=(await server.app.inject({method:'POST',url:'/api/v1/playlists',headers:firstHeaders,payload:{name:'Bài yêu thích'}})).json();
    expect((await server.app.inject({method:'PUT',url:`/api/v1/playlists/${list.id}`,headers:secondHeaders,payload:{name:'Stolen'}})).statusCode).toBe(403);
    const changed=await server.app.inject({method:'PUT',url:`/api/v1/playlists/${list.id}`,headers:firstHeaders,payload:{videoIds:['dQw4w9WgXcQ','M7lc1UVf-VE']}});
    expect(changed.json().items.map((item:{videoId:string})=>item.videoId)).toEqual(['dQw4w9WgXcQ','M7lc1UVf-VE']);
    expect((await server.app.inject({method:'DELETE',url:`/api/v1/playlists/${list.id}`,headers:firstHeaders})).statusCode).toBe(200);
    expect(server.store.db.prepare('SELECT * FROM playlist_items').all()).toHaveLength(0);
  });
  it('starts and ends one host-controlled party session at a time',async()=>{
    const server=setup();const guest=await pair(server);
    expect((await server.app.inject({method:'POST',url:'/api/v1/sessions',headers:{authorization:`Bearer ${guest.token}`},payload:{name:'Party'}})).statusCode).toBe(403);
    expect((await server.app.inject({method:'POST',url:'/api/v1/sessions',headers:authorization,payload:{name:'Party'}})).statusCode).toBe(200);
    expect((await server.app.inject({method:'POST',url:'/api/v1/sessions',headers:authorization,payload:{name:'Another'}})).statusCode).toBe(409);
    expect((await server.app.inject({method:'POST',url:'/api/v1/sessions/end',headers:authorization})).statusCode).toBe(200);
    expect((await server.app.inject({method:'POST',url:'/api/v1/sessions',headers:authorization,payload:{name:'Next'}})).statusCode).toBe(200);
  });
  it('exports no credentials and atomically restores a validated versioned logical snapshot',async()=>{
    const server=setup();const guest=await pair(server);await add(server);
    await server.app.inject({method:'POST',url:'/api/v1/favorites',headers:authorization,payload:{videoId:'M7lc1UVf-VE'}});
    const backup=await server.app.inject({url:'/api/v1/backup',headers:authorization});
    expect(backup.statusCode).toBe(200);expect(backup.body).not.toContain(hostToken);expect(backup.body).not.toContain(guest.token);expect(backup.body).not.toContain('token_hash');
    expect((await server.app.inject({url:'/api/v1/backup',headers:{authorization:`Bearer ${guest.token}`}})).statusCode).toBe(403);
    await server.app.inject({method:'POST',url:'/api/v1/queue/clear',headers:authorization,payload:{revision:1,idempotencyKey:'backup-clear-0001'}});
    expect(server.getState().queue).toHaveLength(0);
    const body={revision:2,idempotencyKey:'backup-restore-0001',snapshot:backup.json()};
    const result=await server.app.inject({method:'POST',url:'/api/v1/restore',headers:authorization,payload:body});
    expect(result.statusCode).toBe(200);expect(server.getState().revision).toBe(3);expect(server.getState().queue).toHaveLength(1);
    const retried=await server.app.inject({method:'POST',url:'/api/v1/restore',headers:authorization,payload:body});
    expect(retried.json()).toEqual(result.json());expect(server.getState().revision).toBe(3);
    expect((await server.app.inject({url:'/api/v1/state',headers:{authorization:`Bearer ${guest.token}`}})).statusCode).toBe(200);
  });
  it('rejects malformed restore snapshots without altering live data',async()=>{
    const server=setup();await add(server);const snapshot=(await server.app.inject({url:'/api/v1/backup',headers:authorization})).json();
    const original=server.getState().queue;
    const invalid={...snapshot,queue:[...snapshot.queue,...snapshot.queue]};
    expect((await server.app.inject({method:'POST',url:'/api/v1/restore',headers:authorization,payload:{revision:1,idempotencyKey:'restore-invalid-0001',snapshot:invalid}})).statusCode).toBe(400);
    expect(server.getState().queue).toEqual(original);expect(server.getState().revision).toBe(1);
    expect((await server.app.inject({method:'POST',url:'/api/v1/restore',headers:authorization,payload:{revision:1,idempotencyKey:'restore-invalid-0002',snapshot:{...snapshot,sql:'DROP TABLE devices'}}})).statusCode).toBe(400);
  });
  it('removes expired provider metadata while retaining user references and ownership',async()=>{
    const server=setup();await add(server);
    const item=server.getState().queue[0]!;const stale={...item,title:'Old cached title',channel:'Old channel',addedAt:new Date(Date.now()-31*86400000).toISOString()};
    server.store.db.prepare('UPDATE queue_items SET data=? WHERE id=?').run(JSON.stringify(stale),item.id);
    server.store.db.prepare('INSERT INTO favorites VALUES(?,?,?,?)').run('host',item.videoId,JSON.stringify(stale),stale.addedAt);
    server.store.purgeExpiredMetadata();
    const current=server.getState().queue[0]!;expect(current.title).toBe(item.videoId);expect(current.channel).toBe('');expect(current.thumbnail).toBe('');expect(current.deviceId).toBe(item.deviceId);expect(current.id).toBe(item.id);
    const favorite=(await server.app.inject({url:'/api/v1/favorites',headers:authorization})).json().items[0];expect(favorite.title).toBe(item.videoId);
  });
  it('adds a host batch atomically, supports play-next and play-now with idempotency',async()=>{
    const server=setup();const guest=await pair(server);
    const body={videoIds:['M7lc1UVf-VE','dQw4w9WgXcQ','M7lc1UVf-VE'],revision:0,idempotencyKey:'batch-add-0001'};
    expect((await server.app.inject({method:'POST',url:'/api/v1/queue/batch',headers:{authorization:`Bearer ${guest.token}`},payload:body})).statusCode).toBe(403);
    const result=await server.app.inject({method:'POST',url:'/api/v1/queue/batch',headers:authorization,payload:body});expect(result.statusCode).toBe(200);
    expect((await server.app.inject({method:'POST',url:'/api/v1/queue/batch',headers:authorization,payload:body})).json()).toEqual(result.json());
    const items=server.getState().queue;expect(items).toHaveLength(3);expect(new Set(items.map(item=>item.id)).size).toBe(3);
    expect((await server.app.inject({method:'POST',url:`/api/v1/queue/${items[2]!.id}/priority`,headers:authorization,payload:{revision:1,idempotencyKey:'priority-0001'}})).statusCode).toBe(200);
    expect(server.getState().queue[0]!.id).toBe(items[2]!.id);
    const command={revision:2,idempotencyKey:'play-now-0001'};
    expect((await server.app.inject({method:'POST',url:`/api/v1/queue/${items[1]!.id}/play`,headers:authorization,payload:command})).statusCode).toBe(200);
    const commandId=server.getState().player.commandId;
    expect((await server.app.inject({method:'POST',url:`/api/v1/queue/${items[1]!.id}/play`,headers:authorization,payload:command})).statusCode).toBe(200);
    expect(server.getState().player.commandId).toBe(commandId);expect(server.getState().player.current!.id).toBe(items[1]!.id);expect(server.getState().queue).toHaveLength(2);
  });
  it('authenticates sockets and resynchronizes ten simultaneous clients',async()=>{
    const server=setup();const guests=[];for(let index=0;index<10;index++)guests.push(await pair(server,`Guest ${index+1}`));
    await server.app.listen({host:'127.0.0.1',port:0});const address=server.app.server.address();if(!address||typeof address==='string')throw Error('Missing test port');
    const clients=guests.map(guest=>client(`http://127.0.0.1:${address.port}`,{auth:{token:guest.token},transports:['websocket'],forceNew:true}));
    try {
      await Promise.all(clients.map(socket=>new Promise<void>((resolve,reject)=>{socket.once('state:sync',event=>{expect(event.schemaVersion).toBe(1);resolve();});socket.once('connect_error',reject);})));
      expect(server.getState().devices.filter(device=>device.online)).toHaveLength(10);
      const updates=clients.map(socket=>new Promise<number>(resolve=>socket.once('queue:updated',event=>resolve(event.data.revision))));
      await add(server);expect(await Promise.all(updates)).toEqual(Array(10).fill(1));
      const unauthorized=client(`http://127.0.0.1:${address.port}`,{auth:{token:'bad'},transports:['websocket'],forceNew:true});
      try {await new Promise<void>(resolve=>unauthorized.once('connect_error',error=>{expect(error.message).toBe('UNAUTHORIZED');resolve();}));} finally{unauthorized.disconnect();}
    } finally {clients.forEach(socket=>socket.disconnect());}
  },10000);
});
