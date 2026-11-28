import { app, BrowserWindow, ipcMain, safeStorage, screen, session, dialog } from 'electron';
import { Bonjour } from 'bonjour-service';
import { randomBytes, randomUUID } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, readdirSync, appendFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { networkInterfaces } from 'node:os';
import { createServer } from '../../../packages/backend/src/index';
import {YouTubeBrowser} from './youtube-browser';
import {rankLanAddresses} from '../../../packages/shared/src/lan-addresses';

app.setName('ATFUTA Karaoke Studio');
app.setAppUserModelId('com.atfuta.karaoke.studio');
if(!app.requestSingleInstanceLock())app.exit(0);
let control: BrowserWindow | null = null;
let display: BrowserWindow | null = null;
let origin = '';
let shuttingDown = false;
const hostToken = randomBytes(32).toString('base64url');
const port = Number(process.env.ATFUTA_PORT ?? 3210);
let apiKey = process.env.YOUTUBE_API_KEY ?? '';

const csp = "default-src 'self'; script-src 'self' https://www.youtube.com https://s.ytimg.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://i.ytimg.com https://*.ytimg.com; connect-src 'self' ws://127.0.0.1:* https://www.youtube.com; frame-src https://www.youtube.com https://www.youtube-nocookie.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";

function createWindow(role: 'control' | 'display') {
  const win = new BrowserWindow({
    width: role === 'control' ? 1480 : 1280, height: 940, minWidth: 800, minHeight: 600,
    title: role === 'control' ? 'ATFUTA Karaoke Studio' : 'ATFUTA • Màn hình karaoke',
    backgroundColor: '#09090f', show: true,
    webPreferences: { preload: join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, url) => { if (new URL(url).origin !== origin) event.preventDefault(); });
  win.webContents.on('will-attach-webview', event => event.preventDefault());
  void win.loadURL(`${origin}/?view=${role}`);
  return win;
}

void app.whenReady().then(async () => {
  const dataDir = process.env.ATFUTA_DATA_DIR ?? app.getPath('userData');
  const secretPath = join(dataDir, 'youtube-key.enc');
  const diagnosticsPath = join(dataDir, 'playback-diagnostics.jsonl');
  if (!apiKey && existsSync(secretPath) && safeStorage.isEncryptionAvailable()) {
    try { apiKey = safeStorage.decryptString(readFileSync(secretPath)); } catch { /* Report configured=false; never log encrypted key or key. */ }
  }
  const server = await createServer({ databasePath: join(dataDir, 'atfuta.sqlite'), hostToken,version:app.getVersion(), getYoutubeApiKey: () => apiKey });
  const assets = new Map<string, { body: Buffer; mime: string }>();
  const types: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
  function collect(dir: string, prefix = '') {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name); const url = `${prefix}/${entry.name}`;
      if (entry.isDirectory()) collect(path, url);
      else assets.set(url, { body: readFileSync(path), mime: types[extname(path)] ?? 'application/octet-stream' });
    }
  }
  collect(join(__dirname, 'renderer'));
  server.app.get('/', async (request, reply) => {
    if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(request.ip)) return reply.code(403).send({ error: 'Renderer chỉ mở trên máy chủ' });
    return reply.header('Content-Security-Policy', csp).header('Referrer-Policy', 'strict-origin-when-cross-origin').type('text/html').send(assets.get('/index.html')!.body);
  });
  server.app.get('/assets/*', async (request, reply) => {
    if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(request.ip)) return reply.code(403).send();
    const asset = assets.get(request.url.split('?')[0]);
    return asset ? reply.type(asset.mime).send(asset.body) : reply.code(404).send();
  });
  await server.app.listen({ host: '0.0.0.0', port });
  const actualAddress = server.app.server.address();
  if (!actualAddress || typeof actualAddress === 'string') throw new Error('Không lấy được cổng local server');
  origin = `http://127.0.0.1:${actualAddress.port}`;
  server.addAllowedOrigin(origin);
  const youtubeBrowser=new YouTubeBrowser(origin,join(__dirname,'preload.cjs'));
  const discovery=new Bonjour({},()=>{ console.warn('mDNS unavailable; use QR or manual IP pairing.'); });
  discovery.publish({name:`ATFUTA ${actualAddress.port}`,type:'atfuta',protocol:'tcp',port:actualAddress.port,disableIPv6:true,txt:{version:'1',pairing:'required'}});
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
  function trusted(event: Electron.IpcMainInvokeEvent) {
    const sender = event.senderFrame;
    if (!sender || sender !== event.sender.mainFrame || new URL(sender.url).origin !== origin || ![control?.webContents.id, display?.webContents.id,youtubeBrowser.window?.webContents.id].includes(event.sender.id)) throw new Error('IPC sender không hợp lệ');
  }
  ipcMain.handle('host:bootstrap', event => {
    trusted(event);
    return {
      baseUrl: origin, token: hostToken, configured: Boolean(apiKey), version: app.getVersion(),
      addresses: rankLanAddresses(networkInterfaces(),actualAddress.port).map(x=>x.url),
      networks: rankLanAddresses(networkInterfaces(),actualAddress.port),
      displays: screen.getAllDisplays().map(d => ({ id: d.id, label: d.label || `Màn hình ${d.id}`, primary: d.id === screen.getPrimaryDisplay().id })),
    };
  });
  ipcMain.handle('host:save-api-key', (event, key: unknown) => {
    trusted(event);
    if (typeof key !== 'string' || key.length > 256 || !/^[A-Za-z0-9_-]*$/.test(key)) throw new Error('API Key không hợp lệ');
    if (!safeStorage.isEncryptionAvailable()) throw new Error('Windows không cung cấp mã hóa an toàn');
    writeFileSync(secretPath, safeStorage.encryptString(key), { mode: 0o600 }); apiKey = key;
    return { configured: Boolean(apiKey) };
  });
  ipcMain.handle('host:search-youtube', async(event,query:unknown)=>{
    trusted(event);
    if(typeof query!=='string'||query.trim().length<1||query.length>150)throw new Error('Nhập tên bài hát hoặc ca sĩ.');
    await youtubeBrowser.open(query.trim());return true;
  });
  ipcMain.handle('host:youtube-selection',event=>{trusted(event);return youtubeBrowser.selection();});
  ipcMain.handle('host:youtube-add',async(event)=>{
    trusted(event);const selected=youtubeBrowser.selection();
    if(!selected.videoId)throw new Error('Chọn một video trong danh sách YouTube trước khi thêm.');
    if('loading' in selected&&selected.loading)throw new Error('YouTube đang tải video được chọn. Chờ tải xong rồi thêm bài.');
    const response=await server.app.inject({url:'/api/v1/queue',method:'POST',headers:{authorization:`Bearer ${hostToken}`},payload:{videoId:selected.videoId,title:selected.title||selected.videoId,revision:server.getState().revision,idempotencyKey:randomUUID()}});
    if(response.statusCode!==200)throw new Error(response.json().message??'Không thêm được bài hát.');
    const data=response.json();return {title:data.item.title,duplicate:data.duplicate};
  });
  ipcMain.handle('host:backup',async event=>{
    trusted(event);
    const response=await server.app.inject({url:'/api/v1/backup',headers:{authorization:`Bearer ${hostToken}`}});
    if(response.statusCode!==200)throw new Error('Không tạo được backup.');
    const result=await dialog.showSaveDialog({title:'Lưu backup ATFUTA',defaultPath:`ATFUTA-backup-${new Date().toISOString().slice(0,10)}.json`,filters:[{name:'ATFUTA JSON',extensions:['json']}]});
    if(result.canceled||!result.filePath)return {saved:false};
    writeFileSync(result.filePath,response.body,'utf8');return {saved:true};
  });
  ipcMain.handle('host:restore',async event=>{
    trusted(event);
    const result=await dialog.showOpenDialog({title:'Chọn backup ATFUTA',properties:['openFile'],filters:[{name:'ATFUTA JSON',extensions:['json']}]});
    if(result.canceled||!result.filePaths[0])return {restored:false};
    const path=result.filePaths[0];if(statSync(path).size>16*1024*1024)throw new Error('Backup vượt giới hạn 16 MiB.');
    const snapshot=JSON.parse(readFileSync(path,'utf8'));
    const choice=await dialog.showMessageBox({type:'warning',title:'Khôi phục backup?',message:'Khôi phục sẽ thay thế hàng chờ, thư viện và lịch sử hiện tại.',detail:'Thiết bị kết nối và API Key được giữ lại. Video sẽ không tự phát sau khôi phục.',buttons:['Hủy','Khôi phục'],defaultId:0,cancelId:0});
    if(choice.response!==1)return {restored:false};
    const response=await server.app.inject({url:'/api/v1/restore',method:'POST',headers:{authorization:`Bearer ${hostToken}`},payload:{revision:server.getState().revision,idempotencyKey:randomUUID(),snapshot}});
    if(response.statusCode!==200)throw new Error(response.json().message??'Backup không hợp lệ.');
    return {restored:true};
  });
  ipcMain.handle('host:open-display', (event, id: unknown) => {
    trusted(event);
    const target = screen.getAllDisplays().find(d => d.id === id) ?? screen.getPrimaryDisplay();
    if (!display || display.isDestroyed()) {
      display = createWindow('display'); display.on('closed', () => {
        display = null;
        if(!shuttingDown)void server.app.inject({url:'/api/v1/player/pause',method:'POST',headers:{authorization:`Bearer ${hostToken}`},payload:{}});
      });
    }
    display.setFullScreen(false); display.setBounds(target.bounds); display.setFullScreen(true); display.show(); display.focus();
    return true;
  });
  ipcMain.handle('host:diagnostics', (event, entry: unknown) => {
    trusted(event);
    if (!entry || typeof entry !== 'object') return;
    const value = entry as Record<string, unknown>;
    const allowed = ['ready', 'state', 'error', 'autoplay-blocked', 'api-timeout', 'script-error'];
    if (!allowed.includes(String(value.type))) return;
    const record = { at: new Date().toISOString(), type: value.type, detail: String(value.detail ?? '').slice(0, 200) };
    appendFileSync(diagnosticsPath, `${JSON.stringify(record)}\n`); return true;
  });
  screen.on('display-removed', () => { if (display && !display.isDestroyed()) { display.setFullScreen(false); display.setBounds(screen.getPrimaryDisplay().workArea); } });
  control = createWindow('control');
  control.on('closed',()=>{control=null;app.quit();});
  app.on('second-instance',()=>{control?.show();control?.focus();});
  app.on('before-quit', event => {
    if (shuttingDown) return;
    event.preventDefault(); shuttingDown = true;
    discovery.unpublishAll(()=>discovery.destroy());
    void server.close().finally(() => app.quit());
  });
}).catch(error => { console.error('ATFUTA startup failed:', error.message);dialog.showErrorBox('Không khởi động được ATFUTA',error.code==='EADDRINUSE'?'Cổng Local Server đang được sử dụng. Hãy đóng ứng dụng khác hoặc cấu hình ATFUTA_PORT.':`Kiểm tra quyền truy cập dữ liệu và cấu hình. ${error.message}`);app.exit(1); });
app.on('window-all-closed', () => app.quit());
