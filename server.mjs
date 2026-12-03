import http from 'node:http';
import {readFileSync} from 'node:fs';
import {createHash, timingSafeEqual} from 'node:crypto';
import {checkLark, publishLark, generateAI} from './lib/providers.mjs';

const password = process.env.QC_PASSWORD;
if (!password || !password.trim()) throw new Error('Thiếu QC_PASSWORD. Đặt mật khẩu nhóm trong mục Environment của Render.');
const digest = value => createHash('sha256').update(value).digest();
const expectedAuth = digest('Basic ' + Buffer.from('qc:' + password).toString('base64'));
const assets = new Map();
for (const [url, name, type] of [
  ['/', 'index.html','text/html; charset=utf-8'],
  ['/app.js','app.js','text/javascript; charset=utf-8'],
  ['/app.css','app.css','text/css; charset=utf-8'],
  ['/favicon.svg','favicon.svg','image/svg+xml']
]) {
  assets.set(url,{type, bytes:readFileSync(new URL('./public/' + name, import.meta.url))});
}
const actions = {check:checkLark, publish:publishLark, generate:generateAI};
const MAX_BYTES = 2400000;

async function handle(req,res){
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','same-origin');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'");
  const path=req.url.split('?')[0];
  const answer=(status, data, type='application/json; charset=utf-8')=>{
    res.writeHead(status,{'Content-Type':type});
    res.end(req.method==='HEAD'?undefined:Buffer.isBuffer(data)?data:JSON.stringify(data));
  };
  if(path==='/healthz' && ['GET','HEAD'].includes(req.method)) return answer(200,{status:'ok'});
  if(!timingSafeEqual(expectedAuth,digest(req.headers.authorization||''))){
    res.setHeader('WWW-Authenticate','Basic realm="Team QC", charset="UTF-8"');
    return answer(401,{error:'Đăng nhập bằng tài khoản QC của nhóm.'});
  }
  if(assets.has(path)&&['GET','HEAD'].includes(req.method)){
    const asset=assets.get(path);
    return answer(200,asset.bytes,asset.type);
  }
  if(path!=='/api/workspace') return answer(404,{error:'Không tìm thấy.'});
  if(req.method!=='POST') return answer(405,{error:'Chỉ nhận POST.'});
  let originHost;
  try {originHost=new URL(req.headers.origin).host;} catch {return answer(403,{error:'Nguồn gửi không hợp lệ.'});}
  if(originHost!==req.headers.host||req.headers['sec-fetch-site']==='cross-site') return answer(403,{error:'Yêu cầu khác nguồn.'});
  if(!req.headers['content-type']?.startsWith('application/json')) return answer(415,{error:'Yêu cầu cần dùng JSON.'});
  if(Number(req.headers['content-length'])>MAX_BYTES) return answer(413,{error:'Bộ dữ liệu quá lớn.'});
  const parts=[];
  let size=0;
  for await (const chunk of req) {
    size+=chunk.length;
    if(size>MAX_BYTES) return answer(413,{error:'Bộ dữ liệu quá lớn.'});
    parts.push(chunk);
  }
  let payload;
  try {payload=JSON.parse(Buffer.concat(parts).toString('utf8'));} catch {return answer(400,{error:'Dữ liệu JSON không hợp lệ.'});}
  if(!payload||typeof payload!=='object'||!Object.hasOwn(actions,payload.action))return answer(400,{error:'Thao tác không hợp lệ.'});
  try {return answer(200,{result:await actions[payload.action](payload)});}
  catch(err){return answer(err.status||400,{error:err.message||'Không thể hoàn tất thao tác.'});}
}

const server=http.createServer((req,res)=>handle(req,res).catch(()=>{
  if(!res.headersSent)res.writeHead(500,{'Content-Type':'application/json'});
  res.end(JSON.stringify({error:'Không thể hoàn tất thao tác.'}));
}));
server.listen(Number(process.env.PORT||10000),'0.0.0.0',()=>{
  console.log('Casework đang chạy trên cổng '+server.address().port);
});
