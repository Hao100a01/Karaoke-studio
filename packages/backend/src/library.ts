import type { FastifyInstance, FastifyRequest } from 'fastify';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { Store } from '../../database/src/index.js';
import type { Song, YouTubeProvider } from '../../youtube-provider/src/index.js';
import { ApiError } from './errors.js';

type User={id:string;name:string;role:'host'|'guest'|'admin'};
type PlaylistRow={id:string;owner_id:string;name:string;created_at:string};
const videoId=z.string().regex(/^[A-Za-z0-9_-]{11}$/);
export function registerLibrary(app:FastifyInstance,store:Store,actor:(request:FastifyRequest)=>User,youtube:YouTubeProvider,hasKey:()=>boolean) {
  const now=()=>new Date().toISOString();
  const metadata=async(id:string):Promise<Song>=>hasKey()?youtube.video(id):{videoId:id,title:id,channel:'',thumbnail:`https://i.ytimg.com/vi/${id}/mqdefault.jpg`,durationSeconds:0};
  const owned=(id:string,user:User):PlaylistRow=>{
    const list=store.db.prepare('SELECT * FROM playlists WHERE id=?').get(id) as PlaylistRow|undefined;
    if(!list)throw new ApiError(404,'NOT_FOUND','Không tìm thấy playlist.');
    if(list.owner_id!==user.id)throw new ApiError(403,'FORBIDDEN','Playlist thuộc người dùng khác.');return list;
  };
  const readItems=(id:string)=>(store.db.prepare('SELECT data FROM playlist_items WHERE playlist_id=? ORDER BY position').all(id) as {data:string}[]).map(row=>JSON.parse(row.data) as Song);
  const lists=(user:User)=>(store.db.prepare('SELECT * FROM playlists WHERE owner_id=? ORDER BY created_at DESC').all(user.id) as PlaylistRow[]).map(row=>({id:row.id,name:row.name,createdAt:row.created_at,items:readItems(row.id)}));
  app.get('/api/v1/favorites',async(request)=>{
    const user=actor(request);return {items:(store.db.prepare('SELECT data FROM favorites WHERE owner_id=? ORDER BY created_at DESC').all(user.id) as {data:string}[]).map(row=>JSON.parse(row.data) as Song)};
  });
  app.post('/api/v1/favorites',async(request)=>{
    const user=actor(request);const body=z.object({videoId}).parse(request.body);const song=await metadata(body.videoId);
    if((store.db.prepare('SELECT COUNT(*) AS count FROM favorites WHERE owner_id=?').get(user.id) as {count:number}).count>=1000)throw new ApiError(409,'LIBRARY_LIMIT','Thư viện đã đạt giới hạn 1000 bài.');
    store.db.prepare('INSERT INTO favorites VALUES(?,?,?,?) ON CONFLICT(owner_id,video_id) DO UPDATE SET data=excluded.data,created_at=excluded.created_at').run(user.id,body.videoId,JSON.stringify(song),now());return song;
  });
  app.delete('/api/v1/favorites/:videoId',async(request)=>{
    const user=actor(request);const id=videoId.parse((request.params as {videoId:string}).videoId);store.db.prepare('DELETE FROM favorites WHERE owner_id=? AND video_id=?').run(user.id,id);return {ok:true};
  });
  app.get('/api/v1/playlists',async(request)=>({items:lists(actor(request))}));
  app.post('/api/v1/playlists',async(request)=>{
    const user=actor(request);const body=z.object({name:z.string().trim().min(1).max(100)}).parse(request.body);
    if((store.db.prepare('SELECT COUNT(*) AS count FROM playlists WHERE owner_id=?').get(user.id) as {count:number}).count>=100)throw new ApiError(409,'LIBRARY_LIMIT','Đã đạt giới hạn 100 playlist.');
    const id=randomUUID(),createdAt=now();store.db.prepare('INSERT INTO playlists VALUES(?,?,?,?)').run(id,user.id,body.name,createdAt);return {id,name:body.name,createdAt,items:[]};
  });
  app.put('/api/v1/playlists/:id',async(request)=>{
    const user=actor(request);const id=z.string().uuid().parse((request.params as {id:string}).id);owned(id,user);
    const body=z.object({name:z.string().trim().min(1).max(100).optional(),videoIds:z.array(videoId).max(500).optional()}).refine(body=>body.name!==undefined||body.videoIds!==undefined).parse(request.body);
    const songs=body.videoIds?await Promise.all(body.videoIds.map(id=>metadata(id))):undefined;
    store.transaction(()=>{
      if(body.name!==undefined)store.db.prepare('UPDATE playlists SET name=? WHERE id=?').run(body.name,id);
      if(songs){store.db.prepare('DELETE FROM playlist_items WHERE playlist_id=?').run(id);const insert=store.db.prepare('INSERT INTO playlist_items VALUES(?,?,?)');songs.forEach((song,index)=>insert.run(id,index,JSON.stringify(song)));}
    });return lists(user).find(item=>item.id===id)!;
  });
  app.delete('/api/v1/playlists/:id',async(request)=>{
    const user=actor(request);const id=z.string().uuid().parse((request.params as {id:string}).id);owned(id,user);store.db.prepare('DELETE FROM playlists WHERE id=?').run(id);return {ok:true};
  });
}
