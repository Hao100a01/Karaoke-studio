import type { Song } from '../../protocol/src/index.js';
export type { Song } from '../../protocol/src/index.js';
export interface YouTubeProvider {
  search(query: string, pageToken?: string): Promise<{items: Song[]; nextPageToken?: string}>;
  video(videoId: string): Promise<Song>;
}
export class ProviderError extends Error {
  constructor(readonly code: string, readonly status: number, message: string) { super(message); }
}
/** oEmbed resolves only a user-selected video; it is not a search or playback-availability API.
 * Primary references: https://oembed.com/ (section 5.1), https://oembed.com/providers.json (YouTube).
 */
export class YouTubeOEmbedProvider {
  private readonly cache=new Map<string,{expires:number;song:Song}>();
  constructor(private readonly request:typeof fetch=fetch){}
  async video(videoId:string):Promise<Song>{
    if(!/^[A-Za-z0-9_-]{11}$/.test(videoId))throw new ProviderError('INVALID_VIDEO_ID',400,'Video ID không hợp lệ.');
    const previous=this.cache.get(videoId);if(previous&&previous.expires>Date.now())return previous.song;
    const endpoint=new URL('https://www.youtube.com/oembed');endpoint.searchParams.set('url',`https://www.youtube.com/watch?v=${videoId}`);endpoint.searchParams.set('format','json');
    let response:Response;try{response=await this.request(endpoint,{signal:AbortSignal.timeout(4000),redirect:'error'});}catch{throw new ProviderError('METADATA_NETWORK',502,'Không lấy được thông tin video từ YouTube. Bạn vẫn có thể thêm liên kết để trình phát kiểm tra.');}
    if(!response.ok)throw new ProviderError('METADATA_UNAVAILABLE',422,'YouTube không cung cấp thông tin cho video này. Quyền phát chỉ được xác định bởi trình phát YouTube.');
    const contentLength=Number(response.headers.get('content-length')??'0');if(contentLength>65536)throw new ProviderError('METADATA_INVALID',502,'Thông tin video vượt giới hạn.');
    const raw=await response.text();if(raw.length>65536)throw new ProviderError('METADATA_INVALID',502,'Thông tin video vượt giới hạn.');
    let body:Record<string,unknown>;try{body=JSON.parse(raw) as Record<string,unknown>;}catch{throw new ProviderError('METADATA_INVALID',502,'Thông tin video không hợp lệ.');}
    if(!body||Array.isArray(body)||body.type!=='video'||typeof body.title!=='string'||!body.title.trim())throw new ProviderError('METADATA_INVALID',502,'YouTube chưa cung cấp tên video.');
    let thumbnail='';if(typeof body.thumbnail_url==='string'){try{const url=new URL(body.thumbnail_url);if(url.protocol==='https:'&&!url.username&&!url.password&&(url.hostname==='i.ytimg.com'||url.hostname.endsWith('.ytimg.com')))thumbnail=url.href;}catch{/* Ignore untrusted thumbnail URLs. */}}
    const song:Song={videoId,title:body.title.trim().slice(0,300),channel:typeof body.author_name==='string'?body.author_name.trim().slice(0,300):'',thumbnail,durationSeconds:0};
    if(this.cache.size>=100)this.cache.delete(this.cache.keys().next().value!);this.cache.set(videoId,{expires:Date.now()+300000,song});return song;
  }
}
const seconds = (value: string): number => {
  const match = /^P(?:(\d+)D)?T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(value);
  return match ? Number(match[1] ?? 0)*86400+Number(match[2] ?? 0)*3600+Number(match[3] ?? 0)*60+Number(match[4] ?? 0) : 0;
};
type ApiVideo = {id:string; snippet:{title:string;channelTitle:string;thumbnails?:{medium?:{url:string}}};contentDetails:{duration:string};status:{embeddable:boolean;privacyStatus:string}};
export class OfficialYouTubeProvider implements YouTubeProvider {
  private readonly cache = new Map<string, {expires: number; value: {items:Song[];nextPageToken?:string}}>();
  constructor(private readonly key?: string | (() => string | undefined)) {}
  private async request(path: string, params: Record<string,string>): Promise<Record<string,unknown>> {
    const apiKey=typeof this.key==='function'?this.key():this.key;
    if (!apiKey) throw new ProviderError('YOUTUBE_KEY_REQUIRED',503,'Chưa cấu hình YouTube API Key trên máy chủ.');
    const url = new URL(`https://www.googleapis.com/youtube/v3/${path}`);
    Object.entries({...params,key:apiKey}).forEach(([key,value]) => url.searchParams.set(key,value));
    let response: Response;
    try { response = await fetch(url,{signal:AbortSignal.timeout(12000)}); }
    catch { throw new ProviderError('YOUTUBE_NETWORK',502,'Không kết nối được YouTube Data API.'); }
    const body = await response.json() as Record<string,unknown>;
    if (!response.ok) {
      const reason = (body as {error?:{errors?:{reason?:string}[]}}).error?.errors?.[0]?.reason;
      throw new ProviderError(reason === 'quotaExceeded' ? 'YOUTUBE_QUOTA' : 'YOUTUBE_API_ERROR',502,
        reason === 'quotaExceeded' ? 'YouTube API đã hết quota.' : 'YouTube API từ chối yêu cầu. Kiểm tra khóa và quyền truy cập.');
    }
    return body;
  }
  private map(video: ApiVideo): Song {
    return {videoId:video.id,title:video.snippet.title,channel:video.snippet.channelTitle,
      thumbnail:video.snippet.thumbnails?.medium?.url ?? '',durationSeconds:seconds(video.contentDetails.duration)};
  }
  async search(query: string,pageToken?: string) {
    const cacheKey = `${query}:${pageToken ?? ''}`;
    const cached = this.cache.get(cacheKey);
    if (cached && cached.expires > Date.now()) return cached.value;
    const result = await this.request('search',{part:'snippet',type:'video',q:query,videoEmbeddable:'true',videoSyndicated:'true',maxResults:'20',...(pageToken?{pageToken}:{})});
    const ids = (result.items as {id:{videoId:string}}[]).map(item=>item.id.videoId);
    const videos = ids.length ? await this.request('videos',{part:'snippet,contentDetails,status',id:ids.join(',')}) : {items:[]};
    const value = {items:(videos.items as ApiVideo[]).filter(item=>item.status.embeddable && item.status.privacyStatus==='public').map(item=>this.map(item)),
      ...(typeof result.nextPageToken === 'string' ? {nextPageToken:result.nextPageToken} : {})};
    if(this.cache.size>=100) this.cache.delete(this.cache.keys().next().value!);
    this.cache.set(cacheKey,{expires:Date.now()+300000,value});
    return value;
  }
  async video(videoId: string): Promise<Song> {
    const result = await this.request('videos',{part:'snippet,contentDetails,status',id:videoId});
    const video = (result.items as ApiVideo[])[0];
    if (!video || !video.status.embeddable || video.status.privacyStatus !== 'public') throw new ProviderError('VIDEO_UNAVAILABLE',422,'Video không tồn tại hoặc không cho phép nhúng.');
    return this.map(video);
  }
}
