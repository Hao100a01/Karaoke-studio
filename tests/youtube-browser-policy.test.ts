import {test,expect,vi} from 'vitest';
vi.mock('electron',()=>({BrowserWindow:class{},WebContentsView:class{}}));
import {allowedYouTubePage} from '../apps/desktop/electron/youtube-browser';
test('embedded untrusted browser allows only official HTTPS YouTube pages',()=>{
  expect(allowedYouTubePage('https://www.youtube.com/results?search_query=karaoke')).toBe(true);
  expect(allowedYouTubePage('https://consent.youtube.com/')).toBe(true);
  for(const url of ['http://youtube.com','https://youtube.com.evil.test','https://user:pass@youtube.com','https://www.youtube.com:8443','file:///C:/Windows','javascript:alert(1)','http://127.0.0.1:3210'])expect(allowedYouTubePage(url)).toBe(false);
});
