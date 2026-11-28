import {useEffect,useState} from 'react';
export function YouTubeSearch(){
  const [query,setQuery]=useState('');
  const [selected,setSelected]=useState<{videoId:string|null;title:string;url:string;error?:string;loading?:boolean}>({videoId:null,title:'',url:''});
  const [notice,setNotice]=useState('Chọn video bên dưới rồi bấm Thêm bài. Không cần sao chép liên kết.');
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    let live=true;
    const poll=async()=>{try{const value=await window.atfuta.youtubeSelection();if(live)setSelected(value);}catch{}};
    void poll();const timer=setInterval(()=>void poll(),600);
    return ()=>{live=false;clearInterval(timer);};
  },[]);
  async function add(){setBusy(true);try{const result=await window.atfuta.addYouTubeSelection();setNotice(`Đã thêm: ${result.title}${result.duplicate?' · Bài đã có trong hàng chờ trước đó.':''}`);}catch(error){setNotice((error as Error).message);}finally{setBusy(false);}}
  return <main className="youtube-toolbar">
    <form aria-label="Tìm YouTube trong ứng dụng" action="#" onSubmit={event=>{event.preventDefault();void window.atfuta.searchYouTube(query).catch(error=>setNotice(error.message));}}>
      <label htmlFor="browser-search">Tên bài hát hoặc ca sĩ</label>
      <div className="row"><input id="browser-search" name="q" required maxLength={150} value={query} onChange={event=>setQuery(event.target.value)} placeholder="Nhập tên bài để tìm lại…"/><button type="submit">Tìm bài</button><button className="primary" type="button" disabled={!selected.videoId||busy||selected.loading} onClick={()=>void add()}>{busy?'Đang thêm…':'Thêm bài đang chọn'}</button></div>
    </form>
    <div className="browser-selection"><strong>{selected.videoId?(selected.title||selected.videoId):'Danh sách YouTube chính thức'}</strong><span>{selected.videoId?`Video: ${selected.videoId}`:'Bấm vào kết quả để chọn bài'}</span></div>
    <p role="status" aria-live="polite">{selected.error||notice} <span className="muted">Cửa sổ chọn bài luôn tắt tiếng; âm thanh phát ở màn hình karaoke.</span></p>
  </main>;
}
