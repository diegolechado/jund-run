/* Serve o jogo em http://127.0.0.1:8000 e abre o navegador. Uso: npm start [-- --sem-navegador] */
const http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const raiz=path.resolve(__dirname,'..'),abre=!process.argv.includes('--sem-navegador');
const tipos={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.jpg':'image/jpeg'};
let porta=8000;

const servidor=http.createServer((req,res)=>{
  let p;
  try{p=decodeURIComponent(req.url.split('?')[0])}catch{res.writeHead(400);return res.end()}
  const arq=path.join(raiz,p==='/'?'index.html':p);
  if(!arq.startsWith(raiz+path.sep)){res.writeHead(403);return res.end()}
  fs.readFile(arq,(erro,dados)=>{
    if(erro){res.writeHead(404);return res.end()}
    res.writeHead(200,{'Content-Type':tipos[path.extname(arq)]||'application/octet-stream','Cache-Control':'no-store'});
    res.end(dados);
  });
});

servidor.on('error',e=>{
  if(e.code==='EADDRINUSE'&&porta<8010){porta++;servidor.listen(porta,'127.0.0.1')}
  else{console.error('Não foi possível iniciar o servidor:',e.message);process.exit(1)}
});
servidor.on('listening',()=>{
  const url=`http://127.0.0.1:${porta}/`;
  console.log(`Corrida em Jundiaí: ${url}\nCtrl+C para encerrar.`);
  if(!abre)return;
  const [cmd,...args]={win32:['cmd','/c','start','',url],darwin:['open',url]}[process.platform]||['xdg-open',url];
  spawn(cmd,args,{stdio:'ignore'}).on('error',()=>console.log('Abra o endereço acima no navegador.'));
});
servidor.listen(porta,'127.0.0.1');
