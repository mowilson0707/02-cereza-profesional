/* Dependency-free gallery API. Node 20+; persistent local disk required. */
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const ROOT = __dirname;
const DATA = path.resolve(process.env.GALLERY_DATA_DIR || path.join(ROOT, 'data'));
const UPLOADS = path.join(DATA, 'uploads');
const DB = path.join(DATA, 'gallery.json');
const password = process.env.ADMIN_PASSWORD || '';
const port = Number(process.env.PORT || 3000);
if (password.length < 16 || password.toLowerCase().includes('change-me')) {
  console.error('Set ADMIN_PASSWORD to a strong, private password of at least 16 characters. See README.md.');
  process.exit(1);
}
fs.mkdirSync(UPLOADS, {recursive:true});
if (!fs.existsSync(DB)) fs.writeFileSync(DB, '[]\n', {mode:0o600});
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
const maxBytes=5*1024*1024, maxBody=Math.ceil(maxBytes*4/3)+8192, maxImages=80;
const failure=new Map();
const send=(res,status,value)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value));};
const hash=(s)=>crypto.createHash('sha256').update(s).digest();
const read=()=>JSON.parse(fs.readFileSync(DB,'utf8'));
const write=(items)=>{const tmp=DB+'.tmp';fs.writeFileSync(tmp,JSON.stringify(items,null,2)+'\n',{mode:0o600});fs.renameSync(tmp,DB);};
function auth(req,res){
  const ip=req.socket.remoteAddress || 'unknown', now=Date.now();
  for(const [key,record] of failure) if(record.until<now) failure.delete(key);
  const record=failure.get(ip); if(record?.count>=12){send(res,429,{error:'Demasiados intentos. Espera 10 minutos.'});return false;}
  const supplied=(req.headers.authorization||'').replace(/^Bearer /,'');
  if(!crypto.timingSafeEqual(hash(supplied),hash(password))){
    if(failure.size<1000||record)failure.set(ip,{count:(record?.count||0)+1,until:record?.until||now+600000});
    send(res,401,{error:'Contraseña incorrecta.'});return false;
  }
  failure.delete(ip);return true;
}
function imageType(buf){
  if(buf.length>8 && buf.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return 'png';
  if(buf.length>4 && buf[0]===255 && buf[1]===216 && buf[2]===255)return 'jpg';
  if(buf.length>16 && buf.toString('ascii',0,4)==='RIFF' && buf.toString('ascii',8,12)==='WEBP')return 'webp';
  return null;
}
function serve(res,file){
  const type=types[path.extname(file)];if(!type||!fs.existsSync(file)||!fs.statSync(file).isFile())return send(res,404,{error:'No encontrado.'});
  res.writeHead(200,{'Content-Type':type,'Cache-Control':type.startsWith('image/')?'public, max-age=3600':'no-cache'});
  fs.createReadStream(file).pipe(res);
}
const server=http.createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');res.setHeader('X-Frame-Options','SAMEORIGIN');
  try{
    const url=new URL(req.url,'http://localhost');const pathname=decodeURIComponent(url.pathname);
    if(req.method==='GET'&&pathname==='/api/gallery')return send(res,200,read());
    if(req.method==='POST'&&pathname==='/api/gallery'){
      if(!auth(req,res))return;
      if(!req.headers['content-type']?.startsWith('application/json'))return send(res,415,{error:'Usa el formato JSON.'});
      if(Number(req.headers['content-length']||0)>maxBody)return send(res,413,{error:'Imagen demasiado grande.'});
      let size=0;const chunks=[];
      for await(const chunk of req){ size+=chunk.length;if(size>maxBody){send(res,413,{error:'Imagen demasiado grande.'});return;}chunks.push(chunk);}
      let data;try{data=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return send(res,400,{error:'Solicitud inválida.'});}
      if(!data||typeof data.image!=='string'||typeof data.alt!=='string'||!data.alt.trim()||data.alt.length>180||typeof data.caption!=='string'||data.caption.length>100)return send(res,400,{error:'Añade una descripción alternativa válida.'});
      if(!/^[A-Za-z0-9+/]+={0,2}$/.test(data.image))return send(res,400,{error:'Imagen inválida.'});
      const buffer=Buffer.from(data.image,'base64');const ext=imageType(buffer);
      if(!ext||buffer.length>maxBytes)return send(res,400,{error:'Solo JPG, PNG o WebP de hasta 5 MB.'});
      const items=read();if(items.length>=maxImages)return send(res,409,{error:'La galería admite hasta 80 fotos adicionales.'});
      const id=crypto.randomUUID(),filename=id+'.'+ext,item={id,url:'/uploads/'+filename,alt:data.alt.trim(),caption:data.caption.trim()};
      fs.writeFileSync(path.join(UPLOADS,filename),buffer,{flag:'wx'});try{items.unshift(item);write(items);}catch(err){fs.unlinkSync(path.join(UPLOADS,filename));throw err;}
      return send(res,201,item);
    }
    if(req.method==='DELETE'&&/^\/api\/gallery\/[a-f0-9-]{36}$/.test(pathname)){
      if(!auth(req,res))return;
      const id=pathname.split('/').pop(),items=read(),item=items.find(x=>x.id===id);
      if(!item)return send(res,404,{error:'Foto no encontrada.'});
      write(items.filter(x=>x.id!==id));const file=path.join(UPLOADS,path.basename(item.url));if(fs.existsSync(file))fs.unlinkSync(file);
      return send(res,200,{ok:true});
    }
    if(req.method!=='GET')return send(res,405,{error:'Método no permitido.'});
    if(/^\/uploads\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(pathname))return serve(res,path.join(UPLOADS,path.basename(pathname)));
    const file=pathname==='/'?'index.html':pathname.slice(1);
    if(!/^(index\.html|admin\.html|css\/[a-z-]+\.css|js\/[a-z-]+\.js|assets\/(favicon\.png|img\/[a-z0-9-]+\.webp))$/.test(file))return send(res,404,{error:'No encontrado.'});
    return serve(res,path.join(ROOT,file));
  }catch(err){console.error(err.message);if(!res.headersSent)send(res,500,{error:'Error del servidor.'});else res.end();}
});
server.listen(port,process.env.HOST||'127.0.0.1',()=>console.log('Salón: http://localhost:'+port+' | Admin: /admin.html'));
