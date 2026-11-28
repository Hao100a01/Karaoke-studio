import {build} from 'esbuild';
import {randomBytes} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {networkInterfaces} from 'node:os';
import {io} from 'socket.io-client';

// Real TCP test from this PC to its own LAN IPv4; this does not verify phone-to-PC routing/firewall.
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../../..');
const scratch=mkdtempSync(join(root,'packages/backend/.lan-smoke-'));
const requested=process.argv.slice(2).find(value=>!value.startsWith('--'));
const testMetadata=process.argv.includes('--metadata');
const privateIp=value=>/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(value);
const candidates=Object.entries(networkInterfaces()).flatMap(([name,entries])=>(entries??[]).filter(entry=>entry.family==='IPv4'&&!entry.internal&&privateIp(entry.address)).map(entry=>({name,address:entry.address})));
const target=requested?candidates.find(entry=>entry.address===requested):candidates.find(entry=>/Wi-Fi|Wireless/i.test(entry.name))??candidates[0];
if(!target){rmSync(scratch,{recursive:true,force:true});throw new Error('No matching private IPv4 interface. Pass an address belonging to this PC.');}
let server;let socket;
try {
  const outfile=join(scratch,'backend.mjs');
  await build({entryPoints:[join(root,'packages/backend/src/index.ts')],outfile,bundle:true,platform:'node',format:'esm',packages:'external',logLevel:'silent'});
  const {createServer}=await import(pathToFileURL(outfile).href);
  const hostToken=randomBytes(32).toString('base64url');
  server=createServer({databasePath:':memory:',hostToken});
  await server.app.listen({host:'0.0.0.0',port:0});
  const address=server.app.server.address();
  if(!address||typeof address==='string')throw new Error('No TCP listening address.');
  const base=`http://${target.address}:${address.port}`;
  const healthResponse=await fetch(`${base}/api/v1/health`,{signal:AbortSignal.timeout(5000)});
  const health=await healthResponse.json();
  if(healthResponse.status!==200||health.service!=='atfuta-karaoke-host')throw new Error('Host health identity failed.');
  const pairing=(await server.app.inject({method:'POST',url:'/api/v1/auth/pairing',headers:{authorization:`Bearer ${hostToken}`}})).json();
  const pairResponse=await fetch(`${base}/api/v1/auth/pair`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pairingToken:pairing.pairingToken,name:'LAN smoke test'}),signal:AbortSignal.timeout(5000)});
  const paired=await pairResponse.json();
  if(pairResponse.status!==200||!paired.token)throw new Error(`LAN pair failed with HTTP ${pairResponse.status}: ${paired.code??'unknown'}`);
  const stateResponse=await fetch(`${base}/api/v1/state`,{headers:{authorization:`Bearer ${paired.token}`},signal:AbortSignal.timeout(5000)});
  if(stateResponse.status!==200)throw new Error(`Guest state failed HTTP ${stateResponse.status}`);
  socket=io(base,{auth:{token:paired.token},transports:['websocket'],forceNew:true,reconnection:false});
  await new Promise((resolveResult,reject)=>{const timer=setTimeout(()=>reject(new Error('LAN Socket.IO timeout')),5000);socket.once('state:sync',()=>{clearTimeout(timer);resolveResult();});socket.once('connect_error',error=>{clearTimeout(timer);reject(error);});});
  let selectedMetadata;
  if(testMetadata){const response=await fetch(`${base}/api/v1/songs/M7lc1UVf-VE`,{headers:{authorization:`Bearer ${paired.token}`},signal:AbortSignal.timeout(6000)});const body=await response.json();if(response.status!==200||!body.title||body.title==='M7lc1UVf-VE')throw new Error(`Live selected metadata failed HTTP ${response.status}: ${body.code??'unknown'}`);selectedMetadata={status:response.status,title:body.title,channel:body.channel,durationSeconds:body.durationSeconds,source:'YouTube oEmbed, selected ID only, playback availability NOT VERIFIED'};}
  console.log(JSON.stringify({result:'PASS',interface:target.name,address:target.address,bind:address.address,port:address.port,health:'HTTP 200',pair:'HTTP 200',guestState:'HTTP 200',socket:'state:sync',...(selectedMetadata?{selectedMetadata}:{}),scope:'same-PC non-loopback TCP only; physical Android and inbound firewall NOT VERIFIED'}));
} finally {socket?.disconnect();if(server)await server.close();rmSync(scratch,{recursive:true,force:true});}
