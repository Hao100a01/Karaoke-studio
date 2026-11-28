import {describe,expect,it} from 'vitest';
import {YouTubeOEmbedProvider} from './index.js';

describe('selected-video YouTube oEmbed metadata',()=>{
  it('requests only the fixed official endpoint and caches bounded video metadata',async()=>{
    let calls=0;
    const provider=new YouTubeOEmbedProvider(async(input,init)=>{
      calls++;const url=new URL(String(input));expect(url.origin+url.pathname).toBe('https://www.youtube.com/oembed');expect(url.searchParams.get('url')).toBe('https://www.youtube.com/watch?v=M7lc1UVf-VE');expect(init?.redirect).toBe('error');
      return new Response(JSON.stringify({type:'video',title:'A real title shape',author_name:'Channel',thumbnail_url:'https://i.ytimg.com/vi/M7lc1UVf-VE/hqdefault.jpg',html:'<script>not-used</script>'}),{status:200});
    });
    const song=await provider.video('M7lc1UVf-VE');expect(song).toMatchObject({videoId:'M7lc1UVf-VE',title:'A real title shape',channel:'Channel',durationSeconds:0});expect(song).not.toHaveProperty('html');
    expect(await provider.video('M7lc1UVf-VE')).toEqual(song);expect(calls).toBe(1);
    await expect(provider.video('https://evil.example/')).rejects.toMatchObject({code:'INVALID_VIDEO_ID'});expect(calls).toBe(1);
  });
  it('caps text and discards thumbnail URLs outside YouTube image hosts',async()=>{
    const provider=new YouTubeOEmbedProvider(async()=>new Response(JSON.stringify({type:'video',title:'x'.repeat(1000),author_name:'a'.repeat(1000),thumbnail_url:'https://evil.example/track'})));
    const result=await provider.video('M7lc1UVf-VE');expect(result.title).toHaveLength(300);expect(result.channel).toHaveLength(300);expect(result.thumbnail).toBe('');
  });
  it('reports metadata failures without claiming video playback availability',async()=>{
    const missing=new YouTubeOEmbedProvider(async()=>new Response('',{status:404}));await expect(missing.video('M7lc1UVf-VE')).rejects.toMatchObject({code:'METADATA_UNAVAILABLE',status:422});
    const bad=new YouTubeOEmbedProvider(async()=>new Response('null'));await expect(bad.video('M7lc1UVf-VE')).rejects.toMatchObject({code:'METADATA_INVALID'});
    const network=new YouTubeOEmbedProvider(async()=>{throw new Error('test network failure');});await expect(network.video('M7lc1UVf-VE')).rejects.toMatchObject({code:'METADATA_NETWORK'});
  });
});
