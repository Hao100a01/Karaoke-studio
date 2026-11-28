import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { io } from 'socket.io-client';
import QRCode from 'qrcode';
import { create } from 'zustand';
import { Mic2, Search, ListMusic, MonitorPlay, Play, Pause, SkipForward, RotateCcw, Trash2, Plus, Wifi, Settings, ShieldCheck } from 'lucide-react';
import type { ServerState, Song, PlayerStatus, QueueItem } from '../../../packages/backend/src/index';
import './styles.css';
import './supplement.css';
import {parseYouTubeVideoId} from '../../../packages/shared/src/youtube-url';
import {LibraryPanel} from './LibraryPanel';
import {PlaybackDriver} from '../../../packages/shared/src/playback-driver';
import {DevicePanel} from './DevicePanel';

type Bootstrap = { baseUrl:string;token:string;configured:boolean;version:string;addresses:string[];displays:{id:number;label:string;primary:boolean}[] };
declare global { interface Window { atfuta:{bootstrap:()=>Promise<Bootstrap>;saveApiKey:(key:string)=>Promise<{configured:boolean}>;openDisplay:(id?:number)=>Promise<boolean>;searchYouTube:(query:string)=>Promise<boolean>;backup:()=>Promise<{saved:boolean}>;restore:()=>Promise<{restored:boolean}>;diagnostics:(entry:{type:string;detail?:string})=>Promise<void>}; YT?:{Player:new(element:string,config:unknown)=>YTPlayer};onYouTubeIframeAPIReady?:()=>void } }
interface YTPlayer { cueVideoById:(id:string|{videoId:string;startSeconds:number})=>void;loadVideoById:(id:string)=>void;playVideo:()=>void;pauseVideo:()=>void;stopVideo:()=>void;seekTo:(seconds:number,allow:boolean)=>void;setVolume:(n:number)=>void;mute:()=>void;unMute:()=>void;getCurrentTime:()=>number;getDuration:()=>number;getVideoData:()=>{video_id?:string};getPlayerState:()=>number;destroy:()=>void }
const useRoom = create<{snapshot:ServerState|null;connected:boolean;update:(snapshot:ServerState)=>void;setConnected:(connected:boolean)=>void}>(set=>({snapshot:null,connected:false,update:snapshot=>set(current=>{const previous=current.snapshot;if(previous&&(snapshot.revision<previous.revision||(snapshot.stateVersion!==undefined&&previous.stateVersion!==undefined&&snapshot.stateVersion<previous.stateVersion)))return current;return {snapshot};}),setConnected:connected=>set({connected})}));
let bootstrap:Bootstrap;
async function api<T=unknown>(path:string,method='GET',body?:unknown):Promise<T> {
  const response=await fetch(`${bootstrap.baseUrl}/api/v1${path}`,{method,headers:{Authorization:`Bearer ${bootstrap.token}`,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  const data=await response.json();
  if(!response.ok) throw new Error(data.message??`Lỗi HTTP ${response.status}`);
  return data as T;
}
const time=(seconds:number)=>`${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}`;
async function mutation(path:string,body:Record<string,unknown>={},method='POST') {
  const snapshot=await api<ServerState>('/state');
  await api(path,method,{...body,revision:snapshot.revision,idempotencyKey:crypto.randomUUID()});
  useRoom.getState().update(await api<ServerState>('/state'));
}

function Control() {
  const {snapshot,connected}=useRoom();
  const [notice,setNotice]=useState(''); const [busy,setBusy]=useState(false);
  const [query,setQuery]=useState(''); const [items,setItems]=useState<Song[]>([]); const [nextPage,setNextPage]=useState<string>();
  const [direct,setDirect]=useState(''); const [key,setKey]=useState(''); const [configured,setConfigured]=useState(bootstrap.configured);
  const [qr,setQr]=useState(''); const [pairing,setPairing]=useState(''); const [expires,setExpires]=useState<number>();
  const [address,setAddress]=useState(bootstrap.addresses[0]??''); const [displayId,setDisplayId]=useState(bootstrap.displays.find(d=>!d.primary)?.id??bootstrap.displays[0]?.id);
  const [tab,setTab]=useState<'songs'|'settings'|'library'>('songs'); const clearDialog=useRef<HTMLDialogElement>(null);
  async function run(action:()=>Promise<unknown>,success='') {setBusy(true);setNotice('');try{await action();setNotice(success);}catch(error){setNotice((error as Error).message);}finally{setBusy(false);}}
  async function search(page?:string) {const result=await api<{items:Song[];nextPageToken?:string}>(`/songs/search?q=${encodeURIComponent(query)}${page?`&pageToken=${encodeURIComponent(page)}`:''}`);setItems(page?[...items,...result.items]:result.items);setNextPage(result.nextPageToken);}
  async function pair() {
    const result=await api<{pairingToken:string;expiresAt:number}>('/auth/pairing','POST',{});
    setPairing(result.pairingToken);setExpires(result.expiresAt);
    setQr(await QRCode.toDataURL(JSON.stringify({url:address,pairingToken:result.pairingToken}),{width:240,margin:2}));
  }
  const player=snapshot?.player;
  return <div className="studio">
    <aside className="sidebar"><a className="brand" href="#main"><span className="brand-icon"><Mic2 size={25}/></span><span>ATFUTA<small>KARAOKE STUDIO</small></span></a><nav aria-label="Điều hướng"><button className={tab==='songs'?'active':''} onClick={()=>setTab('songs')}><ListMusic size={20}/>Phòng karaoke</button><button className={tab==='library'?'active':''} onClick={()=>setTab('library')}><ListMusic size={20}/>Thư viện & phiên</button><button className={tab==='settings'?'active':''} onClick={()=>setTab('settings')}><Settings size={20}/>Kết nối & cài đặt</button></nav><div className="sidebar-foot"><ShieldCheck size={20}/><span>Bản phát triển {bootstrap.version}<small>Bản kiểm chứng · chưa phát hành 1.0</small></span></div></aside>
    <main id="main"><header><div><p className="eyebrow">YOUR MUSIC. YOUR PARTY. YOUR KARAOKE.</p><h1>{tab==='songs'?'Sân khấu của bạn':tab==='library'?'Bộ sưu tập của bạn':'Sẵn sàng kết nối'}</h1></div><span className={`connection ${connected?'online':''}`}><Wifi size={16}/>{connected?'Local Server đã kết nối':'Đang kết nối lại…'}</span></header>
      <p role="status" aria-live="polite" className={`notice ${notice?'visible':''}`}>{notice||' '}</p>
      {tab==='songs'?<>
      <section className="now-playing panel"><div><p className="eyebrow">ĐANG PHÁT · {player?.state??'IDLE'}</p><h2>{player?.current?.title??'Một bài hát. Một khoảnh khắc.'}</h2><p>{player?.current?`Người chọn: ${player.current.requestedBy}`:'Thêm bài vào hàng chờ và mở màn hình karaoke để bắt đầu.'}</p><div className="row"><button className="primary" disabled={busy} onClick={()=>run(()=>window.atfuta.openDisplay(displayId))}><MonitorPlay size={18}/>Mở màn hình karaoke</button><span className="muted">Chỉ một trình phát YouTube</span></div></div><div className="stage-mark" aria-hidden="true"><Mic2 size={64}/></div></section>
      <section className="panel"><h2>Tìm bài trên YouTube</h2><search><form aria-label="Tìm bài" action="/api/v1/songs/search" method="get" onSubmit={e=>{e.preventDefault();void run(()=>configured?search():window.atfuta.searchYouTube(query));}}><label htmlFor="song-search">Tên bài hát hoặc ca sĩ</label><div className="row"><input id="song-search" name="q" type="search" required maxLength={150} autoCapitalize="none" autoCorrect="off" spellCheck={false} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Tìm một bài karaoke…"/><button className="primary" disabled={busy} type="submit"><Search size={18}/>{configured?'Tìm trong ứng dụng':'Tìm trên YouTube'}</button></div><p className="hint">{configured?'Tìm kiếm qua YouTube Data API chính thức. Tự thêm từ khóa karaoke.':'Không cần API Key: mở YouTube trong trình duyệt, chọn bài rồi dán liên kết bên dưới.'}</p></form></search>
      <div className="results">{items.map(song=><article className="song" key={song.videoId}><img src={song.thumbnail} alt="" width={128} height={72} loading="lazy"/><div><h3>{song.title}</h3><p>{song.channel} · {time(song.durationSeconds)}</p></div><button aria-label={`Thêm ${song.title}`} disabled={busy} onClick={()=>run(()=>mutation('/queue',{videoId:song.videoId}), 'Đã thêm bài vào hàng chờ.')}><Plus size={20}/></button></article>)}</div>{nextPage&&<button disabled={busy} onClick={()=>run(()=>search(nextPage))}>Xem thêm kết quả</button>}
      <details open><summary>Thêm bài từ liên kết YouTube · không cần API Key</summary><form action="/api/v1/queue" method="post" aria-label="Thêm từ liên kết" onSubmit={e=>{e.preventDefault();void run(()=>mutation('/queue',{videoId:parseYouTubeVideoId(direct)}), 'Đã thêm bài vào hàng chờ.');}}><label htmlFor="direct-id">URL YouTube hoặc Video ID</label><div className="row"><input id="direct-id" name="videoUrl" required maxLength={2048} spellCheck={false} autoCapitalize="none" autoCorrect="off" value={direct} onChange={e=>setDirect(e.target.value)} aria-describedby="id-help" placeholder="https://www.youtube.com/watch?v=…"/><button type="submit" disabled={busy}>Thêm video</button></div><p id="id-help" className="hint">Nhận liên kết youtube.com, youtu.be hoặc ID 11 ký tự. Khi chưa có API Key, tên bài và thời lượng chưa được xác minh; YouTube quyết định quyền phát.</p></form></details></section>
      </>:tab==='library'?<LibraryPanel request={api} mutate={mutation} notify={setNotice}/>:<>
      <section className="panel"><h2>YouTube API</h2><form aria-label="Cấu hình YouTube" action="#" method="post" onSubmit={e=>{e.preventDefault();void run(async()=>{const result=await window.atfuta.saveApiKey(key);setConfigured(result.configured);setKey('');},'Đã lưu API Key bằng mã hóa Windows.');}}><label htmlFor="api-key">YouTube Data API Key</label><p id="key-help" className="hint">Khóa chỉ lưu trên máy chủ. Hiện tại: {configured?'đã cấu hình':'chưa cấu hình'}.</p><div className="row"><input id="api-key" name="apiKey" type="password" required pattern="[A-Za-z0-9_\-]+" maxLength={256} autoComplete="off" spellCheck={false} aria-describedby="key-help" value={key} onChange={e=>setKey(e.target.value)}/><button type="submit" disabled={busy}>Lưu khóa</button></div></form></section>
      <section className="panel"><h2>Màn hình phát</h2><label htmlFor="display">Xuất video tới màn hình</label><div className="row"><select id="display" value={displayId} onChange={e=>setDisplayId(Number(e.target.value))}>{bootstrap.displays.map(d=><option key={d.id} value={d.id}>{d.label}{d.primary?' · màn hình chính':''}</option>)}</select><button disabled={busy} onClick={()=>run(()=>window.atfuta.openDisplay(displayId))}>Mở màn hình</button></div></section>
      <section className="panel"><h2>Sao lưu & khôi phục</h2><p className="hint">Backup hàng chờ, thư viện và lịch sử. Không bao gồm API Key hoặc token thiết bị.</p><div className="row"><button disabled={busy} onClick={()=>run(async()=>{const result=await window.atfuta.backup();if(result.saved)setNotice('Đã lưu backup.');})}>Lưu backup</button><button disabled={busy} onClick={()=>run(async()=>{const result=await window.atfuta.restore();if(result.restored)setNotice('Đã khôi phục; video chờ bạn cho phép phát.');})}>Khôi phục từ tệp</button></div></section>
      <section className="panel"><h2>Điện thoại tham gia</h2><p className="hint">Máy tính và điện thoại cần cùng Wi-Fi tin cậy. HTTP LAN chưa mã hóa.</p><label htmlFor="network">Địa chỉ LAN của máy tính</label><select id="network" value={address} onChange={e=>{setAddress(e.target.value);setQr('');setPairing('');}}>{bootstrap.addresses.map(url=><option key={url}>{url}</option>)}</select><div className="row"><button disabled={busy||!address} onClick={()=>run(pair)}>Tạo mã QR dùng một lần</button>{expires&&<span className="hint">Hết hạn lúc {new Date(expires).toLocaleTimeString('vi-VN')}</span>}</div>{qr&&<div className="pairing"><img src={qr} width={240} height={240} alt="QR kết nối ứng dụng Android với máy chủ"/><div><p>{address}</p><label htmlFor="pair-code">Pairing token cho nhập thủ công</label><input id="pair-code" readOnly value={pairing}/><p className="hint">Mỗi mã dành cho một thiết bị và có hiệu lực hai phút.</p></div></div>}</section>
      <DevicePanel devices={snapshot?.devices??[]} busy={busy} request={api} run={run}/>
      </>}
    </main>
    <aside className="queue panel"><div className="section-heading"><h2>Danh sách chờ <span>{snapshot?.queue.length??0}</span></h2><button aria-label="Xóa danh sách chờ" disabled={!snapshot?.queue.length||busy} onClick={()=>clearDialog.current?.showModal()}><Trash2 size={18}/></button></div><p className="hint">Thứ tự được xác nhận bởi máy chủ</p>{snapshot?.queue.length?<ol>{snapshot.queue.map((item,index)=><li key={item.id}><span className="queue-index">{String(index+1).padStart(2,'0')}</span><div><h3>{item.title}</h3><p>{item.requestedBy} · {time(item.durationSeconds)}</p><div className="row"><button className="small" disabled={busy||index===0} onClick={()=>run(()=>mutation('/queue/reorder',{ids:[item.id,...snapshot.queue.filter(x=>x.id!==item.id).map(x=>x.id)]}))}>Ưu tiên</button><button className="small" disabled={busy} aria-label={`Xóa ${item.title}`} onClick={()=>run(()=>mutation(`/queue/${item.id}`,{},'DELETE'))}>Xóa</button></div></div></li>)}</ol>:<div className="empty"><ListMusic size={40}/><h3>Sân khấu đang chờ bạn</h3><p>Bài hát được chọn sẽ xuất hiện ở đây.</p></div>}</aside>
    <footer className="transport"><div><strong>{player?.current?.title??'Chưa có bài đang phát'}</strong><small>{time(player?.positionSeconds??0)} / {time(player?.durationSeconds??0)}</small></div><div className="row"><button aria-label="Phát lại" disabled={busy||!player?.current} onClick={()=>run(()=>api('/player/replay','POST',{}))}><RotateCcw size={20}/></button><button className="primary" aria-label={player?.state==='PLAYING'?'Tạm dừng':'Phát'} disabled={busy} onClick={()=>run(()=>api(`/player/${player?.state==='PLAYING'?'pause':'play'}`,'POST',{}))}>{player?.state==='PLAYING'?<Pause size={22}/>:<Play size={22}/>}</button><button aria-label="Bài tiếp theo" disabled={busy} onClick={()=>run(()=>api('/player/next','POST',{}))}><SkipForward size={22}/></button></div><label className="volume">Âm lượng <input aria-label="Âm lượng" type="range" min={0} max={100} value={player?.volume??70} onChange={e=>void api('/player/volume','POST',{volume:Number(e.target.value)}).catch(error=>setNotice(error.message))}/></label></footer>
    <dialog ref={clearDialog}><h2>Xóa toàn bộ danh sách chờ?</h2><p>Các bài đang chờ sẽ bị xóa khỏi phiên karaoke.</p><div className="row"><button onClick={()=>clearDialog.current?.close()}>Giữ danh sách</button><button className="danger" onClick={()=>{clearDialog.current?.close();void run(()=>mutation('/queue/clear'));}}>Xóa danh sách</button></div></dialog>
  </div>;
}

function Display() {
  const {snapshot}=useRoom();const player=useRef<YTPlayer|null>(null);
  const driver=useRef(new PlaybackDriver());
  const [ready,setReady]=useState(false);const [message,setMessage]=useState('Đang tải YouTube IFrame API…');const [blocked,setBlocked]=useState(false);
  const report=async(state:PlayerStatus,error?:string,current=driver.current.current)=>{
    if(!current||!player.current) return;
    await api('/player/report','POST',{state,queueItemId:current.id,videoId:current.videoId,positionSeconds:Math.max(0,player.current.getCurrentTime()||0),durationSeconds:Math.max(0,player.current.getDuration()||0),...(error?{error}:{})}).catch(()=>{});
  };
  useEffect(()=>{
    const timeout=setTimeout(()=>{if(!player.current){setMessage('Không tải được YouTube API. Kiểm tra Internet rồi mở lại màn hình.');void window.atfuta.diagnostics({type:'api-timeout'});}},20000);
    window.onYouTubeIframeAPIReady=()=>{
      if(!window.YT) return;
      player.current=new window.YT.Player('youtube-player',{width:'100%',height:'100%',playerVars:{origin:location.origin,playsinline:1,controls:1,autoplay:0},events:{
        onReady:()=>{setReady(true);setMessage('Trình phát sẵn sàng. Chọn bài ở trung tâm điều khiển.');void window.atfuta.diagnostics({type:'ready',detail:location.origin});},
        onStateChange:(event:{data:number})=>{const yt=player.current;if(!yt)return;const observation=driver.current.observe(event.data,yt.getPlayerState(),yt.getVideoData().video_id??'');if(observation){setMessage(observation.state);if(observation.state==='PLAYING')setBlocked(false);void window.atfuta.diagnostics({type:'state',detail:observation.state});void report(observation.state,undefined,observation.item);}},
        onError:(event:{data:number})=>{const error=`YouTube error ${event.data}`;setMessage(`${error}. Video không phát được; kiểm tra quyền nhúng và nhận diện client.`);void window.atfuta.diagnostics({type:'error',detail:String(event.data)});void report('ERROR',error);},
        onAutoplayBlocked:()=>{setBlocked(true);setMessage('YouTube yêu cầu thao tác trực tiếp. Nhấn Phát video bên dưới.');void window.atfuta.diagnostics({type:'autoplay-blocked'});void report('PAUSED');},
      }});
    };
    const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';script.onerror=()=>{setMessage('Không tải được YouTube API. Kiểm tra Internet.');void window.atfuta.diagnostics({type:'script-error'});};document.head.append(script);
    const timer=setInterval(()=>{const yt=player.current;if(driver.current.canReportProgress&&yt?.getPlayerState()===1&&yt.getVideoData().video_id===driver.current.current?.videoId)void report('PLAYING');},2000);
    return ()=>{clearTimeout(timeout);clearInterval(timer);player.current?.destroy();script.remove();delete window.onYouTubeIframeAPIReady;};
  },[]);
  useEffect(()=>{
    const p=snapshot?.player;const yt=player.current;if(!ready||!p||!yt) return;
    driver.current.apply(p,yt);
  },[snapshot,ready]);
  return <main className="display-view"><header><a className="brand" href="#"><span className="brand-icon"><Mic2/></span><span>ATFUTA<small>YOUR MUSIC. YOUR PARTY. YOUR KARAOKE.</small></span></a><span>KIỂM CHỨNG YOUTUBE · PHASE 0</span></header><div className="player-frame"><div id="youtube-player"/></div><section className="display-info"><div><p className="eyebrow">{snapshot?.player.current?.requestedBy??'SÂN KHẤU CỦA BẠN'}</p><h1>{snapshot?.player.current?.title??'Sẵn sàng cho bài hát tiếp theo'}</h1><p role="status" data-testid="player-status">{message}</p></div><div className="row"><button disabled={!ready} className="primary" onClick={()=>{player.current?.playVideo();setBlocked(false);}}>{blocked?'Cho phép phát video':'Phát video'}</button><button onClick={()=>void api('/player/next','POST',{})}>Bài tiếp theo</button><button onClick={()=>document.fullscreenElement?void document.exitFullscreen():void document.documentElement.requestFullscreen()}>Toàn màn hình</button></div></section><p className="hint">Bài tiếp theo: {snapshot?.queue[0]?.title??'Chưa có bài trong danh sách'}</p></main>;
}

async function start() {
  // Electron's Chromium supports :user-invalid; mirror committed errors for assistive technology.
  const syncValidity=(event:Event)=>{
    const input=event.target;
    if(!(input instanceof HTMLInputElement))return;
    const invalid=event.type==='invalid'||input.matches(':user-invalid');
    input.setAttribute('aria-invalid',String(invalid));
  };
  document.addEventListener('invalid',syncValidity,true);
  document.addEventListener('blur',syncValidity,true);
  document.addEventListener('input',syncValidity,true);
  bootstrap=await window.atfuta.bootstrap();
  useRoom.getState().update(await api<ServerState>('/state'));
  const socket=io(bootstrap.baseUrl,{auth:{token:bootstrap.token},transports:['websocket'],reconnection:true});
  socket.on('connect',()=>{useRoom.getState().setConnected(true);socket.emit('state:resync');});socket.on('disconnect',()=>useRoom.getState().setConnected(false));
  for(const event of ['state:sync','queue:updated','player:state','device:updated'])socket.on(event,(envelope:{schemaVersion:number;data:ServerState})=>{if(envelope.schemaVersion===1)useRoom.getState().update(envelope.data);});
  createRoot(document.getElementById('root')!).render(new URLSearchParams(location.search).get('view')==='display'?<Display/>:<Control/>);
}
void start().catch(()=>{document.getElementById('root')!.textContent='Không kết nối được Local Server. Đóng ứng dụng và kiểm tra cổng 3210.';});
