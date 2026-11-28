import {BrowserWindow,WebContentsView} from 'electron';
import {parseYouTubeVideoId} from '../../../packages/shared/src/youtube-url';

export function allowedYouTubePage(value:string):boolean{
  try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&['www.youtube.com','youtube.com','m.youtube.com','youtu.be','consent.youtube.com'].includes(url.hostname);}catch{return false;}
}

/** User-driven official YouTube browsing. No DOM extraction or script injection. */
export class YouTubeBrowser {
  window:BrowserWindow|null=null;
  private view:WebContentsView|null=null;
  private failure='';
  private phase='idle';
  private adding=false;
  private resultsUrl='';
  constructor(private readonly origin:string,private readonly preload:string,private readonly addVideo:(videoId:string)=>Promise<void>){}

  private async choose(url:string){
    if(!allowedYouTubePage(url)||this.adding)return;
    let id:string;try{id=parseYouTubeVideoId(url);}catch{return;}
    const picker=this.window;
    this.adding=true;this.failure='';this.phase='adding';this.view?.setVisible(false);
    void this.view?.webContents.loadURL('about:blank').catch(()=>{});
    try{await this.addVideo(id);if(picker&&!picker.isDestroyed())picker.close();}
    catch(error){
      if(this.view&&!this.view.webContents.isDestroyed())await this.view.webContents.loadURL(this.resultsUrl).catch(()=>{});
      this.failure=(error as Error).message;this.phase='ready';this.view?.setVisible(true);
    }
    finally{this.adding=false;}
  }

  async open(query:string){
    if(!this.window||this.window.isDestroyed()){
      const win=new BrowserWindow({width:1320,height:940,minWidth:900,minHeight:650,title:'ATFUTA • Chọn bài trên YouTube',backgroundColor:'#09090f',webPreferences:{preload:this.preload,nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true}});
      this.window=win;
      win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
      win.webContents.on('will-navigate',(event,url)=>{if(new URL(url).origin!==this.origin)event.preventDefault();});
      void win.loadURL(`${this.origin}/?view=search`);
      const view=new WebContentsView({webPreferences:{partition:'persist:atfuta-youtube-browser',nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,autoplayPolicy:'user-gesture-required'}});
      this.view=view;
      view.webContents.setAudioMuted(true);
      view.webContents.session.setPermissionRequestHandler((_contents,_permission,callback)=>callback(false));
      view.webContents.session.setPermissionCheckHandler(()=>false);
      const guard=(event:Electron.Event,url:string)=>{if(!allowedYouTubePage(url)){event.preventDefault();this.failure='Chỉ hỗ trợ trang YouTube chính thức trong cửa sổ chọn bài.';return;}try{parseYouTubeVideoId(url);event.preventDefault();void this.choose(url);}catch{/* Results and consent pages may navigate. */}};
      view.webContents.on('will-navigate',guard);
      view.webContents.on('will-redirect',guard);
      view.webContents.setWindowOpenHandler(({url})=>{void this.choose(url);return {action:'deny'};});
      view.webContents.on('did-navigate-in-page',(_event,url,isMainFrame)=>{if(isMainFrame){try{parseYouTubeVideoId(url);view.webContents.stop();void this.choose(url);}catch{/* Not a selected video. */}}});
      view.webContents.on('media-started-playing',()=>view.webContents.setAudioMuted(true));
      view.webContents.on('did-fail-load',(_event,code,_description,_url,mainFrame)=>{if(mainFrame&&code!==-3)this.failure='Không tải được YouTube. Kiểm tra Internet rồi tìm lại.';});
      view.webContents.on('did-finish-load',()=>{this.failure='';});
      view.webContents.on('did-start-loading',()=>{if(!this.adding)this.phase='loading';});
      view.webContents.on('did-finish-load',()=>{if(!this.adding)this.phase='ready';});
      view.webContents.on('render-process-gone',(_event,details)=>{this.phase='failed';this.failure=`YouTube không khởi động được (${details.reason}). Hãy đóng cửa sổ và tìm lại.`;});
      win.contentView.addChildView(view);
      const resize=()=>{const [width,height]=win.getContentSize();view.setBounds({x:0,y:180,width,height:Math.max(200,height-180)});};
      win.on('resize',resize);resize();
      win.on('closed',()=>{if(!view.webContents.isDestroyed())view.webContents.close();this.window=null;this.view=null;});
    }
    const url=new URL('https://www.youtube.com/results');
    url.searchParams.set('search_query',/karaoke/i.test(query)?query:`${query} karaoke`);
    this.resultsUrl=url.href;
    this.failure='';
    this.window.show();this.window.focus();
    await this.view!.webContents.loadURL(url.href).catch(error=>{this.phase='failed';this.failure=`Không mở được YouTube (${error.code??'network'}). Kiểm tra Internet và thử lại.`;});
  }

  selection(){
    if(!this.view||this.view.webContents.isDestroyed())return {videoId:null,title:'',url:'',error:'Chưa mở cửa sổ chọn bài.'};
    const contents=this.view.webContents;const url=contents.getURL();
    let videoId:string|null=null;
    if(allowedYouTubePage(url))try{videoId=parseYouTubeVideoId(url);}catch{/* Search/playlist pages are not selected videos. */}
    const title=contents.getTitle().replace(/\s*[-–—]\s*YouTube\s*$/i,'').trim().slice(0,300);
    return {videoId,title:videoId?title:'',url,error:this.failure,muted:contents.isAudioMuted(),phase:this.phase,loading:contents.isLoading(),adding:this.adding};
  }
}
