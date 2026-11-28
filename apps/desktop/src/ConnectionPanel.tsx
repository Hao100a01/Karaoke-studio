import {useEffect,useState} from 'react';
import QRCode from 'qrcode';
type Network={name:string;address:string;url:string;virtual:boolean};
export function ConnectionPanel({request}:{request:<T=unknown>(path:string,method?:string,body?:unknown)=>Promise<T>}){
  const [networks,setNetworks]=useState<Network[]>([]);const [address,setAddress]=useState('');
  const [code,setCode]=useState('');const [qr,setQr]=useState('');const [expires,setExpires]=useState(0);
  const [now,setNow]=useState(Date.now());const [notice,setNotice]=useState('');const [busy,setBusy]=useState(false);
  async function refresh(){const config=await window.atfuta.bootstrap();setNetworks(config.networks??config.addresses.map(url=>({url,address:new URL(url).hostname,name:'Mạng LAN',virtual:false})));setAddress(previous=>config.addresses.includes(previous)?previous:config.addresses[0]??'');setCode('');setQr('');}
  useEffect(()=>{void refresh().catch(error=>setNotice(error.message));const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer);},[]);
  async function pair(){setBusy(true);setNotice('');try{const result=await request<{pairingToken:string;joinCode:string;expiresAt:number}>('/auth/pairing','POST',{});setCode(result.joinCode);setExpires(result.expiresAt);setQr(await QRCode.toDataURL(JSON.stringify({url:address,pairingToken:result.pairingToken}),{width:220,margin:2}));}catch(error){setNotice((error as Error).message);}finally{setBusy(false);}}
  const expired=expires>0&&now>=expires;
  return <section className="panel"><h2>Điện thoại tham gia</h2><p className="hint">Chọn địa chỉ Wi-Fi cùng mạng điện thoại. Card mạng ảo được xếp cuối, không dùng làm lựa chọn mặc định.</p>
    <label htmlFor="network">Card mạng và địa chỉ máy tính</label><select id="network" value={address} onChange={event=>{setAddress(event.target.value);setQr('');setCode('');}}>{networks.map(network=><option key={network.url} value={network.url}>{network.name} · {network.address}{network.virtual?' · mạng ảo':''}</option>)}</select>
    <div className="row"><button disabled={busy||!address} onClick={()=>void pair()}>Tạo mã tham gia mới</button><button onClick={()=>void refresh().catch(error=>setNotice(error.message))}>Làm mới card mạng</button></div>
    {qr&&<div className="pairing"><img src={qr} width={220} height={220} alt="QR tham gia phòng karaoke" style={{opacity:expired ? 0.3 : 1}}/><div><label htmlFor="pair-code">Mã phòng nhập tay · 6 số</label><input id="pair-code" readOnly value={code} className="room-code"/><p>{expired?'Mã đã hết hạn. Bấm Tạo mã tham gia mới.':`Còn ${Math.max(0,Math.ceil((expires-now)/1000))} giây · dùng cho một thiết bị`}</p><p className="hint">Trong Android nhập IP kèm cổng và mã 6 số, hoặc quét QR. Sau mỗi thiết bị tham gia thành công, hãy tạo mã mới.</p></div></div>}
    <label htmlFor="host-address">Địa chỉ nhập trong Android</label><input id="host-address" readOnly value={address}/>
    <details><summary>Nếu điện thoại vẫn không kết nối được</summary><p>Mở địa chỉ sau trong trình duyệt điện thoại:</p><code>{address}/api/v1/health</code><p className="hint">Nếu thấy service atfuta-karaoke-host: mạng thông, hãy tạo mã mới rồi ghép nối. Nếu không mở được: kiểm tra đúng Wi-Fi/IP, mạng khách/AP Isolation và quyền mạng riêng của ứng dụng trong Windows Firewall. Ứng dụng không tự thay đổi firewall.</p></details>
    <p className="hint">HTTP LAN chưa mã hóa; chỉ dùng trên Wi-Fi riêng tin cậy.</p><p role="status">{notice}</p>
  </section>;
}
