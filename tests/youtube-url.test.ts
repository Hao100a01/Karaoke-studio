import {expect,test} from 'vitest';
import {parseYouTubeVideoId} from '../packages/shared/src/youtube-url';
test('no-key flow accepts official video links and ignores sharing/tracking parameters',()=>{
  for(const url of ['M7lc1UVf-VE','https://www.youtube.com/watch?v=M7lc1UVf-VE&t=20','https://youtu.be/M7lc1UVf-VE?si=abc','https://m.youtube.com/shorts/M7lc1UVf-VE','https://youtube.com/live/M7lc1UVf-VE'])expect(parseYouTubeVideoId(url)).toBe('M7lc1UVf-VE');
});
test('rejects deceptive hosts, credentials, scripts and playlist-only links',()=>{
  for(const url of ['https://youtube.com.evil.test/watch?v=M7lc1UVf-VE','https://evil.test/youtube.com/watch?v=M7lc1UVf-VE','https://user:password@youtube.com/watch?v=M7lc1UVf-VE','javascript:alert(1)','https://youtube.com/playlist?list=PLtest','https://youtu.be/invalid'])expect(()=>parseYouTubeVideoId(url)).toThrow();
});
