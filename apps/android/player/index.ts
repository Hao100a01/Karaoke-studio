import {PlaybackDriver} from '../../../packages/shared/src/playback-driver';
import type {PlayerState,PlayerStatus} from '../../../packages/protocol/src/index';
import type {PlaybackApi} from '../../../packages/shared/src/playback-driver';
interface Player extends PlaybackApi {getCurrentTime():number;getDuration():number;getPlayerState():number;getVideoData():{video_id?:string}}
declare global {interface Window {YT?:{Player:new(id:string,config:unknown)=>Player};onYouTubeIframeAPIReady?:()=>void}}
const status=document.querySelector<HTMLParagraphElement>('#status')!;
const play=document.querySelector<HTMLButtonElement>('#play')!;
const driver=new PlaybackDriver();
let token='',player:Player|undefined,ready=false,busy=false;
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
play.addEventListener('click',()=>{player?.playVideo();});
window.onYouTubeIframeAPIReady=()=>{
  player=new window.YT!.Player('youtube-player',{width:'100%',height:'100%',playerVars:{origin:location.origin,playsinline:1,controls:1,autoplay:0},events:{
    onReady:()=>{ready=true;status.textContent='Chọn bài bằng điện thoại. Nhấn Phát để bắt đầu.';},
    onStateChange:(e:{data:number})=>{
      if(!player)return;const observed=driver.observe(e.data,player.getPlayerState(),player.getVideoData().video_id??'');
      if(observed){status.textContent=observed.state;void report(observed.state);}
    },
    onError:(e:{data:number})=>{status.textContent=`YouTube không phát được video (mã ${e.data}). Có thể chọn Bài tiếp theo trên điện thoại.`;void report('ERROR',`YouTube ${e.data}`);},
    onAutoplayBlocked:()=>{status.textContent='YouTube yêu cầu thao tác: nhấn Cho phép phát video.';void report('PAUSED');},
  }});
};
async function start(){
  const r=await fetch('/player/bootstrap');if(!r.ok)throw new Error('Không khởi tạo được player.');token=(await r.json()).token;
  const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';script.onerror=()=>{status.textContent='Không tải được YouTube. Kiểm tra Internet của TV Box.';};document.head.append(script);
  setTimeout(()=>{if(!ready)status.textContent='YouTube chưa sẵn sàng. Kiểm tra Internet và Android System WebView.';},20000);
  setInterval(async()=>{
    if(!ready||!player||busy)return;busy=true;
    try{const state=await request('/state');driver.apply(state.player as PlayerState,player);if(driver.canReportProgress)await report('PLAYING');}
    catch{status.textContent='Mất kết nối với TV Host. Đang thử lại…';}finally{busy=false;}
  },1000);
}
void start().catch(e=>{status.textContent=e.message;});
