import { z } from 'zod';
import type { Store } from '../../database/src/index.js';
import { SongSchema,QueueItemSchema } from '../../protocol/src/index.js';

const text=z.string().max(300);
const iso=z.string().datetime();
const owner=z.union([z.literal('host'),z.string().uuid()]);
export const backupSongSchema=SongSchema.extend({title:text,channel:text,thumbnail:z.string().max(1000),durationSeconds:z.number().min(0).max(86400)}).strict();
export const backupQueueSchema=QueueItemSchema.extend({...backupSongSchema.shape,id:z.string().uuid(),requestedBy:z.string().max(100),deviceId:owner,addedAt:iso}).strict();
export const backupSchema=z.object({
  format:z.literal('atfuta-library-backup'),schemaVersion:z.literal(1),createdAt:iso,
  queue:z.array(backupQueueSchema).max(500),current:backupQueueSchema.nullable(),queueMode:z.enum(['standard','fair']),
  favorites:z.array(z.object({ownerId:owner,song:backupSongSchema,createdAt:iso}).strict()).max(10000),
  playlists:z.array(z.object({id:z.string().uuid(),ownerId:owner,name:z.string().min(1).max(100),createdAt:iso,items:z.array(backupSongSchema).max(500)}).strict()).max(1000),
  history:z.array(z.object({id:z.string().uuid(),item:backupQueueSchema,playedAt:iso}).strict()).max(10000),
  sessions:z.array(z.object({id:z.string().uuid(),name:z.string().min(1).max(100),startedAt:iso,endedAt:iso.nullable()}).strict()).max(10000),
}).strict().superRefine((snapshot,ctx)=>{
  const unique=(values:string[],path:string)=>{if(new Set(values).size!==values.length)ctx.addIssue({code:'custom',path:[path],message:'Duplicate IDs are not allowed.'});};
  unique(snapshot.queue.map(item=>item.id),'queue');unique(snapshot.playlists.map(item=>item.id),'playlists');unique(snapshot.history.map(item=>item.id),'history');unique(snapshot.sessions.map(item=>item.id),'sessions');
  unique(snapshot.favorites.map(item=>`${item.ownerId}:${item.song.videoId}`),'favorites');
  if(snapshot.current&&snapshot.queue.some(item=>item.id===snapshot.current!.id))ctx.addIssue({code:'custom',path:['current'],message:'Current item cannot also be queued.'});
  if(snapshot.sessions.filter(item=>item.endedAt===null).length>1)ctx.addIssue({code:'custom',path:['sessions'],message:'Only one active session is allowed.'});
  if(snapshot.playlists.reduce((count,list)=>count+list.items.length,0)>10000)ctx.addIssue({code:'custom',path:['playlists'],message:'Backup contains too many playlist items.'});
});
export type BackupSnapshot=z.infer<typeof backupSchema>;

export function createSnapshot(store:Store,current:BackupSnapshot['current'],queueMode:string):BackupSnapshot {
  return store.transaction(()=>backupSchema.parse({
    format:'atfuta-library-backup',schemaVersion:1,createdAt:new Date().toISOString(),current,queueMode,
    queue:(store.db.prepare('SELECT data FROM queue_items ORDER BY position,id').all() as {data:string}[]).map(row=>JSON.parse(row.data)),
    favorites:(store.db.prepare('SELECT * FROM favorites').all() as {owner_id:string;data:string;created_at:string}[]).map(row=>({ownerId:row.owner_id,song:JSON.parse(row.data),createdAt:row.created_at})),
    playlists:(store.db.prepare('SELECT * FROM playlists').all() as {id:string;owner_id:string;name:string;created_at:string}[]).map(row=>({id:row.id,ownerId:row.owner_id,name:row.name,createdAt:row.created_at,items:(store.db.prepare('SELECT data FROM playlist_items WHERE playlist_id=? ORDER BY position').all(row.id) as {data:string}[]).map(item=>JSON.parse(item.data))})),
    history:(store.db.prepare('SELECT * FROM playback_history ORDER BY played_at DESC LIMIT 10000').all() as {id:string;data:string;played_at:string}[]).map(row=>({id:row.id,item:JSON.parse(row.data),playedAt:row.played_at})),
    sessions:(store.db.prepare('SELECT * FROM karaoke_sessions ORDER BY started_at DESC LIMIT 10000').all() as {id:string;name:string;started_at:string;ended_at:string|null}[]).map(row=>({id:row.id,name:row.name,startedAt:row.started_at,endedAt:row.ended_at})),
  }));
}

/** Caller must hold a transaction. Only allowlisted application tables are restored. */
export function restoreSnapshot(store:Store,snapshot:BackupSnapshot):void {
  store.db.exec('DELETE FROM playlist_items; DELETE FROM playlists; DELETE FROM favorites; DELETE FROM playback_history; DELETE FROM karaoke_sessions; DELETE FROM queue_items; DELETE FROM idempotency_keys;');
  const queue=store.db.prepare('INSERT INTO queue_items VALUES(?,?,?)');snapshot.queue.forEach((item,index)=>queue.run(item.id,index,JSON.stringify(item)));
  const favorite=store.db.prepare('INSERT INTO favorites VALUES(?,?,?,?)');snapshot.favorites.forEach(item=>favorite.run(item.ownerId,item.song.videoId,JSON.stringify(item.song),item.createdAt));
  const playlist=store.db.prepare('INSERT INTO playlists VALUES(?,?,?,?)'),song=store.db.prepare('INSERT INTO playlist_items VALUES(?,?,?)');
  snapshot.playlists.forEach(list=>{playlist.run(list.id,list.ownerId,list.name,list.createdAt);list.items.forEach((item,index)=>song.run(list.id,index,JSON.stringify(item)));});
  const history=store.db.prepare('INSERT INTO playback_history VALUES(?,?,?)');snapshot.history.forEach(item=>history.run(item.id,JSON.stringify(item.item),item.playedAt));
  const session=store.db.prepare('INSERT INTO karaoke_sessions VALUES(?,?,?,?)');snapshot.sessions.forEach(item=>session.run(item.id,item.name,item.startedAt,item.endedAt));
  store.db.prepare("INSERT INTO settings VALUES('queueMode',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(snapshot.queueMode);
}
