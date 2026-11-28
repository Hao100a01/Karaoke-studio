import {test,expect,vi} from 'vitest';
import {PlaybackDriver,type PlaybackApi} from '../packages/shared/src/playback-driver';
import type {PlayerState,QueueItem} from '../packages/protocol/src/index';
const song:QueueItem={id:'queue-a',videoId:'M7lc1UVf-VE',title:'Video',channel:'',thumbnail:'',durationSeconds:20,requestedBy:'Host',deviceId:'host',addedAt:new Date().toISOString()};
const state=(overrides:Partial<PlayerState>={}):PlayerState=>({current:song,state:'LOADING',desiredState:'PLAYING',commandAction:'LOAD',positionSeconds:0,durationSeconds:20,volume:70,muted:false,commandId:'command-1',...overrides});
const adapter=():PlaybackApi=>({cueVideoById:vi.fn(),loadVideoById:vi.fn(),playVideo:vi.fn(),pauseVideo:vi.fn(),stopVideo:vi.fn(),seekTo:vi.fn(),setVolume:vi.fn(),mute:vi.fn(),unMute:vi.fn()});
test('restoring same item cues paused even if its identity did not change',()=>{
  const driver=new PlaybackDriver(),api=adapter();driver.apply(state(),api);
  driver.apply(state({desiredState:'PAUSED',commandId:'restore',requestedPositionSeconds:12}),api);
  expect(api.pauseVideo).toHaveBeenCalledOnce();expect(api.cueVideoById).toHaveBeenCalledWith({videoId:song.videoId,startSeconds:12});expect(api.loadVideoById).toHaveBeenCalledOnce();
});
test('opening a stopped item never requests autoplay and volume does not seek',()=>{
  const driver=new PlaybackDriver(),api=adapter();driver.apply(state({desiredState:'STOPPED'}),api);
  expect(api.loadVideoById).not.toHaveBeenCalled();expect(api.cueVideoById).toHaveBeenCalledOnce();
  driver.apply(state({desiredState:'STOPPED',commandId:'volume',commandAction:'VOLUME',volume:20}),api);
  expect(api.seekTo).not.toHaveBeenCalled();expect(api.setVolume).toHaveBeenLastCalledWith(20);
});
test('stale callbacks and duplicate ended cannot skip a newly loaded same-video item',()=>{
  const driver=new PlaybackDriver(),api=adapter();driver.apply(state(),api);
  expect(driver.observe(3,3,song.videoId)?.state).toBe('BUFFERING');
  expect(driver.observe(1,1,song.videoId)?.state).toBe('PLAYING');
  expect(driver.observe(0,0,song.videoId)?.state).toBe('ENDED');
  driver.apply(state({current:{...song,id:'queue-b'},commandId:'command-2'}),api);
  expect(driver.observe(0,0,song.videoId)).toBeNull();
  expect(driver.observe(1,3,song.videoId)).toBeNull();
  driver.observe(-1,-1,song.videoId);driver.observe(1,1,song.videoId);
  expect(driver.observe(0,0,'dQw4w9WgXcQ')).toBeNull();
  expect(driver.observe(0,0,song.videoId)?.item.id).toBe('queue-b');
  expect(driver.observe(0,0,song.videoId)).toBeNull();
});
test('explicit player controls can resume a paused track and still auto-next at its real end',()=>{
  const driver=new PlaybackDriver(),api=adapter();
  driver.apply(state({desiredState:'PAUSED'}),api);
  expect(driver.observe(5,5,song.videoId)?.state).toBe('PAUSED');
  // A person presses the visible YouTube player play control; no new host command is sent.
  expect(driver.observe(1,1,song.videoId)?.state).toBe('PLAYING');
  expect(driver.observe(0,0,song.videoId)?.state).toBe('ENDED');
  expect(driver.observe(0,0,song.videoId)).toBeNull();
});
