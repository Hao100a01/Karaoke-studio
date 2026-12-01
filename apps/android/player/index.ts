import {PlaybackDriver} from '../../../packages/shared/src/playback-driver';
import type {PlayerState,PlayerStatus} from '../../../packages/protocol/src/index';
import type {PlaybackApi} from '../../../packages/shared/src/playback-driver';
interface Player extends PlaybackApi {getCurrentTime():number;getDuration():number;getPlayerState():number;getVideoData():{video_id?:string}}
declare global {interface Window {YT?:{Player:new(id:string,config:unknown)=>Player};onYouTubeIframeAPIReady?:()=>void}}
const status=document.querySelector<HTMLParagraphElement>('#status')!;
const play=document.querySelector<HTMLButtonElement>('#play')!;
const driver=new PlaybackDriver();
let token='',player:Player|undefined,ready=false,busy=false,apiLoading=false,apiReady=false;
let latest:PlayerState|undefined;
const request=async(path:string,body?:unknown)=>{
  const controller=new AbortController();const deadline=setTimeout(()=>controller.abort(),7000);
  try {
    const r=await fetch(`/api/v1${path}`,{method:body?'POST':'GET',headers:{Authorization:`Bearer ${token}`,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:controller.signal});
    if(!r.ok)throw new Error('Mất kết nối với TV Host.');return await r.json();
  } finally {clearTimeout(deadline);}
};
async function report(state:PlayerStatus,error?:string){
  if(!player||!driver.current)return;
  const item=driver.current;
  await request('/player/report',{state,videoId:item.videoId,queueItemId:item.id,positionSeconds:Math.max(0,player.getCurrentTime()||0),durationSeconds:Math.max(0,player.getDuration()||0),...(error?{error}:{})}).catch(()=>{});
}
play.disabled=true;
play.addEventListener('click',()=>{if(driver.current)player?.playVideo();});
function createPlayer(state:PlayerState){
  if(player||!state.current||!apiReady||!/^[A-Za-z0-9_-]{11}$/.test(state.current.videoId))return;
  // Never construct an empty /embed/ player: Android WebView can emit error 2
  // before any song is selected. Use the actual selected ID, not a placeholder.
  player=new window.YT!.Player('youtube-player',{videoId:state.current.videoId,width:'100%',height:'100%',playerVars:{origin:location.origin,playsinline:1,controls:1,autoplay:0},events:{
    onReady:()=>{ready=true;if(latest)driver.apply(latest,player!);status.textContent='Trình phát sẵn sàng.';},
    onStateChange:(e:{data:number})=>{
      if(!player)return;const observed=driver.observe(e.data,player.getPlayerState(),player.getVideoData().video_id??'');
      if(observed){status.textContent=observed.state;void report(observed.state);}
    },
    onError:(e:{data:number})=>{if(!driver.current)return;status.textContent=`YouTube không phát được video (mã ${e.data}). Có thể chọn Bài tiếp theo trên điện thoại.`;void report('ERROR',`YouTube ${e.data}`);},
    onAutoplayBlocked:()=>{status.textContent='YouTube yêu cầu thao tác: nhấn Cho phép phát video.';void report('PAUSED');},
  }});
}
window.onYouTubeIframeAPIReady=()=>{apiReady=true;if(latest)createPlayer(latest);};
function ensurePlayer(state:PlayerState){
  latest=state;
  if(!state.current){
    play.disabled=true;
    if(ready&&player)driver.apply(state,player);
    status.textContent='Phòng chưa có bài đang phát. Chọn bài trên điện thoại rồi nhấn Phát.';
    return;
  }
  if(!/^[A-Za-z0-9_-]{11}$/.test(state.current.videoId)){
    play.disabled=true;status.textContent='Video ID không hợp lệ. Hãy xóa bài này và chọn lại trên điện thoại.';return;
  }
  play.disabled=!ready;
  if(apiReady){createPlayer(state);if(ready&&player){play.disabled=false;driver.apply(state,player);}return;}
  if(apiLoading)return;
  apiLoading=true;status.textContent='Đang tải trình phát YouTube…';
  const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';script.onerror=()=>{status.textContent='Không tải được YouTube. Kiểm tra Internet của TV Box.';};document.head.append(script);
  setTimeout(()=>{if(!ready&&latest?.current)status.textContent='YouTube chưa sẵn sàng. Kiểm tra Internet và Android System WebView.';},20000);
}
async function start(){
  const r=await fetch('/player/bootstrap');if(!r.ok)throw new Error('Không khởi tạo được player.');token=(await r.json()).token;
  const sync=async()=>{
    if(busy)return;busy=true;
    try{const state=await request('/state');ensurePlayer(state.player as PlayerState);if(driver.canReportProgress)await report('PLAYING');}
    catch{status.textContent='Mất kết nối với TV Host. Đang thử lại…';}finally{busy=false;}
  };
  await sync();setInterval(()=>void sync(),1000);
}
void start().catch(e=>{status.textContent=e.message;});
