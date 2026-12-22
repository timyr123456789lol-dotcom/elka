const http=require('http'),fs=require('fs'),os=require('os'),path=require('path');
const PORT=process.env.PORT||3000, DIR=path.join(__dirname,'photos');
fs.mkdirSync(DIR,{recursive:true});
const lan=()=>{const a=Object.values(os.networkInterfaces()).flat().filter(i=>i.family==='IPv4'&&!i.internal).map(i=>i.address);return a.find(x=>x.startsWith('192.168.'))||a[0]||'localhost'};
const local=r=>/^(::1|(::ffff:)?127\.)/.test(r.socket.remoteAddress);
const list=()=>fs.readdirSync(DIR).filter(f=>/^\d+\.jpg$/.test(f)).sort();
const send=(res,code,type,body)=>{res.writeHead(code,{'Content-Type':type});res.end(body)};
http.createServer((req,res)=>{
  const u=req.url.split('?')[0];
  const file=(f,t)=>fs.readFile(path.join(__dirname,f),(e,d)=>e?send(res,404,'text/plain','404'):send(res,200,t,d));
  if(u==='/')return file('screen.html','text/html; charset=utf-8');
  if(u==='/add')return file('add.html','text/html; charset=utf-8');
  if(u==='/fon.jpg')return file('fon.jpg','image/jpeg');
  if(u==='/api/list')return send(res,200,'application/json',JSON.stringify({photos:list(),url:process.env.PUBLIC_URL||`http://${lan()}:${PORT}`}));
  const m=u.match(/^\/p\/(\d+\.jpg)$/);
  if(m&&req.method==='GET')return file('photos/'+m[1],'image/jpeg');
  if(m&&req.method==='DELETE'&&local(req)&&!process.env.PUBLIC_URL)return fs.unlink(path.join(DIR,m[1]),()=>send(res,200,'text/plain','ok'));
  if(u==='/api/add'&&req.method==='POST'){
    const parts=[];let n=0;
    req.on('data',c=>{n+=c.length;if(n>1e6)req.destroy();else parts.push(c)});
    req.on('end',()=>{const b=Buffer.concat(parts);
      if(b[0]!==0xff||b[1]!==0xd8||list().length>=300)return send(res,400,'text/plain','no');
      fs.writeFileSync(path.join(DIR,Date.now()+'.jpg'),b);send(res,200,'text/plain','ok')});
    return;
  }
  send(res,404,'text/plain','404');
}).listen(PORT,()=>console.log(`Экран: http://localhost:${PORT}\nГости: http://${lan()}:${PORT}/add`));
