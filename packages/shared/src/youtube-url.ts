/** Parse only official YouTube URLs. Does not fetch or scrape YouTube pages. */
export function parseYouTubeVideoId(value:string):string {
  const text=value.trim();
  if(/^[A-Za-z0-9_-]{11}$/.test(text))return text;
  let url:URL;
  try{url=new URL(text);}catch{throw new Error('Dán URL video YouTube đầy đủ hoặc Video ID gồm 11 ký tự.');}
  if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.port)throw new Error('URL YouTube không hợp lệ.');
  const host=url.hostname.toLowerCase();let id:string|null=null;
  if(host==='youtu.be')id=url.pathname.split('/')[1]??null;
  else if(['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com'].includes(host)){
    if(url.pathname==='/watch')id=url.searchParams.get('v');
    else if(/^\/(shorts|live|embed)\//.test(url.pathname))id=url.pathname.split('/')[2]??null;
  }
  if(!id||!/^[A-Za-z0-9_-]{11}$/.test(id))throw new Error('Liên kết cần trỏ tới một video YouTube cụ thể.');
  return id;
}
