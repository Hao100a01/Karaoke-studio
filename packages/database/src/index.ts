import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

/** Keep references, but remove cached provider metadata before its 30-day retention limit. */
export function expireMetadata<T extends {videoId:string;title:string;channel:string;thumbnail:string;durationSeconds:number}>(song:T,storedAt:string):T {
  if(Date.parse(storedAt)>Date.now()-29*86400000)return song;
  return {...song,title:song.videoId,channel:'',thumbnail:'',durationSeconds:0};
}

export class Store {
  readonly db: DatabaseSync;
  constructor(path: string) {
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS migrations(version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS devices(id TEXT PRIMARY KEY,name TEXT NOT NULL,device_name TEXT NOT NULL,created_at TEXT NOT NULL,blocked INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS auth_sessions(token_hash TEXT PRIMARY KEY,device_id TEXT NOT NULL REFERENCES devices(id),expires_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS karaoke_sessions(id TEXT PRIMARY KEY,name TEXT NOT NULL,started_at TEXT NOT NULL,ended_at TEXT);
      CREATE TABLE IF NOT EXISTS songs(video_id TEXT PRIMARY KEY,metadata TEXT NOT NULL,refreshed_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS queue_items(id TEXT PRIMARY KEY,position INTEGER NOT NULL,data TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS playback_state(id INTEGER PRIMARY KEY CHECK(id=1),data TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS playback_history(id TEXT PRIMARY KEY,data TEXT NOT NULL,played_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS idempotency_keys(actor TEXT NOT NULL,key TEXT NOT NULL,fingerprint TEXT NOT NULL,result TEXT NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(actor,key));
      CREATE TABLE IF NOT EXISTS audit_logs(id INTEGER PRIMARY KEY AUTOINCREMENT,action TEXT NOT NULL,actor TEXT NOT NULL,created_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS favorites(owner_id TEXT NOT NULL,video_id TEXT NOT NULL,data TEXT NOT NULL,created_at TEXT NOT NULL,PRIMARY KEY(owner_id,video_id));
      CREATE TABLE IF NOT EXISTS playlists(id TEXT PRIMARY KEY,owner_id TEXT NOT NULL,name TEXT NOT NULL,created_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS playlist_items(playlist_id TEXT NOT NULL REFERENCES playlists(id) ON DELETE CASCADE,position INTEGER NOT NULL,data TEXT NOT NULL,PRIMARY KEY(playlist_id,position));
      CREATE INDEX IF NOT EXISTS queue_position ON queue_items(position);
      CREATE INDEX IF NOT EXISTS auth_expiry ON auth_sessions(expires_at);
      INSERT OR IGNORE INTO migrations VALUES(1,datetime('now'));
      INSERT OR IGNORE INTO migrations VALUES(2,datetime('now'));
      INSERT OR IGNORE INTO settings VALUES('revision','0');`);
    const deviceColumns=this.db.prepare('PRAGMA table_info(devices)').all() as {name:string}[];
    if(!deviceColumns.some(column=>column.name==='role'))this.db.exec("ALTER TABLE devices ADD COLUMN role TEXT NOT NULL DEFAULT 'guest' CHECK(role IN ('guest','admin'))");
    this.db.exec("INSERT OR IGNORE INTO migrations VALUES(3,datetime('now'))");
  }
  transaction<T>(action: () => T): T {
    this.db.exec('BEGIN IMMEDIATE');
    try { const result = action(); this.db.exec('COMMIT'); return result; }
    catch (error) { this.db.exec('ROLLBACK'); throw error; }
  }
  purgeExpiredMetadata() {
    const cutoff=new Date(Date.now()-29*86400000).toISOString();
    this.transaction(()=>{
      const queue=this.db.prepare('SELECT id,data FROM queue_items').all() as {id:string;data:string}[];
      for(const row of queue){const item=JSON.parse(row.data);this.db.prepare('UPDATE queue_items SET data=? WHERE id=?').run(JSON.stringify(expireMetadata(item,item.addedAt)),row.id);}
      const current=this.db.prepare('SELECT data FROM playback_state WHERE id=1').get() as {data:string}|undefined;
      if(current){const state=JSON.parse(current.data);if(state.current)state.current=expireMetadata(state.current,state.current.addedAt);this.db.prepare('UPDATE playback_state SET data=? WHERE id=1').run(JSON.stringify(state));}
      const history=this.db.prepare('SELECT id,data FROM playback_history').all() as {id:string;data:string}[];
      for(const row of history){const item=JSON.parse(row.data);this.db.prepare('UPDATE playback_history SET data=? WHERE id=?').run(JSON.stringify(expireMetadata(item,item.addedAt)),row.id);}
      const favorites=this.db.prepare('SELECT owner_id,video_id,data,created_at FROM favorites WHERE created_at<?').all(cutoff) as {owner_id:string;video_id:string;data:string;created_at:string}[];
      for(const row of favorites)this.db.prepare('UPDATE favorites SET data=? WHERE owner_id=? AND video_id=?').run(JSON.stringify(expireMetadata(JSON.parse(row.data),row.created_at)),row.owner_id,row.video_id);
      const lists=this.db.prepare('SELECT i.playlist_id,i.position,i.data,p.created_at FROM playlist_items i JOIN playlists p ON p.id=i.playlist_id WHERE p.created_at<?').all(cutoff) as {playlist_id:string;position:number;data:string;created_at:string}[];
      for(const row of lists)this.db.prepare('UPDATE playlist_items SET data=? WHERE playlist_id=? AND position=?').run(JSON.stringify(expireMetadata(JSON.parse(row.data),row.created_at)),row.playlist_id,row.position);
      this.db.prepare('DELETE FROM songs WHERE refreshed_at<?').run(cutoff);
      this.db.prepare('DELETE FROM idempotency_keys WHERE created_at<?').run(Date.now()-86400000);
    });
  }
  close() { this.db.close(); }
}
