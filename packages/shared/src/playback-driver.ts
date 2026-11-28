import type {PlayerState,PlayerStatus,QueueItem} from '../../protocol/src/index';
export interface PlaybackApi {
  cueVideoById:(video:{videoId:string;startSeconds:number})=>void;
  loadVideoById:(id:string)=>void;
  playVideo:()=>void;pauseVideo:()=>void;stopVideo:()=>void;
  seekTo:(seconds:number,allow:boolean)=>void;setVolume:(volume:number)=>void;
  mute:()=>void;unMute:()=>void;
}
export class PlaybackDriver {
  current:QueueItem|null=null;
  private commandId='';
  private desired:PlayerState['desiredState']='IDLE';
  private waitingForTransition=false;
  private endedArmed=false;
  canReportProgress=false;

  apply(state:PlayerState,api:PlaybackApi){
    this.desired=state.desiredState;
    if(!state.current){
      if(this.current)api.stopVideo();
      this.current=null;this.endedArmed=false;this.canReportProgress=false;return;
    }
    const changed=this.current?.id!==state.current.id;
    if(!changed&&this.commandId===state.commandId)return;
    this.commandId=state.commandId;this.current=state.current;
    const load=()=>{
      this.endedArmed=false;this.canReportProgress=false;this.waitingForTransition=true;
      api.setVolume(state.volume);state.muted?api.mute():api.unMute();
      if(state.desiredState==='PLAYING')api.loadVideoById(state.current!.videoId);
      else {api.pauseVideo();api.cueVideoById({videoId:state.current!.videoId,startSeconds:state.requestedPositionSeconds??state.positionSeconds});}
    };
    if(changed){load();return;}
    switch(state.commandAction){
      case 'LOAD':load();break;
      case 'PLAY':api.playVideo();break;
      case 'PAUSE':this.endedArmed=false;api.pauseVideo();break;
      case 'STOP':this.endedArmed=false;this.canReportProgress=false;api.stopVideo();break;
      case 'REPLAY':this.endedArmed=false;api.seekTo(0,true);api.playVideo();break;
      case 'SEEK':api.seekTo(state.requestedPositionSeconds??0,true);break;
      case 'VOLUME':api.setVolume(state.volume);break;
      case 'MUTE':state.muted?api.mute():api.unMute();break;
    }
  }

  observe(code:number,actualState:number,videoId:string):{state:PlayerStatus;item:QueueItem}|null{
    if(!this.current||videoId!==this.current.videoId||code!==actualState)return null;
    // A callback queued by the previous video cannot advance the new queue item.
    if(this.waitingForTransition){
      if(![-1,3,5].includes(code))return null;
      this.waitingForTransition=false;
    }
    if(code===0){
      if(!this.endedArmed)return this.desired==='STOPPED'?{state:'IDLE',item:this.current}:null;
      this.endedArmed=false;this.canReportProgress=false;
    }
    if(code===1){this.endedArmed=true;this.canReportProgress=true;}
    if(code===2||code===5){this.canReportProgress=false;this.endedArmed=false;}
    const states:Record<number,PlayerStatus>={'-1':this.desired==='STOPPED'?'IDLE':'LOADING',0:'ENDED',1:'PLAYING',2:'PAUSED',3:'BUFFERING',5:'PAUSED'};
    return states[code]?{state:states[code],item:this.current}:null;
  }
}
