'use strict';
/* Salas online: conexão direta entre os navegadores (WebRTC), apresentados pelo servidor público do PeerJS.
   O anfitrião repassa os dados de todos. Cada jogador calcula só o próprio carro. */
const Rede=(()=>{
  const PREFIXO='jund-run-',PROTOCOLO=1,MAX=4,VOLTAS=2,LETRAS='ABCDEFGHJKMNPQRSTUVWXYZ',SILENCIO=15000,ESPERA=20000;
  const MOTIVO={
    semrede:'Jogar com amigos precisa de internet. Verifique a conexão e recarregue a página.',
    servidor:'Não deu para falar com o servidor de salas. Verifique a conexão e tente de novo.',
    codigo:'Não existe sala aberta com esse código. Confira as letras com quem criou.',
    conexao:'Não deu para conectar ao anfitrião. A rede de um de vocês pode bloquear conexões diretas; tente outra rede.',
    cheia:'A sala já tem 4 jogadores.',
    correndo:'A corrida dessa sala já começou. Tente de novo quando ela acabar.',
    versao:'Vocês estão com versões diferentes do jogo. Recarreguem a página e tentem de novo.',
    anfitriao:'A conexão com o anfitrião caiu e a sala acabou.'};
  let peer=null,sou=null,eu=-1,js=[],fase='fora',codigo='',nome='',pista='',quando=0,res=[],liga=null,ligados=[],desvio=null,amostras=[],tique=0,prazo=0,ultimo=0;
  const ev={sala(){},larga(){},res(){},pos(){},fim(){}},rel=()=>performance.now(),agora=()=>rel()+(desvio||0);

  /* ---------- Validação do que chega ---------- */
  const num=v=>typeof v=='number'&&Number.isFinite(v),idOk=v=>Number.isInteger(v)&&v>=0&&v<MAX;
  const limpa=n=>[...String(n==null?'':n).slice(0,80).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g,'').trim()].slice(0,14).join('')||'Jogador';
  const posOk=d=>Array.isArray(d)&&d.length==8&&d.every(num)&&abs(d[0]-agora())<5000&&d.slice(1).every(v=>abs(v)<1e5)&&abs(d[5])<150; // hora, x, y, z, direção, velocidade, volante, progresso
  const listaOk=l=>Array.isArray(l)&&l.length<=MAX&&l.every(j=>j&&idOk(j.id));

  const manda=(c,m)=>{if(c&&c.open)try{c.send(m)}catch(e){console.warn(e)}};
  const todos=(m,menos)=>{for(const j of ligados)if(j.id!=null&&j!==menos)manda(j.c,m)};
  const difunde=()=>{for(const j of ligados)if(j.id!=null)manda(j.c,{t:'sala',eu:j.id,js,fase,h:rel()});ev.sala()};

  function sair(motivo){
    clearInterval(tique);clearTimeout(prazo);const p=peer,estava=fase!='fora';
    peer=liga=sou=null;ligados=[];js=[];res=[];eu=-1;fase='fora';codigo='';desvio=null;amostras=[];
    if(p)try{p.destroy()}catch(e){}
    if(estava&&motivo)ev.fim(MOTIVO[motivo]||motivo);
  }
  function abre(id){
    const p=id?new Peer(id):new Peer();peer=p;ultimo=rel();clearInterval(tique);tique=setInterval(bate,1000);
    // o servidor só é preciso para apresentar jogadores; o anfitrião volta a ele para aceitar mais gente
    p.on('disconnected',()=>{if(peer===p&&sou=='anfitriao'&&fase!='conectando')setTimeout(()=>{if(peer===p&&p.disconnected&&!p.destroyed)p.reconnect()},3000)});
    return p;
  }
  function bate(){
    const t=rel(),dormiu=t-ultimo>5000;ultimo=t; // depois de uma pausa da aba, dá nova chance a todos
    if(sou=='anfitriao'){for(const j of[...ligados]){if(dormiu)j.visto=t;else if(t-j.visto>SILENCIO)desliga(j)}}
    else if(liga&&fase!='conectando'){if(dormiu)liga.visto=t;else if(t-liga.visto>SILENCIO)return sair('anfitriao');manda(liga.c,{t:'ping',a:t})}
  }

  /* ---------- Anfitrião ---------- */
  function criar(n,tentativa=0){
    sair();if(!window.Peer){fase='conectando';return sair('semrede')}
    sou='anfitriao';fase='conectando';nome=limpa(n);const cod=Array.from({length:4},()=>LETRAS[floor(Math.random()*LETRAS.length)]).join(''),p=abre(PREFIXO+cod);
    prazo=setTimeout(()=>sair('servidor'),ESPERA);
    p.on('open',()=>{if(peer!==p||fase!='conectando')return;clearTimeout(prazo);codigo=cod;eu=0;js=[{id:0,nome}];fase='sala';desvio=0;ev.sala()});
    p.on('error',e=>{if(peer!==p||fase!='conectando')return;if(e.type=='unavailable-id'&&tentativa<5)criar(nome,tentativa+1);else sair(e.type=='browser-incompatible'?'conexao':'servidor')});
    p.on('connection',c=>{if(peer!==p){c.close();return}
      const j={c,id:null,visto:rel()};ligados.push(j);c.on('data',m=>{if(peer===p&&ligados.includes(j))ouve(j,m)});c.on('close',()=>{if(peer===p)desliga(j)});c.on('error',()=>{})});
  }
  function desliga(j){
    if(!ligados.includes(j))return;ligados=ligados.filter(o=>o!==j);try{j.c.close()}catch(e){}
    if(j.id!=null){js=js.filter(o=>o.id!=j.id);res=res.filter(o=>o.id!=j.id);difunde();if(fase=='corrida'){todos({t:'res',l:res});ev.res()}}
  }
  function ouve(j,m){
    if(!m||typeof m!='object')return;j.visto=rel();
    if(j.id==null){
      if(m.t!='oi')return;
      const nao=m.v!==PROTOCOLO||m.pista!==pista?'versao':fase!='sala'?'correndo':js.length>=MAX?'cheia':'';
      if(nao){manda(j.c,{t:'nao',m:nao});setTimeout(()=>desliga(j),1500);return}
      let id=0;while(js.some(o=>o.id==id))id++;j.id=id;js=[...js,{id,nome:limpa(m.nome)}].sort((a,b)=>a.id-b.id);difunde();
    }else if(m.t=='ping'){if(num(m.a))manda(j.c,{t:'pong',a:m.a,h:rel()})}
    else if(m.t=='p'){if(fase=='corrida'&&posOk(m.d)){for(const o of ligados)if(o!==j&&o.id!=null)mandaPos(o.c,{t:'p',id:j.id,d:m.d});ev.pos(j.id,m.d)}}
    else if(m.t=='fim')anota(j.id,m.tempo);
  }
  function anota(id,tempo){
    if(fase!='corrida'||!num(tempo)||tempo<=0||res.some(r=>r.id==id))return;
    res=[...res,{id,tempo}].sort((a,b)=>a.tempo-b.tempo);todos({t:'res',l:res});ev.res();
  }
  function comecar(){if(sou!='anfitriao'||fase!='sala'||js.length<2)return;fase='corrida';res=[];quando=agora()+4500;todos({t:'larga',quando});ev.larga()}
  function voltar(){if(sou!='anfitriao'||fase!='corrida')return;fase='sala';res=[];difunde()}

  /* ---------- Convidado ---------- */
  function entrar(cod,n){
    sair();if(!window.Peer){fase='conectando';return sair('semrede')}
    sou='convidado';fase='conectando';nome=limpa(n);const p=abre();prazo=setTimeout(()=>sair('conexao'),ESPERA);
    p.on('error',e=>{if(peer===p&&fase=='conectando')sair(e.type=='peer-unavailable'?'codigo':e.type=='webrtc'||e.type=='browser-incompatible'?'conexao':'servidor')});
    p.on('open',()=>{if(peer!==p||liga)return;const c=p.connect(PREFIXO+cod,{reliable:true,serialization:'json'});liga={c,visto:rel()};
      c.on('open',()=>manda(c,{t:'oi',v:PROTOCOLO,pista,nome}));
      c.on('data',m=>{if(peer===p)recebe(m,cod)});
      c.on('close',()=>{if(peer===p)sair(fase=='conectando'?'conexao':'anfitriao')});c.on('error',()=>{})});
  }
  function recebe(m,cod){
    if(!m||typeof m!='object')return;liga.visto=rel();
    if(m.t=='nao')sair(['cheia','correndo','versao'].includes(m.m)?m.m:'conexao');
    else if(m.t=='sala'){
      if(!idOk(m.eu)||!listaOk(m.js)||!['sala','corrida'].includes(m.fase)||!m.js.some(j=>j.id==m.eu))return;
      if(fase=='conectando'){clearTimeout(prazo);codigo=cod;if(num(m.h))desvio=m.h-rel();manda(liga.c,{t:'ping',a:rel()})}
      if(m.fase=='sala')res=[];eu=m.eu;js=m.js.map(j=>({id:j.id,nome:limpa(j.nome)}));fase=m.fase;ev.sala();
    }else if(fase=='conectando')return;
    else if(m.t=='pong'){ // o relógio usa a resposta mais rápida entre as últimas
      if(!num(m.a)||!num(m.h))return;const t=rel(),v=t-m.a;if(v<0||v>10000)return;amostras.push([v,m.h+v/2-t]);if(amostras.length>12)amostras.shift();desvio=amostras.reduce((a,b)=>b[0]<a[0]?b:a)[1];
    }else if(m.t=='larga'){if(num(m.quando)&&abs(m.quando-agora())<15000){quando=m.quando;res=[];fase='corrida';ev.larga()}}
    else if(m.t=='p'){if(idOk(m.id)&&m.id!=eu&&posOk(m.d))ev.pos(m.id,m.d)}
    else if(m.t=='res'){if(listaOk(m.l)&&m.l.every(r=>num(r.tempo))){res=m.l.map(r=>({id:r.id,tempo:r.tempo}));ev.res()}}
  }

  // posição velha não interessa: se a fila encher, pula
  const mandaPos=(c,m)=>{const d=c&&c.dataChannel;if(d&&d.bufferedAmount<8000)manda(c,m)};
  const posicao=d=>{if(fase!='corrida')return;d=[agora(),...d].map((v,i)=>+v.toFixed(i?3:0));if(sou=='anfitriao'){for(const j of ligados)if(j.id!=null)mandaPos(j.c,{t:'p',id:0,d})}else if(liga)mandaPos(liga.c,{t:'p',d})};
  const chegou=tempo=>sou=='anfitriao'?anota(0,tempo):liga&&manda(liga.c,{t:'fim',tempo});
  addEventListener('pagehide',()=>sair());
  return{ev,criar,entrar,sair:()=>sair(),comecar,voltar,posicao,chegou,agora,MAX,VOLTAS,
    // assinatura da pista: só corre junto quem tem o mesmo circuito
    pista(rota){let h=5381;for(const c of JSON.stringify(rota))h=(h*33^c.charCodeAt(0))>>>0;pista=h.toString(36)},
    get anfitriao(){return sou=='anfitriao'},get eu(){return eu},get js(){return js},get fase(){return fase},get codigo(){return codigo},get quando(){return quando},get res(){return res}};
})();
