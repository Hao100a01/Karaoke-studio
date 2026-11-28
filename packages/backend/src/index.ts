import Fastify from 'fastify';
import type { FastifyRequest } from 'fastify';
import { Server } from 'socket.io';
import { createHash, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { z, ZodError } from 'zod';
import { Store,expireMetadata } from '../../database/src/index.js';
import { OfficialYouTubeProvider, ProviderError, YouTubeOEmbedProvider } from '../../youtube-provider/src/index.js';
import type { YouTubeProvider } from '../../youtube-provider/src/index.js';
import type { Song,QueueItem,PlayerState,ServerState } from '../../protocol/src/index.js';
import { ApiError } from './errors.js';
import { registerLibrary } from './library.js';
import { backupSchema,createSnapshot,restoreSnapshot } from './backup.js';

export type { Song,QueueItem,PlayerStatus,PlayerState,DeviceState,ServerState } from '../../protocol/src/index.js';
export type PlayerCommand = PlayerState['commandAction'];
type Actor = {id:string;name:string;role:'host'|'guest'|'admin';expiresAt:number};
type DeviceRow = {id:string;name:string;device_name:string;created_at:string;blocked:number;role:'guest'|'admin'};
export interface ServerOptions {databasePath:string;hostToken:string;version?:string;youtubeApiKey?:string;getYoutubeApiKey?:()=>string|undefined;roomName?:string;pairingTtlMs?:number;allowedOrigins?:string[];youtubeProvider?:YouTubeProvider;selectedMetadataProvider?:{video:(videoId:string)=>Promise<Song>};logger?:boolean;sessionTtlMs?:number}
const hash = (value:string) => createHash('sha256').update(value).digest('hex');
const secret = () => randomBytes(32).toString('base64url');
const keySchema = z.string().min(8).max(128);
const mutationSchema = z.object({revision:z.number().int().nonnegative(),idempotencyKey:keySchema});
const videoIdSchema = z.string().regex(/^[A-Za-z0-9_-]{11}$/);
const addSchema = mutationSchema.extend({videoId:videoIdSchema,title:z.string().trim().min(1).max(300).optional()});
const initialPlayer = ():PlayerState => ({state:'IDLE',desiredState:'IDLE',commandAction:'NONE',requestedPositionSeconds:0,current:null,positionSeconds:0,durationSeconds:0,volume:70,muted:false,commandId:randomUUID()});

export function createServer(options:ServerOptions) {
  if(options.hostToken.length<24) throw new Error('hostToken must contain at least 24 characters.');
  const store = new Store(options.databasePath);
  store.purgeExpiredMetadata();
  let nextMetadataSweep=Date.now()+3600000;
  const app = Fastify({logger:options.logger ? {redact:['req.headers.authorization','req.body','res.headers.set-cookie']} : false,bodyLimit:32768});
  const origins = new Set(options.allowedOrigins ?? []);
  const io = new Server(app.server,{maxHttpBufferSize:32768,serveClient:false,cors:{origin:[...origins],credentials:false}});
  const youtube = options.youtubeProvider ?? new OfficialYouTubeProvider(options.getYoutubeApiKey??options.youtubeApiKey);
  const selectedMetadata=options.selectedMetadataProvider??new YouTubeOEmbedProvider();
  const hasDataApi=()=>Boolean(options.getYoutubeApiKey?.()||options.youtubeApiKey||options.youtubeProvider);
  const selectedSong=async(videoId:string,title?:string):Promise<Song>=>{
    if(hasDataApi())return youtube.video(videoId);
    try{return await selectedMetadata.video(videoId);}catch{return {videoId,title:title??videoId,channel:'',thumbnail:`https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,durationSeconds:0};}
  };
  let sessionId = (store.db.prepare('SELECT id FROM karaoke_sessions WHERE ended_at IS NULL ORDER BY started_at DESC LIMIT 1').get() as {id:string}|undefined)?.id??randomUUID();
  const instanceId=randomUUID();
  const pairing = new Map<string,{expiresAt:number;aliases:string[]}>();
  const consumedPairing=new Map<string,number>();
  let failedPairing={count:0,reset:Date.now()+60000};
  const rate = new Map<string,{count:number;reset:number}>();
  const online = new Map<string,number>();
  const socketTimers = new Map<string,ReturnType<typeof setTimeout>>();
  const now = () => new Date().toISOString();
  let stateVersion=Date.now()*1000;
  let player:PlayerState;
  const persisted = store.db.prepare('SELECT data FROM playback_state WHERE id=1').get() as {data:string}|undefined;
  player = persisted ? {...initialPlayer(),...JSON.parse(persisted.data) as PlayerState,state:'IDLE',desiredState:'PAUSED',commandAction:'LOAD',commandId:randomUUID()} : initialPlayer();
  if(persisted)player.requestedPositionSeconds=player.positionSeconds;
  if(!player.current){player.state='IDLE';player.desiredState='IDLE';player.commandAction='NONE';}
  const revision = () => Number((store.db.prepare("SELECT value FROM settings WHERE key='revision'").get() as {value:string}).value);
  const queue = ():QueueItem[] => (store.db.prepare('SELECT data FROM queue_items ORDER BY position,id').all() as {data:string}[]).map(row=>{const item=JSON.parse(row.data) as QueueItem;return expireMetadata(item,item.addedAt);});
  const devices = () => (store.db.prepare('SELECT * FROM devices').all() as unknown as DeviceRow[]).map(row=>({id:row.id,name:row.name,deviceName:row.device_name,connectedAt:row.created_at,blocked:!!row.blocked,role:row.role,online:(online.get(row.id)??0)>0}));
  const state = ():ServerState => ({stateVersion,revision:revision(),queue:queue(),player,devices:devices()});
  const envelope = () => ({eventId:randomUUID(),timestamp:now(),sessionId,schemaVersion:1 as const,revision:revision(),data:state()});
  const broadcast = (event:string) => {stateVersion++;io.emit(event,envelope());};
  const savePlayer = () => store.db.prepare('INSERT INTO playback_state VALUES(1,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data').run(JSON.stringify(player));
  const saveQueue = (items:QueueItem[]) => {
    store.db.prepare('DELETE FROM queue_items').run();
    const insert = store.db.prepare('INSERT INTO queue_items VALUES(?,?,?)');
    items.forEach((item,index)=>insert.run(item.id,index,JSON.stringify(item)));
  };
  const queueMode = ():string => (store.db.prepare("SELECT value FROM settings WHERE key='queueMode'").get() as {value:string}|undefined)?.value??'standard';
  const fairQueue = (items:QueueItem[],lastSinger=player.current?.deviceId):QueueItem[] => {
    if(queueMode()!=='fair')return items;
    const buckets=new Map<string,QueueItem[]>();for(const item of items)buckets.set(item.deviceId,[...(buckets.get(item.deviceId)??[]),item]);
    const singers=[...buckets.keys()];const previous=singers.indexOf(lastSinger??'');if(previous>=0)singers.push(...singers.splice(0,previous+1));
    const ordered:QueueItem[]=[];while(ordered.length<items.length)for(const singer of singers){const item=buckets.get(singer)!.shift();if(item)ordered.push(item);}return ordered;
  };
  const auth = (token:string):Actor => {
    if(timingSafeEqual(Buffer.from(hash(token)),Buffer.from(hash(options.hostToken)))) return {id:'host',name:'Host',role:'host',expiresAt:Number.MAX_SAFE_INTEGER};
    const row = store.db.prepare('SELECT s.device_id,s.expires_at,d.name,d.blocked,d.role FROM auth_sessions s JOIN devices d ON d.id=s.device_id WHERE s.token_hash=?').get(hash(token)) as {device_id:string;expires_at:number;name:string;blocked:number;role:'guest'|'admin'}|undefined;
    if(!row || row.expires_at<=Date.now() || row.blocked) throw new ApiError(401,'UNAUTHORIZED','Phiên kết nối đã hết hạn hoặc bị thu hồi.');
    return {id:row.device_id,name:row.name,role:row.role,expiresAt:row.expires_at};
  };
  const actor = (request:FastifyRequest) => auth(request.headers.authorization?.replace(/^Bearer /,'')??'');
  const host = (request:FastifyRequest) => {
    const user=actor(request); if(user.role!=='host') throw new ApiError(403,'FORBIDDEN','Chỉ Host được thực hiện thao tác này.');return user;
  };
  const manager = (request:FastifyRequest) => {
    const user=actor(request);if(user.role==='guest')throw new ApiError(403,'FORBIDDEN','Chỉ Host hoặc thiết bị được cấp quyền Admin được thực hiện thao tác này.');return user;
  };
  const audit = (action:string,by:Actor) => store.db.prepare('INSERT INTO audit_logs(action,actor,created_at) VALUES(?,?,?)').run(action,by.id,now());
  function mutate<T extends object>(by:Actor,body:{revision:number;idempotencyKey:string},action:string,payload:unknown,operation:()=>T):T & {revision:number} {
    const fingerprint=hash(JSON.stringify({action,payload}));
    return store.transaction(()=>{
      const previous=store.db.prepare('SELECT fingerprint,result FROM idempotency_keys WHERE actor=? AND key=?').get(by.id,body.idempotencyKey) as {fingerprint:string;result:string}|undefined;
      if(previous) {
        if(previous.fingerprint!==fingerprint) throw new ApiError(409,'IDEMPOTENCY_CONFLICT','Khóa thao tác đã dùng cho nội dung khác.');
        return JSON.parse(previous.result) as T & {revision:number};
      }
      if(body.revision!==revision()) throw new ApiError(409,'REVISION_CONFLICT','Danh sách đã thay đổi. Hãy đồng bộ và thử lại.');
      const result=operation();
      store.db.prepare("UPDATE settings SET value=CAST(value AS INTEGER)+1 WHERE key='revision'").run();
      audit(action,by);
      const response={...result,revision:revision()};
      store.db.prepare('INSERT INTO idempotency_keys VALUES(?,?,?,?,?)').run(by.id,body.idempotencyKey,fingerprint,JSON.stringify(response),Date.now());
      store.db.prepare('DELETE FROM idempotency_keys WHERE created_at<?').run(Date.now()-86400000);
      return response;
    });
  }
  app.setErrorHandler((error,request,reply)=>{
    if(error instanceof ZodError) return reply.code(400).send({code:'VALIDATION_ERROR',message:'Dữ liệu không hợp lệ.',issues:error.issues.map(issue=>({path:issue.path,message:issue.message}))});
    if(error instanceof ApiError || error instanceof ProviderError) return reply.code(error.status).send({code:error.code,message:error.message});
    const failure=error as {name?:string;statusCode?:number};
    app.log.error({requestId:request.id,errorName:failure.name??'Unknown'},'Request failed');
    return reply.code(failure.statusCode&&failure.statusCode<500?failure.statusCode:500).send({code:'REQUEST_FAILED',message:'Không thể xử lý yêu cầu.'});
  });
  app.addHook('onRequest',async(request,reply)=>{
    if(Date.now()>=nextMetadataSweep){store.purgeExpiredMetadata();if(player.current)player.current=expireMetadata(player.current,player.current.addedAt);nextMetadataSweep=Date.now()+3600000;}
    const origin=request.headers.origin;
    if(origin && !origins.has(origin)) throw new ApiError(403,'ORIGIN_DENIED','Nguồn truy cập không được phép.');
    if(origin){reply.header('Access-Control-Allow-Origin',origin);reply.header('Vary','Origin');reply.header('Access-Control-Allow-Headers','Authorization, Content-Type');reply.header('Access-Control-Allow-Methods','GET, POST, PUT, DELETE, PATCH, OPTIONS');}
    if(request.method==='OPTIONS') return reply.code(204).send();
    const key=`${request.ip}:${request.url.startsWith('/api/v1/auth')?'auth':'api'}`;
    const current=rate.get(key);
    if(!current&&rate.size>=10000) {
      for(const [entry,value] of rate) if(value.reset<Date.now()) rate.delete(entry);
      if(rate.size>=10000) throw new ApiError(429,'RATE_LIMIT','Máy chủ đang bận. Hãy thử lại sau.');
    }
    if(!current || current.reset<Date.now()) rate.set(key,{count:1,reset:Date.now()+60000});
    else if(++current.count>(key.endsWith(':auth')?30:600)) throw new ApiError(429,'RATE_LIMIT','Quá nhiều yêu cầu. Hãy thử lại sau.');
    if(rate.size>10000) for(const [entry,value] of rate) if(value.reset<Date.now()) rate.delete(entry);
  });
  app.get('/api/v1/health',async()=>({status:'ok',service:'atfuta-karaoke-host',version:options.version??'0.2.0',schemaVersion:1,instanceId,serverTime:now(),pairingRequired:true,pairingTokenTtlSeconds:Math.max(0,Math.round((options.pairingTtlMs??120000)/1000))}));
  app.get('/api/v1/server/info',async()=>({name:options.roomName??'ATFUTA Karaoke Studio',version:options.version??'0.2.0',pairingRequired:true}));
  app.post('/api/v1/auth/pairing',async(request)=>{
    host(request); const token=secret(); const expiresAt=Date.now()+(options.pairingTtlMs??120000);
    for(const [key,record] of pairing) if(record.expiresAt<Date.now()) pairing.delete(key);
    for(const [key,expiry] of consumedPairing)if(expiry<Date.now())consumedPairing.delete(key);
    let joinCode:string;do{joinCode=String(randomInt(100000,1000000));}while(pairing.has(hash(joinCode))||consumedPairing.has(hash(joinCode)));
    if(pairing.size>=40)pairing.clear();
    const aliases=[hash(token),hash(joinCode)];const record={expiresAt,aliases};for(const alias of aliases)pairing.set(alias,record);
    return {pairingToken:token,joinCode,expiresAt};
  });
  app.post('/api/v1/auth/pair',async(request)=>{
    const body=z.object({pairingToken:z.string().trim().min(6).max(128).refine(value=>/^\d{6}$/.test(value)||value.length>=20),name:z.string().trim().min(1).max(60),deviceName:z.string().trim().max(100).optional()}).parse(request.body);
    if(failedPairing.reset<Date.now())failedPairing={count:0,reset:Date.now()+60000};
    if(failedPairing.count>=100)throw new ApiError(429,'PAIRING_ATTEMPTS_LIMIT','Có quá nhiều lần nhập mã sai. Hãy đợi một phút rồi thử lại.');
    const tokenHash=hash(body.pairingToken);const record=pairing.get(tokenHash);
    if(consumedPairing.has(tokenHash)){failedPairing.count++;throw new ApiError(401,'PAIRING_USED','Mã tham gia đã được dùng cho một thiết bị. Hãy tạo mã QR mới trên máy tính.');}
    if(!record){failedPairing.count++;throw new ApiError(401,'PAIRING_INVALID','Mã tham gia không đúng hoặc đã hết hạn. Kiểm tra mã hoặc tạo mã QR mới trên máy tính.');}
    if(record.expiresAt<Date.now()){failedPairing.count++;throw new ApiError(401,'PAIRING_EXPIRED','Mã tham gia đã hết hạn sau hai phút. Hãy tạo mã QR mới trên máy tính.');}
    if((store.db.prepare('SELECT COUNT(*) AS count FROM auth_sessions WHERE expires_at>?').get(Date.now()) as {count:number}).count>=50) throw new ApiError(409,'ROOM_FULL','Phòng đã đủ thiết bị.');
    const id=randomUUID();const token=secret();const createdAt=now();const expiresAt=Date.now()+(options.sessionTtlMs??12*3600000);
    store.transaction(()=>{
      store.db.prepare('INSERT INTO devices(id,name,device_name,created_at) VALUES(?,?,?,?)').run(id,body.name,body.deviceName??'Android',createdAt);
      store.db.prepare('INSERT INTO auth_sessions VALUES(?,?,?)').run(hash(token),id,expiresAt);
    });
    for(const alias of record.aliases){pairing.delete(alias);consumedPairing.set(alias,Math.max(record.expiresAt,Date.now()+120000));}while(consumedPairing.size>200)consumedPairing.delete(consumedPairing.keys().next().value!);broadcast('device:updated');
    return {token,expiresAt,device:{id,name:body.name,deviceName:body.deviceName??'Android',role:'guest',connectedAt:createdAt}};
  });
  app.get('/api/v1/state',async(request)=>{actor(request);return state();});
  app.get('/api/v1/queue',async(request)=>{actor(request);return {revision:revision(),items:queue()};});
  app.get('/api/v1/player/state',async(request)=>{actor(request);return player;});
  app.get('/api/v1/devices',async(request)=>{host(request);return {items:devices()};});
  app.post('/api/v1/devices/:id/block',async(request)=>{
    host(request);const id=z.string().uuid().parse((request.params as {id:string}).id);
    store.db.prepare('UPDATE devices SET blocked=1 WHERE id=?').run(id);
    store.db.prepare('DELETE FROM auth_sessions WHERE device_id=?').run(id);
    io.in(id).disconnectSockets(true);broadcast('device:updated');return {ok:true};
  });
  app.patch('/api/v1/devices/:id/role',async(request)=>{
    const by=host(request);const id=z.string().uuid().parse((request.params as {id:string}).id);const body=z.object({role:z.enum(['guest','admin'])}).strict().parse(request.body);
    const device=store.db.prepare('SELECT id FROM devices WHERE id=?').get(id);if(!device)throw new ApiError(404,'NOT_FOUND','Không tìm thấy thiết bị.');
    store.transaction(()=>{store.db.prepare('UPDATE devices SET role=? WHERE id=?').run(body.role,id);audit(`device:role:${body.role}`,by);});broadcast('device:updated');return {id,role:body.role};
  });
  app.get('/api/v1/songs/search',async(request)=>{
    actor(request);const body=z.object({q:z.string().trim().min(1).max(150),pageToken:z.string().max(300).optional(),karaoke:z.enum(['true','false']).optional()}).parse(request.query);
    const direct=/^(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/.exec(body.q);
    if(direct) return {items:[await (hasDataApi()?youtube:selectedMetadata).video(direct[1]!)]};
    const query=body.karaoke==='false'||/karaoke/i.test(body.q)?body.q:`${body.q} karaoke`;
    return youtube.search(query,body.pageToken);
  });
  app.get('/api/v1/songs/:videoId',async(request)=>{actor(request);return (hasDataApi()?youtube:selectedMetadata).video(videoIdSchema.parse((request.params as {videoId:string}).videoId));});
  app.post('/api/v1/queue',async(request)=>{
    const by=actor(request);const body=addSchema.parse(request.body);
    const recorded=store.db.prepare('SELECT fingerprint,result FROM idempotency_keys WHERE actor=? AND key=?').get(by.id,body.idempotencyKey) as {fingerprint:string;result:string}|undefined;
    if(recorded) {
      if(recorded.fingerprint!==hash(JSON.stringify({action:'queue:add',payload:{videoId:body.videoId}}))) throw new ApiError(409,'IDEMPOTENCY_CONFLICT','Khóa thao tác đã dùng cho nội dung khác.');
      return JSON.parse(recorded.result) as unknown;
    }
    // Metadata comes from the official API when configured; direct IDs remain usable for the feasibility PoC.
    const song=await selectedSong(body.videoId,body.title);
    Object.assign(by,actor(request)); // Recheck blocking and guest limits after asynchronous metadata requests.
    const result=mutate(by,body,'queue:add',{videoId:body.videoId},()=>{
      const items=queue();if(items.length>=500) throw new ApiError(409,'QUEUE_FULL','Danh sách đã đạt giới hạn 500 bài.');
      if(by.role==='guest'&&items.filter(item=>item.deviceId===by.id).length>=10) throw new ApiError(409,'USER_QUEUE_LIMIT','Mỗi khách được chọn tối đa 10 bài đang chờ.');
      const item:QueueItem={...song,id:randomUUID(),requestedBy:by.name,deviceId:by.id,addedAt:now()};saveQueue(fairQueue([...items,item]));return {item,duplicate:items.some(entry=>entry.videoId===item.videoId)};
    });broadcast('queue:updated');return result;
  });
  app.post('/api/v1/queue/batch',async(request)=>{
    const by=manager(request);const body=mutationSchema.extend({videoIds:z.array(videoIdSchema).min(1).max(50)}).parse(request.body);
    const fingerprint=hash(JSON.stringify({action:'queue:batch',payload:{videoIds:body.videoIds}}));
    const prior=store.db.prepare('SELECT fingerprint,result FROM idempotency_keys WHERE actor=? AND key=?').get(by.id,body.idempotencyKey) as {fingerprint:string;result:string}|undefined;
    if(prior){if(prior.fingerprint!==fingerprint)throw new ApiError(409,'IDEMPOTENCY_CONFLICT','Khóa thao tác đã dùng cho nội dung khác.');return JSON.parse(prior.result) as unknown;}
    const songs=await Promise.all(body.videoIds.map(videoId=>selectedSong(videoId)));
    manager(request); // Permissions may have changed while provider requests were pending.
    const result=mutate(by,body,'queue:batch',{videoIds:body.videoIds},()=>{
      const current=queue();if(current.length+songs.length>500)throw new ApiError(409,'QUEUE_FULL','Danh sách đã đạt giới hạn 500 bài.');
      const items=songs.map(song=>({...song,id:randomUUID(),requestedBy:by.name,deviceId:by.id,addedAt:now()}));saveQueue(fairQueue([...current,...items]));return {items};
    });broadcast('queue:updated');return result;
  });
  app.post('/api/v1/queue/:id/priority',async(request)=>{
    const by=manager(request);const body=mutationSchema.parse(request.body);const id=z.string().uuid().parse((request.params as {id:string}).id);
    const result=mutate(by,body,'queue:priority',{id},()=>{
      const items=queue();const selected=items.find(item=>item.id===id);if(!selected)throw new ApiError(404,'NOT_FOUND','Không tìm thấy bài hát.');saveQueue([selected,...items.filter(item=>item.id!==id)]);return {ok:true};
    });broadcast('queue:updated');return result;
  });
  app.post('/api/v1/queue/:id/play',async(request)=>{
    const by=manager(request);const body=mutationSchema.parse(request.body);const id=z.string().uuid().parse((request.params as {id:string}).id);let nextPlayer:PlayerState|undefined;
    const result=mutate(by,body,'queue:play-now',{id},()=>{
      const items=queue();const current=items.find(item=>item.id===id);if(!current)throw new ApiError(404,'NOT_FOUND','Không tìm thấy bài hát.');
      if(player.current)store.db.prepare('INSERT INTO playback_history VALUES(?,?,?)').run(randomUUID(),JSON.stringify(player.current),now());
      saveQueue(fairQueue(items.filter(item=>item.id!==id),current.deviceId));nextPlayer={...player,current,state:'LOADING',desiredState:'PLAYING',commandAction:'LOAD',positionSeconds:0,requestedPositionSeconds:0,durationSeconds:current.durationSeconds,commandId:randomUUID()};delete nextPlayer.error;
      store.db.prepare('INSERT INTO playback_state VALUES(1,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data').run(JSON.stringify(nextPlayer));return {ok:true};
    });if(nextPlayer)player=nextPlayer;broadcast('queue:updated');broadcast('player:state');return result;
  });
  app.delete('/api/v1/queue/:id',async(request)=>{
    const by=actor(request);const body=mutationSchema.parse(request.body);const id=z.string().uuid().parse((request.params as {id:string}).id);
    const result=mutate(by,body,'queue:remove',{id},()=>{
      const items=queue();const item=items.find(entry=>entry.id===id);if(!item) throw new ApiError(404,'NOT_FOUND','Không tìm thấy bài hát.');
      if(by.role==='guest'&&item.deviceId!==by.id) throw new ApiError(403,'FORBIDDEN','Bạn chỉ được xóa bài do mình chọn.');
      saveQueue(items.filter(entry=>entry.id!==id));return {ok:true};
    });broadcast('queue:updated');return result;
  });
  app.post('/api/v1/queue/reorder',async(request)=>{
    const by=manager(request);const body=mutationSchema.extend({ids:z.array(z.string().uuid()).max(500)}).parse(request.body);
    const result=mutate(by,body,'queue:reorder',{ids:body.ids},()=>{
      const items=queue();if(new Set(body.ids).size!==items.length||body.ids.length!==items.length||body.ids.some(id=>!items.some(item=>item.id===id))) throw new ApiError(400,'INVALID_ORDER','Thứ tự phải chứa đủ mỗi bài đúng một lần.');
      saveQueue(body.ids.map(id=>items.find(item=>item.id===id)!));return {ok:true};
    });broadcast('queue:updated');return result;
  });
  app.post('/api/v1/queue/clear',async(request)=>{
    const by=manager(request);const body=mutationSchema.parse(request.body);const result=mutate(by,body,'queue:clear',{},()=>{saveQueue([]);return {ok:true};});broadcast('queue:updated');return result;
  });
  app.get('/api/v1/queue/mode',async(request)=>{actor(request);return {mode:queueMode()};});
  app.post('/api/v1/queue/mode',async(request)=>{
    const by=manager(request);const body=mutationSchema.extend({mode:z.enum(['standard','fair'])}).parse(request.body);
    const result=mutate(by,body,'queue:mode',{mode:body.mode},()=>{store.db.prepare("INSERT INTO settings VALUES('queueMode',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(body.mode);saveQueue(fairQueue(queue()));return {mode:body.mode};});broadcast('queue:updated');return result;
  });
  function next() {
    store.transaction(()=>{
      if(player.current) store.db.prepare('INSERT INTO playback_history VALUES(?,?,?)').run(randomUUID(),JSON.stringify(player.current),now());
      const items=queue();const current=items.shift()??null;saveQueue(fairQueue(items,current?.deviceId));
      player={...player,current,state:current?'LOADING':'IDLE',desiredState:current?'PLAYING':'IDLE',commandAction:current?'LOAD':'STOP',requestedPositionSeconds:0,positionSeconds:0,durationSeconds:current?.durationSeconds??0,commandId:randomUUID()};
      delete player.error;savePlayer();store.db.prepare("UPDATE settings SET value=CAST(value AS INTEGER)+1 WHERE key='revision'").run();
    });broadcast('queue:updated');broadcast('player:state');
  }
  app.post('/api/v1/player/:action',async(request)=>{
    manager(request);const action=z.enum(['play','pause','stop','next','previous','replay','seek','volume','mute']).parse((request.params as {action:string}).action);
    const body=z.object({positionSeconds:z.number().min(0).max(86400).optional(),volume:z.number().int().min(0).max(100).optional(),muted:z.boolean().optional()}).parse(request.body??{});
    if(action==='next'||(action==='play'&&!player.current)){next();return player;}
    if(action==='previous') {
      const row=store.db.prepare('SELECT data FROM playback_history ORDER BY played_at DESC,rowid DESC LIMIT 1').get() as {data:string}|undefined;
      if(!row) throw new ApiError(409,'NO_PREVIOUS','Chưa có bài trước đó.');
      const previous=JSON.parse(row.data) as QueueItem;
      store.transaction(()=>{if(player.current)saveQueue([{...player.current,id:randomUUID()},...queue()]);player={...player,current:{...previous,id:randomUUID()},state:'LOADING',desiredState:'PLAYING',commandAction:'LOAD',requestedPositionSeconds:0,positionSeconds:0,commandId:randomUUID()};savePlayer();store.db.prepare("UPDATE settings SET value=CAST(value AS INTEGER)+1 WHERE key='revision'").run();});broadcast('queue:updated');
    } else {
      if(['play','pause','replay','seek'].includes(action)&&!player.current) throw new ApiError(409,'NO_TRACK','Chưa có bài đang phát.');
      if(action==='play') player.desiredState='PLAYING';if(action==='pause')player.desiredState='PAUSED';
      if(action==='stop'){player.desiredState='STOPPED';player.requestedPositionSeconds=0;}
      if(action==='replay'){player.desiredState='PLAYING';player.requestedPositionSeconds=0;}
      if(action==='seek'){if(body.positionSeconds===undefined)throw new ApiError(400,'VALIDATION_ERROR','Thiếu vị trí phát.');player.requestedPositionSeconds=body.positionSeconds;}
      if(action==='volume'){if(body.volume===undefined)throw new ApiError(400,'VALIDATION_ERROR','Thiếu âm lượng.');player.volume=body.volume;}
      if(action==='mute')player.muted=body.muted??!player.muted;
      player.commandAction=action.toUpperCase() as PlayerCommand;player.commandId=randomUUID();savePlayer();
    }
    broadcast('player:state');return player;
  });
  app.post('/api/v1/player/report',async(request)=>{
    host(request);const body=z.object({state:z.enum(['IDLE','LOADING','BUFFERING','PLAYING','PAUSED','ENDED','ERROR']),positionSeconds:z.number().min(0).max(86400).optional(),durationSeconds:z.number().min(0).max(86400).optional(),videoId:videoIdSchema.optional(),queueItemId:z.string().uuid().optional(),error:z.string().max(300).optional()}).parse(request.body);
    if(body.queueItemId&&body.queueItemId!==player.current?.id) throw new ApiError(409,'STALE_PLAYER','Trạng thái thuộc lượt phát trước.');
    if(body.videoId&&body.videoId!==player.current?.videoId) throw new ApiError(409,'STALE_PLAYER','Trạng thái thuộc bài hát trước.');
    if(body.state==='ENDED'&&player.current){next();return player;}
    player={...player,state:body.state,positionSeconds:body.positionSeconds??player.positionSeconds,durationSeconds:body.durationSeconds??player.durationSeconds,...(body.error?{error:body.error}:{})};savePlayer();broadcast('player:state');return player;
  });
  app.get('/api/v1/history',async(request)=>{actor(request);return {items:(store.db.prepare('SELECT data,played_at FROM playback_history ORDER BY played_at DESC LIMIT 100').all() as {data:string;played_at:string}[]).map(row=>({...JSON.parse(row.data),playedAt:row.played_at}))};});
  registerLibrary(app,store,actor,selectedSong);
  app.get('/api/v1/sessions',async(request)=>{
    actor(request);const items=store.db.prepare('SELECT * FROM karaoke_sessions ORDER BY started_at DESC LIMIT 100').all();return {items,currentSessionId:sessionId};
  });
  app.post('/api/v1/sessions',async(request)=>{
    const by=host(request);const body=z.object({name:z.string().trim().min(1).max(100)}).parse(request.body);
    const active=store.db.prepare('SELECT id FROM karaoke_sessions WHERE ended_at IS NULL').get();if(active)throw new ApiError(409,'SESSION_ACTIVE','Hãy kết thúc phiên hiện tại trước.');
    const id=randomUUID(),startedAt=now();store.db.prepare('INSERT INTO karaoke_sessions VALUES(?,?,?,NULL)').run(id,body.name,startedAt);sessionId=id;audit('session:start',by);broadcast('session:started');return {id,name:body.name,startedAt};
  });
  app.post('/api/v1/sessions/end',async(request)=>{
    const by=host(request);const endedAt=now();store.db.prepare('UPDATE karaoke_sessions SET ended_at=? WHERE id=? AND ended_at IS NULL').run(endedAt,sessionId);audit('session:end',by);broadcast('session:ended');return {id:sessionId,endedAt};
  });
  app.get('/api/v1/backup',async(request)=>{host(request);return createSnapshot(store,player.current,queueMode());});
  app.post('/api/v1/restore',{bodyLimit:16*1024*1024,onRequest:async(request)=>{host(request);}},async(request)=>{
    const by=host(request);const body=mutationSchema.extend({snapshot:backupSchema}).parse(request.body);
    const nextPlayer:PlayerState={...initialPlayer(),current:body.snapshot.current,state:'IDLE',desiredState:body.snapshot.current?'PAUSED':'IDLE',commandAction:body.snapshot.current?'LOAD':'STOP',durationSeconds:body.snapshot.current?.durationSeconds??0};
    let applied=false;
    const result=mutate(by,body,'backup:restore',body.snapshot,()=>{restoreSnapshot(store,body.snapshot);store.db.prepare('INSERT INTO playback_state VALUES(1,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data').run(JSON.stringify(nextPlayer));applied=true;return {ok:true};});
    if(applied){store.purgeExpiredMetadata();player=nextPlayer;if(player.current)player.current=expireMetadata(player.current,player.current.addedAt);sessionId=body.snapshot.sessions.find(item=>item.endedAt===null)?.id??randomUUID();broadcast('queue:updated');broadcast('player:state');}
    return result;
  });
  io.use((socket,nextMiddleware)=>{
    try {
      const origin=socket.handshake.headers.origin;if(origin&&!origins.has(origin))throw new Error('Origin denied');
      const by=auth(z.string().max(300).parse(socket.handshake.auth.token));socket.data.actor=by;nextMiddleware();
    } catch { nextMiddleware(new Error('UNAUTHORIZED')); }
  });
  io.on('connection',socket=>{
    const by=socket.data.actor as Actor;socket.join(by.id);online.set(by.id,(online.get(by.id)??0)+1);
    socket.emit('state:sync',envelope());broadcast('device:updated');
    if(by.role!=='host')socketTimers.set(socket.id,setTimeout(()=>socket.disconnect(true),Math.min(by.expiresAt-Date.now(),2147483647)));
    socket.on('state:resync',ack=>{try{auth(socket.handshake.auth.token as string);const value=envelope();socket.emit('state:sync',value);if(typeof ack==='function')ack(value);}catch{socket.disconnect(true);}});
    socket.on('disconnect',()=>{const timer=socketTimers.get(socket.id);if(timer)clearTimeout(timer);socketTimers.delete(socket.id);online.set(by.id,Math.max(0,(online.get(by.id)??1)-1));broadcast('device:updated');});
  });
  let closed=false;
  const close=async()=>{if(closed)return;closed=true;for(const timer of socketTimers.values())clearTimeout(timer);io.disconnectSockets(true);await new Promise<void>(resolve=>io.close(()=>resolve()));await app.close();store.close();};
  return {app,io,store,close,getState:state,addAllowedOrigin:(origin:string)=>origins.add(origin)};
}
