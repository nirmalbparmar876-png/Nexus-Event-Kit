// Project Nexus | Local show host. No dependencies or outbound requests.
'use strict';
const http=require('node:http');
const os=require('node:os');
const {isIPv4}=require('node:net');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {spawn}=require('node:child_process');
const port=Number(process.env.NEXUS_PORT||4178);
const root=path.join(__dirname,'www');
const colors=['blue','red','gold','green'];
const scenes=['ready','opening','team','burst','finale'];
const rooms=new Map();
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.wasm':'application/wasm','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8','.tflite':'application/octet-stream'};
let recent=[], checked=0;
function addresses(){
 if(Date.now()-checked<5000)return recent;
 checked=Date.now();
 if(isIPv4(process.env.NEXUS_IP||''))return recent=['http://'+process.env.NEXUS_IP+':'+port];
 let interfaces;
 try{interfaces=os.networkInterfaces()}catch{return recent=[]}
 const all=Object.entries(interfaces).flatMap(([name,rows])=>rows.filter(item=>!item.internal&&item.family==='IPv4'&&!item.address.startsWith('169.254.')).map(item=>({name,address:item.address})));
 all.sort((a,b)=>Number(/wireless|wi-fi|wlan|^en0$|^wl/i.test(b.name))-Number(/wireless|wi-fi|wlan|^en0$|^wl/i.test(a.name)));
 return recent=[...new Set(all.map(n=>'http://'+n.address+':'+port))];
}
function dispatch(req,body,local,now=Date.now()){
 for(const [id,room] of rooms)if(room.expires<=now)rooms.delete(id);
 if(req==='POST'&&body.action==='create'){
  if(!local)return [403,{}];
  if(!scenes.includes(body.phase))return [400,{}];
  const id=crypto.randomBytes(10).toString('hex'),host=crypto.randomUUID();
  rooms.set(id,{host,expires:now+14400000,info:{phase:body.phase,blue:0,red:0,gold:0,green:0}});
  return [200,{id,host,origins:addresses()}]
 }
 const room=rooms.get(body.id);if(!room)return [404,{}];
 if(req==='GET')return [200,{...room.info}];
 if(req!=='POST')return [405,{}];
 if(body.action==='pulse'&&colors.includes(body.color))room.info[body.color]++;
 else if(!local||body.host!==room.host)return [403,{}];
 else if(body.action==='sync'&&scenes.includes(body.phase))room.info.phase=body.phase;
 else if(body.action==='close')rooms.delete(body.id);
 else return [400,{}];
 return [200,{ok:true}]
}
async function handle(req,res){
 const url=new URL(req.url,'http://localhost');
 const local=['127.0.0.1','::ffff:127.0.0.1','::1'].includes(req.socket.remoteAddress);
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('Cache-Control','no-store');
 res.setHeader('Permissions-Policy','microphone=(), camera='+(local?'(self)':'()'));
 function fail(n){res.writeHead(n);res.end(http.STATUS_CODES[n])}
 const host=req.headers.host;
 if(!['localhost:'+port,'127.0.0.1:'+port,'[::1]:'+port,...addresses().map(u=>u.slice(7))].includes(host))return fail(400);
 if(req.headers.origin&&req.headers.origin!=='http://'+host)return fail(403);
 if(url.pathname==='/api/room'){
  let body={id:url.searchParams.get('id')};
  if(req.method==='POST'){
   if(!req.headers['content-type']?.includes('application/json'))return fail(400);
   let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>1024)return fail(413)}
   try{body=JSON.parse(raw);if(!body||typeof body!=='object')return fail(400)}catch{return fail(400)}
  }
  const [code,result]=dispatch(req.method,body,local);res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(result));return
 }
 if(!['GET','HEAD'].includes(req.method))return fail(405);
 const file=url.pathname==='/'?'/index.html':url.pathname;
 if(!/^\/[A-Za-z0-9._\/-]+$/.test(file)||file.includes('..')||!types[path.extname(file)])return fail(404);
 const name=path.join(root,file);const meta=await fs.promises.stat(name).catch(()=>null);
 if(!meta?.isFile()||!name.startsWith(root+path.sep))return fail(404);
 const size=meta.size;let start=0,end=size-1;
 let code=200;
 if(req.headers.range){
  const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
  if(!m)return fail(416);
  start=Number(m[1]);end=m[2]?Math.min(end,Number(m[2])):end;
  if(start>end)return fail(416);
  res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size);code=206
 }
 res.writeHead(code,{'Content-Type':types[path.extname(name)],'Content-Length':end-start+1,'Accept-Ranges':'bytes'});
 if(req.method==='HEAD')return res.end();
 const fileStream=fs.createReadStream(name,{start,end});fileStream.on('error',()=>res.destroy());fileStream.pipe(res);
 res.on('close',()=>fileStream.destroy())
}
if(require.main===module){
 const server=http.createServer((req,res)=>{handle(req,res).catch(()=>{if(!res.headersSent)res.writeHead(500);res.end()})});
 server.on('error',e=>{console.error(e.code==='EADDRINUSE'?'Port '+port+' is in use. Close the previous show or choose another NEXUS_PORT.':e.message);process.exitCode=1});
 server.listen(port,'0.0.0.0',()=>{
  const url='http://127.0.0.1:'+port+'/';
  console.log('\n  PROJECT NEXUS   |   GDG on Campus RCPIT\n\n  Stage on this laptop  '+url+'\n  Use Audience to show your live QR code.\n  Leave this window open during the show. Press Ctrl+C to stop.\n');
  if(!addresses().length)console.log('  No network found. Connect Wi-Fi before opening Audience.');
  if(!process.argv.includes('--no-open')){
   let [program,args]=process.platform==='win32'?['cmd.exe',['/d','/c','start','',url]]:process.platform==='darwin'?['open',[url]]:['xdg-open',[url]];
   const app=spawn(program,args,{detached:true,stdio:'ignore'});app.on('error',()=>console.log('Open the stage link above.'));app.unref()
  }
 })
}
module.exports={dispatch,handle};
