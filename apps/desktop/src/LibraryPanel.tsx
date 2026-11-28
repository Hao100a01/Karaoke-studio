import {useEffect,useState} from 'react';
import type {Song} from '../../../packages/protocol/src/index';
import {parseYouTubeVideoId} from '../../../packages/shared/src/youtube-url';
type Request=<T=unknown>(path:string,method?:string,body?:unknown)=>Promise<T>;
type Playlist={id:string;name:string;items:Song[]};
type Session={id:string;name:string;started_at:string;ended_at:string|null};
export function LibraryPanel({request,mutate,notify}:{request:Request;mutate:(path:string,body?:Record<string,unknown>,method?:string)=>Promise<void>;notify:(message:string)=>void}){
  const [favorites,setFavorites]=useState<Song[]>([]);
  const [history,setHistory]=useState<Song[]>([]);
  const [playlists,setPlaylists]=useState<Playlist[]>([]);
  const [sessions,setSessions]=useState<Session[]>([]);
  const [mode,setMode]=useState('standard');
  const [favoriteUrl,setFavoriteUrl]=useState('');
  const [playlistName,setPlaylistName]=useState('');
  const [playlistVideos,setPlaylistVideos]=useState('');
  const [sessionName,setSessionName]=useState('');
  const [busy,setBusy]=useState(false);
  async function load(){
    const [fav,played,lists,party,queueMode]=await Promise.all([
      request<{items:Song[]}>('/favorites'),request<{items:Song[]}>('/history'),
      request<{items:Playlist[]}>('/playlists'),request<{items:Session[]}>('/sessions'),request<{mode:string}>('/queue/mode'),
    ]);
    setFavorites(fav.items);setHistory(played.items);setPlaylists(lists.items);setSessions(party.items);setMode(queueMode.mode);
  }
  async function run(action:()=>Promise<unknown>){setBusy(true);try{await action();await load();notify('Đã cập nhật thư viện.');}catch(error){notify((error as Error).message);}finally{setBusy(false);}}
  useEffect(()=>{void load().catch(error=>notify(error.message));},[]);
  const add=(id:string)=>run(()=>mutate('/queue',{videoId:id}));
  const songList=(songs:Song[])=>songs.length?songs.map((song,index)=><article className="song" key={`${song.videoId}-${index}`}><div><h3>{song.title}</h3><p>{song.channel||'Metadata chưa xác minh'}</p></div><button disabled={busy} onClick={()=>void add(song.videoId)}>Thêm vào hàng chờ</button></article>):<p className="muted">Chưa có bài hát.</p>;
  return <>
    <section className="panel"><h2>Bài hát yêu thích</h2>
      <form aria-label="Lưu yêu thích" method="post" action="/api/v1/favorites" onSubmit={event=>{event.preventDefault();void run(()=>request('/favorites','POST',{videoId:parseYouTubeVideoId(favoriteUrl)}));}}>
        <label htmlFor="favorite-url">URL YouTube hoặc Video ID</label><div className="row"><input id="favorite-url" name="video" required maxLength={2048} value={favoriteUrl} onChange={e=>setFavoriteUrl(e.target.value)}/><button disabled={busy} type="submit">Lưu yêu thích</button></div>
      </form>
      {favorites.map(song=><article className="song" key={song.videoId}><div><h3>{song.title}</h3><p>{song.channel||'Metadata chưa xác minh'}</p></div><button disabled={busy} onClick={()=>void add(song.videoId)}>Thêm bài</button><button disabled={busy} onClick={()=>void run(()=>request(`/favorites/${song.videoId}`,'DELETE'))}>Bỏ yêu thích</button></article>)}
    </section>
    <section className="panel"><h2>Playlist cá nhân</h2>
      <form aria-label="Tạo playlist" method="post" action="/api/v1/playlists" onSubmit={event=>{event.preventDefault();void run(async()=>{
        const ids=playlistVideos.split(/[\n,]+/).map(x=>x.trim()).filter(Boolean).map(parseYouTubeVideoId);
        const list=await request<Playlist>('/playlists','POST',{name:playlistName});
        if(ids.length)await request(`/playlists/${list.id}`,'PUT',{videoIds:ids});
        setPlaylistName('');setPlaylistVideos('');
      });}}>
        <label htmlFor="playlist-name">Tên playlist</label><input id="playlist-name" name="name" required maxLength={100} value={playlistName} onChange={e=>setPlaylistName(e.target.value)}/>
        <label htmlFor="playlist-videos">Liên kết video · mỗi dòng một bài hoặc ngăn cách bằng dấu phẩy</label><textarea id="playlist-videos" name="videos" rows={3} value={playlistVideos} onChange={e=>setPlaylistVideos(e.target.value)}/>
        <button disabled={busy} type="submit">Tạo playlist</button>
      </form>
      {playlists.map(list=><details key={list.id}><summary>{list.name} · {list.items.length} bài</summary>{songList(list.items)}<div className="row"><button disabled={busy||!list.items.length} onClick={()=>void run(()=>mutate('/queue/batch',{videoIds:list.items.slice(0,50).map(song=>song.videoId)}))}>Thêm tối đa 50 bài</button><button disabled={busy} onClick={()=>void run(()=>request(`/playlists/${list.id}`,'DELETE'))}>Xóa playlist</button></div></details>)}
    </section>
    <section className="panel"><h2>Party Session</h2><form aria-label="Tạo phiên karaoke" method="post" action="/api/v1/sessions" onSubmit={event=>{event.preventDefault();void run(()=>request('/sessions','POST',{name:sessionName}));}}><label htmlFor="session-name">Tên buổi karaoke</label><div className="row"><input id="session-name" name="name" required maxLength={100} value={sessionName} onChange={e=>setSessionName(e.target.value)}/><button disabled={busy} type="submit">Bắt đầu phiên</button></div></form>
      {sessions.map(party=><article className="song" key={party.id}><div><h3>{party.name}</h3><p>{party.ended_at?'Đã kết thúc':'Đang diễn ra'} · {new Date(party.started_at).toLocaleString('vi-VN')}</p></div>{!party.ended_at&&<button disabled={busy} onClick={()=>void run(()=>request('/sessions/end','POST',{}))}>Kết thúc phiên</button>}</article>)}
      <form aria-label="Chế độ hàng chờ" action="/api/v1/queue/mode" method="post" onSubmit={event=>{event.preventDefault();void run(()=>mutate('/queue/mode',{mode}));}}><fieldset><legend>Chế độ hàng chờ</legend><div className="row"><input id="standard-mode" name="mode" type="radio" value="standard" checked={mode==='standard'} onChange={()=>setMode('standard')}/><label htmlFor="standard-mode">Theo thứ tự thêm</label><input id="fair-mode" name="mode" type="radio" value="fair" checked={mode==='fair'} onChange={()=>setMode('fair')}/><label htmlFor="fair-mode">Luân phiên người hát</label></div></fieldset><button disabled={busy} type="submit">Áp dụng chế độ</button></form>
    </section>
    <section className="panel"><h2>Lịch sử đã hát</h2>{songList(history)}</section>
  </>;
}
