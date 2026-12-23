'use strict';
{
const $=i=>document.getElementById(i);
/* ---------- Ajustes de direção: mude aqui para testar ---------- */
const CAR={top:51,accel:12,brake:26,reverse:7,turn:2.25,turnFade:30,grip:6.5,driftGrip:1.7,kerbDrag:.5};
const FOLGA=1.35; // quanto o carro pode subir na calçada, em metros
const FATOS=[ // marco, nome, texto
 ['catedral','Catedral Nossa Senhora do Desterro','A história começa em 1651, com uma capela. Em 1886, a igreja ganhou o estilo neogótico atual, em projeto de Ramos de Azevedo. É a sede da Diocese de Jundiaí, criada em 1966.'],
 ['gabinete','Gabinete de Leitura Ruy Barbosa','Criado por um grupo de operários, teve o estatuto aprovado em 1908. Foi a primeira biblioteca pública da cidade.'],
 ['ponte','Ponte Torta','Erguida entre 1886 e 1888 sobre o Rio Guapeva, com cerca de 50 mil tijolos. Por ela passavam os bondes puxados por animais que ligavam a estação de trem ao Centro.'],
 ['pinacoteca','Pinacoteca Diógenes Duarte Paes','Prédio projetado por Ramos de Azevedo e inaugurado em 1896 como Grupo Escolar Siqueira de Moraes. Depois foi biblioteca e, desde 2008, abriga a Pinacoteca.'],
 ['camara','Câmara Municipal de Jundiaí','Ocupa esta sede desde 30 de janeiro de 1971, em projeto do arquiteto Jon Adoni Maitrejan. Fica na Esplanada Monte Castelo, o popular "Escadão".'],
 ['poly','Teatro Polytheama','Inaugurado em 13 de dezembro de 1911, virou cineteatro em 1928 e fechou em 1975. Reabriu em 1996, com projeto que partiu da arquiteta Lina Bo Bardi.'],
 ['solar','Solar do Barão','Casarão de taipa de pilão de 1862, residência de Antônio de Queiroz Telles, o Barão de Jundiaí. Hoje abriga o Museu Histórico e Cultural.'],
 ['bento','Mosteiro de São Bento','A igreja fica no Largo de São Bento, no alto do Centro histórico, e faz parte das caminhadas de patrimônio da cidade.'],
 ['maraba','Cine Marabá','Cinema que marcou época na Rua do Rosário. Os cinemas de rua do Centro viveram seu auge entre as décadas de 1950 e 1980.'],
];
const EXTRA=[['Serra do Japi','As montanhas no horizonte usam o relevo real da região, na escala correta. A serra fica a sudoeste do Centro e passa de 1.200 metros de altitude.'],['Jundiaí','A povoação foi elevada à categoria de vila em 14 de dezembro de 1655. O circuito varia de 709 a 766 metros de altitude: o Centro fica no alto e o Rio Guapeva corre embaixo.']];
$('lista').innerHTML=[...FATOS.map(f=>f.slice(1)),...EXTRA].map(([n,t])=>`<article><h3>${n}</h3><p>${t}</p></article>`).join('');

const falha=t=>{$('carga').hidden=true;$('intro').textContent=t};
if(!window.THREE){falha('A biblioteca 3D não carregou. Verifique a conexão e recarregue a página.');throw Error('three.js ausente')}
let renderer;try{renderer=new THREE.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance'})}catch(e){falha('Este navegador não conseguiu iniciar o 3D (WebGL). Ative a aceleração de hardware ou tente outro navegador.');throw e}
const LEVE=matchMedia('(pointer:coarse)').matches,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let nitidez=min(devicePixelRatio,LEVE?1.5:2);
renderer.setPixelRatio(nitidez);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.CustomToneMapping;renderer.toneMappingExposure=1.15;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,1,.4,24000);scene.fog=new THREE.FogExp2(HORIZONTE,.00014);
const sun=new THREE.DirectionalLight(0xfff1d6,.78);sun.castShadow=true;sun.shadow.mapSize.setScalar(LEVE?2048:4096);sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;Object.assign(sun.shadow.camera,{left:-85,right:85,top:85,bottom:-85,near:1,far:420});scene.add(sun,sun.target,new THREE.HemisphereLight(0xd6e6ff,0xc3c6d6,.85));
let ceu,car,ghost,fumaca,troca,online=false;

/* ---------- Carga ---------- */
const TX={asfalto:[24,.3,'#d3d6e0'],calcada:[96,.4,'#e3dccf'],telha:[128,.75],tijolo:[128,.75],reboco:[16,.4],grama:[24,.25,'#86ad55']},NT=Object.keys(TX);let feito=0;const TOT=NT.length+1,passo=t=>{feito++;$('barra').firstChild.style.width=feito/TOT*88+'%';if(t)$('etapa').textContent=t};
const tl=new THREE.TextureLoader(),tex=n=>new Promise((ok,no)=>tl.load('assets/'+n+'.jpg',t=>{passo();ok(t)},0,()=>no(Error('textura '+n))));
const respira=()=>new Promise(r=>setTimeout(r,30));
async function carrega(){
  const[c,...t]=await Promise.all([fetch('assets/cidade.json').then(r=>{if(!r.ok)throw Error('mapa');return r.json()}).then(j=>{passo('Mapa carregado');return j}),
    ...NT.map(tex)]);
  await Promise.race([document.fonts.load('800 40px Overpass').catch(()=>0),new Promise(r=>setTimeout(r,1500))]);
  $('etapa').textContent='Construindo ruas e prédios';await respira();
  // o sol pintado fica a 60% da largura; gira o céu para casar com a luz
  const az=atan2(SOL.x,SOL.z);ceu=new THREE.Mesh(new THREE.SphereGeometry(20000,64,24,0,2*PI,0,PI/2).scale(-1,1,1),new THREE.MeshBasicMaterial({map:pintaCeu(),fog:false,toneMapped:false,depthWrite:false,side:THREE.DoubleSide}));
  const chao=new THREE.Mesh(new THREE.CylinderGeometry(20000,20000,3000,48,1,true).translate(0,-1500,0),new THREE.MeshBasicMaterial({color:new THREE.Color(HORIZONTE).convertSRGBToLinear(),fog:false,toneMapped:false,side:THREE.BackSide}));
  // direção do pixel u=.6 na esfera espelhada: x=cos(2πu), z=sin(2πu)
  const u=.6*2*PI;ceu.rotation.y=az-atan2(cos(u),sin(u));ceu.renderOrder=-2;ceu.add(chao);scene.add(ceu);
  prepara(c);Rede.pista(c.rota);// os relevos (_n) vão vazios: o estilo de desenho não usa
  constroi(scene,Object.fromEntries(NT.flatMap((n,i)=>[[n,simplifica(t[i],...TX[n])],[n+'_n',new THREE.Texture()]])),min(8,renderer.capabilities.getMaxAnisotropy()));
  montaCarro();troca=desenha(scene);car.luz=troca(car.luz);contorna(car);fumaca=new Fumaca(scene);$('barra').firstChild.style.width='100%';
}
const CORES=['#c4271e','#1f6fc4','#e0a21a','#2f8f4e'],PONTOS=['#ff4b3a','#5cb0ff','#ffd84a','#5fd98a'],frota=[]; // uma Kombi por lugar na sala
function molde(kombi,fant){
  const fm=new THREE.MeshStandardMaterial({color:0xdfeaff,transparent:true,opacity:.22,depthWrite:false,roughness:.4});
  const r=fant?kombi.raiz.clone(true):kombi.raiz,g=new THREE.Group(),rodas=[];
    r.traverse(o=>{if(/^Wheel(Front|Rear)[LR]$/.test(o.name)){o.rotation.order='YXZ';rodas.push({o,f:/Front/.test(o.name)})}if(!o.isMesh)return;o.castShadow=!fant;o.receiveShadow=!fant;if(fant)o.material=fm});
    if(!fant){const s=document.createElement('canvas');s.width=s.height=128;const x=s.getContext('2d'),k=x.createRadialGradient(64,64,10,64,64,64);k.addColorStop(0,'#000d');k.addColorStop(.6,'#0009');k.addColorStop(1,'#0000');x.fillStyle=k;x.fillRect(0,0,128,128);const p=new THREE.Mesh(new THREE.PlaneGeometry(2.4,4.9).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(s),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}));p.position.y=.035;g.add(p)}
    g.add(r);g.rodas=rodas;g.luz=kombi.luz;g.rotation.order='YXZ';scene.add(g);if(fant)return g;
  // a carroceria balança separada das rodas, em torno de um ponto a 30 cm do chão
  const c=new THREE.Group(),d=new THREE.Group();c.position.y=.3;d.position.y=-.3;for(const o of[...r.children])if(!/^Wheel/.test(o.name))d.add(o);c.add(d);r.add(c);g.corpo=c;return g;
}
function montaCarro(){const k=fazKombi();ghost=molde(k,true);car=frota[0]=molde(k);car.pronto=true;ghost.visible=false}
function kombiDe(id,minha){
  let g=frota[id];if(!g){g=frota[id]=molde(fazKombi(CORES[id]));g.traverse(o=>{if(o.isMesh){o.material=troca(o.material);if(LEVE)o.castShadow=false}});g.luz=troca(g.luz);g.visible=false}
  if(!g.pronto&&(minha||!LEVE)){g.pronto=true;g.traverse(o=>{if(o.isMesh)o.castShadow=true});contorna(g)} // no celular, os carros dos outros são mais simples
  return g;
}
function etiqueta(g,nome){
  if(!g.placa){const c=document.createElement('canvas');c.width=512;c.height=96;const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;g.placa=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,fog:false,toneMapped:false}));g.placa.scale.set(3.2,.6,1);g.placa.position.y=2.5;g.add(g.placa)}
  if(g.nome==nome)return;g.nome=nome;const t=g.placa.material.map,x=t.image.getContext('2d');x.clearRect(0,0,512,96);x.font='800 52px Overpass,Arial';x.textAlign='center';x.textBaseline='middle';
  const l=min(500,x.measureText(nome).width+48);x.fillStyle='#1d2b66';x.fillRect(256-l/2,8,l,80);x.fillStyle='#fff';x.fillText(nome,256,52,l-32);t.needsUpdate=true;
}

/* ---------- Estado e física ---------- */
const S={x:0,y:0,z:0,h:0,vx:0,vz:0,i:0,off:0,prog:0,lap:0,t:0,steer:0,slip:0,vf:0,running:false,giro:0},key={up:0,down:0,left:0,right:0,hand:0};
let mode='menu',count=0,best=null,bestRun=null,rec=[],note='',noteT=0;const CH='jundiai-centro-up-v1';
try{const b=JSON.parse(localStorage.getItem(CH));if(b&&b.t>0&&Array.isArray(b.run)){best=b.t;bestRun=b.run}}catch(e){}
const fmt=t=>floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0'),say=(t,s=2)=>{note=t;noteT=s};
function place(i,o=0){i=wrap(i);const p=side(i,o);Object.assign(S,{x:p.x,y:p.y,z:p.z,h:atan2(T[i].x,T[i].z),vx:0,vz:0,i,off:o,steer:0,slip:0,vf:0})}
function restart(){place(-5);S.prog=-5;S.lap=0;S.t=0;S.running=false;rec=[];fichaI=null}
function finishLap(){const t=S.t;if(mode=='race'){const novo=best==null||t<best;say(novo?(best==null?'Primeira volta: ':'Novo recorde: ')+fmt(t):fmt(t)+' (+'+(t-best).toFixed(2)+' s)',3);if(novo){best=t;bestRun=rec;try{localStorage.setItem(CH,JSON.stringify({t:best,run:bestRun}))}catch(e){}}}S.t=0;rec=[];S.lap++}
function step(dt,k){
  S.steer+=clamp(k.right-k.left-S.steer,-dt*5.5,dt*5.5);const w=P[S.i].w,calc=abs(S.off)>w-.7;
  let fx=sin(S.h),fz=cos(S.h),vf=S.vx*fx+S.vz*fz;
  S.h-=S.steer*CAR.turn*clamp(vf/8,-1,1)/(1+abs(vf)/CAR.turnFade)*(k.hand?1.3:1)*dt;
  fx=sin(S.h);fz=cos(S.h);vf=S.vx*fx+S.vz*fz;let vl=-S.vx*fz+S.vz*fx;
  if(k.up)vf+=(vf<0?CAR.brake:CAR.accel*(1-vf/CAR.top))*k.up*dt;
  if(k.down)vf=vf>.3?max(0,vf-CAR.brake*k.down*dt):max(-CAR.reverse,vf-7*dt);
  if(k.hand)vf-=clamp(vf,-1,1)*8*dt;if(!k.up&&!k.down)vf*=exp(-.3*dt);if(calc)vf*=exp(-CAR.kerbDrag*dt);
  const tg=T[S.i];if(k.up||abs(vf)>1)vf-=6*tg.g*(fx*tg.x+fz*tg.z)*dt;
  S.slip=vl;vl*=exp(-(k.hand?CAR.driftGrip:CAR.grip)*dt);S.vx=fx*vf-fz*vl;S.vz=fz*vf+fx*vl;S.vf=vf;S.x+=S.vx*dt;S.z+=S.vz*dt;S.giro+=vf*dt/.33;
  let bi=S.i,bd=1e9;for(let d=-7;d<=7;d++){const j=wrap(S.i+d),q=(P[j].x-S.x)**2+(P[j].z-S.z)**2;if(q<bd){bd=q;bi=j}}
  let dp=bi-S.i;if(dp>N/2)dp-=N;if(dp<-N/2)dp+=N;S.prog+=dp;S.i=bi;
  const p=P[bi],t=T[bi],ex=S.x-p.x,ez=S.z-p.z,al=ex*t.x+ez*t.z;S.off=-ex*t.z+ez*t.x;const lim=p.w-.86+(p.gap[S.off>0?1:-1]?.9:FOLGA);
  if(abs(S.off)>lim){const s=Math.sign(S.off),o=abs(S.off)-lim,nx=-t.z*s,nz=t.x*s;S.x-=nx*o;S.z-=nz*o;S.off=s*lim;const vn=S.vx*nx+S.vz*nz;if(vn>0){S.vx-=nx*vn*1.2;S.vz-=nz*vn*1.2;const f=1-min(.3,vn*.014);S.vx*=f;S.vz*=f}}
  S.y=lerp(P[bi].y,P[wrap(bi+Math.sign(al))].y,clamp(abs(al)/STEP,0,1))+(p.gap[S.off>0?1:-1]?0:.15*smooth(p.w-1.1,p.w-.6,abs(S.off)));
  if(online){if(mode=='race'&&S.prog>=N*(S.lap+1)){S.lap++;if(S.lap>=Rede.VOLTAS)chegada();else say(S.lap==Rede.VOLTAS-1?'Última volta':'Volta '+(S.lap+1),2)}return}
  if(!S.running&&S.prog>=0){S.running=true;S.t=0;rec=[]}
  if(S.running){S.t+=dt;if(S.t>=rec.length*.1)rec.push([S.x,S.y,S.z,S.h].map(v=>+v.toFixed(2)));if(S.prog>=N*(S.lap+1))finishLap()}
}
let curvas;
function pilot(vmax){ // piloto automático: freia conforme o raio das curvas à frente
  if(!curvas)curvas=P.map((_,i)=>{const a=T[wrap(i-2)],b=T[wrap(i+2)];return abs(a.x*b.z-a.z*b.x)/(4*STEP)});
  let v=vmax;for(let d=0;d<45;d++)v=min(v,sqrt(7/max(curvas[wrap(S.i+d)],1e-4)+2*9*max(0,d-1)*STEP));
  const a=P[wrap(S.i+3+floor(max(0,S.vf)*.2))];let e=atan2(a.x-S.x,a.z-S.z)-S.h;e=atan2(sin(e),cos(e));
  return{up:S.vf<v-.5?clamp((v-S.vf)*.4,.2,1):0,down:S.vf>v+1?clamp((S.vf-v)*.3,.1,1):0,left:clamp(e*3.2,0,1),right:clamp(-e*3.2,0,1),hand:0};
}

/* ---------- Corrida com amigos ---------- */
const outros=new Map(),ATRASO=140; // ms: os outros carros são mostrados um pouco no passado, para o movimento sair liso
const grade=id=>[-5-4*floor(id/2),id%2?1.4:-1.4]; // largada em duas filas
let envio=0;
function largaOnline(){
  abre('count');const[i,o]=grade(Rede.eu);place(i,o);S.prog=i;outros.clear();
  for(const j of Rede.js)if(j.id!=Rede.eu){const[k,l]=grade(j.id),p=side(wrap(k),l);outros.set(j.id,{b:[],x:p.x,y:p.y,z:p.z,h:atan2(T[wrap(k)].x,T[wrap(k)].z),vf:0,st:0,prog:k,giro:0,visto:0})}
  trocaCarro();$('sala').hidden=$('result').hidden=true;$('hud').classList.add('online');$('hud').classList.remove('fim');$('sair').textContent='Sair da sala';
}
function trocaCarro(){ // cada um dirige a Kombi da cor do seu lugar
  const novo=online?kombiDe(Rede.eu,true):frota[0];if(novo!==car){car=novo;snap=true}
  for(const g of frota)if(g){g.visible=g===car;if(g.placa)g.placa.visible=g!==car}
}
function moveOutros(dt){
  if(!online||mode=='menu')return;const agora=Rede.agora();
  for(const[id,o]of outros){
    const b=o.b,t=agora-ATRASO,g=kombiDe(id);
    if(b.length){
      while(b.length>2&&b[1][0]<=t)b.shift();const a=b[0],c=b[1];
      if(c&&t>=a[0]){const u=min(1,(t-a[0])/max(1,c[0]-a[0])),q=k=>lerp(a[k],c[k],u);o.x=q(1);o.y=q(2);o.z=q(3);o.h=a[4]+atan2(sin(c[4]-a[4]),cos(c[4]-a[4]))*u;o.vf=q(5);o.st=q(6);
        if(t>c[0])segue(o,c,t)}
      else if(!c&&t>=a[0])segue(o,a,t);
    }
    o.giro+=o.vf*dt/.33;const e=T[wrap(round(o.prog))];g.visible=true;g.position.set(o.x,o.y,o.z);g.rotation.set(-Math.atan(e.g)*(sin(o.h)*e.x+cos(o.h)*e.z),o.h,0);g.rodas.forEach(r=>r.o.rotation.set(o.giro,r.f?-o.st*.45:0,0));
    const j=Rede.js.find(j=>j.id==id);if(j)etiqueta(g,j.nome);if(g.placa)g.placa.visible=true;
  }
  envio+=dt;if(envio>=.05){envio%=.05;Rede.posicao([S.x,S.y,S.z,atan2(sin(S.h),cos(S.h)),S.vf,S.steer,S.prog])}
}
function segue(o,a,t){const d=min(250,t-a[0])/1000;o.x=a[1]+sin(a[4])*a[5]*d;o.y=a[2];o.z=a[3]+cos(a[4])*a[5]*d;o.h=a[4];o.vf=t-a[0]>250?0:a[5];o.st=a[6]} // sem notícia nova: segue reto por até 0,25 s
function empurra(){ // cada carro vale dois círculos; cada navegador afasta só o próprio
  const agora=Rede.agora();
  for(const[id,o]of outros){
    if(Rede.res.some(r=>r.id==id)||(o.visto&&agora-o.visto>2000)||hypot(o.x-S.x,o.z-S.z)>4.5)continue;
    for(const m of[1.1,-1.1])for(const n of[1.1,-1.1]){
      let dx=S.x+sin(S.h)*m-o.x-sin(o.h)*n,dz=S.z+cos(S.h)*m-o.z-cos(o.h)*n,d=hypot(dx,dz);if(d>=1.8)continue;
      if(d<.01){dx=T[S.i].z*(Rede.eu<id?1:-1);dz=-T[S.i].x*(Rede.eu<id?1:-1);d=1}else{dx/=d;dz/=d}
      const f=(1.8-min(d,1.8))*.12+.002;S.x+=dx*f;S.z+=dz*f;const vn=(S.vx-sin(o.h)*o.vf)*dx+(S.vz-cos(o.h)*o.vf)*dz;if(vn<0){S.vx-=dx*vn*.55;S.vz-=dz*vn*.55}
    }
  }
}
function ordem(){ // quem já chegou, por tempo; depois, por progresso na pista
  const p=j=>j.id==Rede.eu?S.prog:outros.has(j.id)?outros.get(j.id).prog:-1e9,t=j=>{const r=Rede.res.find(r=>r.id==j.id);return r?r.tempo:j.id==Rede.eu&&mode=='fim'?S.t:1e9};
  return[...Rede.js].sort((a,b)=>t(a)-t(b)||p(b)-p(a));
}
const lugar=()=>ordem().findIndex(j=>j.id==Rede.eu)+1;
function chegada(){mode='fim';for(const k in key)key[k]=0;fichaT=0;$('hud').classList.add('fim');say('Chegada!',2);Rede.chegou(S.t);mostraResultado()}
function mostraResultado(){
  if(mode!='fim')return;$('result').hidden=false;$('rt').textContent='Você chegou em '+lugar()+'º';
  $('rl').replaceChildren(...ordem().map(j=>{const r=Rede.res.find(r=>r.id==j.id);return linha(j,r?fmt(r.tempo):j.id==Rede.eu?fmt(S.t):'na pista')}));
  $('rvolta').hidden=!Rede.anfitriao;$('respera').hidden=Rede.anfitriao;
}
function linha(j,fim){const l=document.createElement('li'),c=document.createElement('i'),n=document.createElement('span'),f=document.createElement('span');c.style.background=PONTOS[j.id];n.textContent=j.nome+(j.id==Rede.eu?' (você)':'');f.textContent=fim;l.append(c,n,f);return l}

/* ---------- Sala ---------- */
const avisa=(t,erro)=>{$('saviso').textContent=t||'';$('saviso').classList.toggle('erro',!!erro)};
function telaSala(){
  const f=Rede.fase,dentro=f=='sala',lig=f=='conectando';$('menu').hidden=true;$('hud').hidden=true;$('result').hidden=true;$('sala').hidden=false;
  $('entrada').hidden=dentro;$('espera').hidden=!dentro;for(const i of['criar','entrar','nome','codigo'])$(i).disabled=lig;
  if(!dentro)return;const so=Rede.js.length<2;$('scod').textContent=Rede.codigo;$('slista').replaceChildren(...Rede.js.map(j=>linha(j,j.id?'':'anfitrião')));
  $('comecar').hidden=!Rede.anfitriao;$('comecar').disabled=so;$('copiar').hidden=location.protocol=='file:';
  avisa(!Rede.anfitriao?'Esperando o anfitrião começar.':so?'Mande o código para seus amigos. A corrida começa com 2 a 4 jogadores.':'');
}
function abreSala(){avisa('');telaSala();$('nome').focus()}
function fechaSala(){Rede.sair();online=false;outros.clear();trocaCarro();$('sala').hidden=$('result').hidden=true;$('hud').classList.remove('online','fim');$('sair').textContent='Menu';menu()}
const guardaNome=()=>{try{localStorage.setItem('jundiai-nome',$('nome').value.trim())}catch(e){}};
const codigoLimpo=t=>t.toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);
function entraSala(){const c=codigoLimpo($('codigo').value);if(c.length<4){avisa('O código tem 4 letras.',true);$('codigo').focus();return}guardaNome();Rede.entrar(c,$('nome').value);if(Rede.fase=='conectando'){avisa('Entrando na sala');telaSala()}}
Rede.ev.sala=()=>{
  online=true;for(const id of[...outros.keys()])if(!Rede.js.some(j=>j.id==id)){outros.delete(id);if(frota[id])frota[id].visible=false}
  if(Rede.fase=='corrida'){mostraResultado();return}
  if(mode!='menu'){outros.clear();$('hud').classList.remove('online','fim');menu()}
  trocaCarro();telaSala();const js=Rede.js;setTimeout(()=>{if(online)for(const j of js)kombiDe(j.id)},50); // monta os carros antes da largada
};
Rede.ev.larga=largaOnline;Rede.ev.res=mostraResultado;
Rede.ev.pos=(id,d)=>{const o=outros.get(id);if(!o||(o.b.length&&d[0]<=o.b[o.b.length-1][0]))return;o.b.push(d);if(o.b.length>40)o.b.shift();o.prog=d[7];o.visto=Rede.agora()};
Rede.ev.fim=motivo=>{fechaSala();telaSala();avisa(motivo,true)};
$('amigos').onclick=abreSala;$('criar').onclick=()=>{guardaNome();Rede.criar($('nome').value);if(Rede.fase=='conectando'){avisa('Criando a sala');telaSala()}};
$('entrar').onclick=entraSala;$('codigo').onkeydown=e=>{if(e.key=='Enter')entraSala()};$('comecar').onclick=()=>Rede.comecar();$('rvolta').onclick=()=>Rede.voltar();
$('sfecha').onclick=$('ssair').onclick=$('rsair').onclick=()=>fechaSala();
$('copiar').onclick=async()=>{const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('sala',Rede.codigo);try{await navigator.clipboard.writeText(u.href);avisa('Link copiado.')}catch(e){avisa(u.href)}};
try{$('nome').value=localStorage.getItem('jundiai-nome')||''}catch(e){}
const convite=codigoLimpo(new URLSearchParams(location.search).get('sala')||'');

/* ---------- Som ---------- */
let ac,eng,eng2,eg,ng,sound=true;
function audio(){if(ac){ac.resume();return}try{ac=new(window.AudioContext||webkitAudioContext)();const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=620;eg=ac.createGain();eg.gain.value=0;eng=ac.createOscillator();eng.type='sawtooth';eng2=ac.createOscillator();eng2.type='square';eng.connect(f);eng2.connect(f);f.connect(eg);eg.connect(ac.destination);eng.start();eng2.start();const b=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const n=ac.createBufferSource();n.buffer=b;n.loop=true;const bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1300;bp.Q.value=2;ng=ac.createGain();ng.gain.value=0;n.connect(bp);bp.connect(ng);ng.connect(ac.destination);n.start()}catch(e){ac=null}}
function hum(){if(!ac)return;const on=sound&&(mode=='race'||mode=='count'||mode=='tour'||mode=='fim')&&!document.hidden,v=abs(S.vf),g=v<11?0:v<20?1:v<31?2:3,lo=[0,7,15,24][g],hi=[11,20,31,60][g],r=52+92*clamp((v-lo)/(hi-lo),0,1),n=ac.currentTime;eng.frequency.setTargetAtTime(r,n,.05);eng2.frequency.setTargetAtTime(r/2,n,.05);eg.gain.setTargetAtTime(on?(key.up?.06:.033):0,n,.06);ng.gain.setTargetAtTime(on?clamp((abs(S.slip)-3)*.018,0,.1):0,n,.05)}

/* ---------- Painel ---------- */
const mc=$('mapa').getContext('2d');let mp,mfundo,fichaI=null,fichaT=0,GAT=[];
function preparaPainel(){
  const X=P.map(p=>p.x),Z=P.map(p=>p.z),x0=min(...X),z0=min(...Z),s=min(216/(max(...X)-x0),348/(max(...Z)-z0)),ox=(248-(max(...X)-x0)*s)/2,oz=(380-(max(...Z)-z0)*s)/2;mp=(x,z)=>[ox+(x-x0)*s,oz+(z-z0)*s];
  mfundo=document.createElement('canvas');mfundo.width=248;mfundo.height=380;const c=mfundo.getContext('2d');c.beginPath();c.rect(0,0,248,380);c.clip();c.strokeStyle='#ffffff30';c.lineWidth=3;for(const r of CID.ruas){c.beginPath();for(let i=0;i<r.p.length;i+=2)c.lineTo(...mp(r.p[i],r.p[i+1]));c.stroke()}c.strokeStyle='#6fb2ff';c.lineWidth=5;for(const r of CID.rio){c.beginPath();for(let i=0;i<r.length;i+=2)c.lineTo(...mp(r[i],r[i+1]));c.stroke()}
  c.strokeStyle='#fff';c.lineWidth=9;c.lineJoin='round';c.beginPath();P.forEach((p,i)=>i%3||c.lineTo(...mp(p.x,p.z)));c.closePath();c.stroke();
  for(const f of FATOS){const b=CID.marcos[f[0]],[x,z]=mp(b[0],b[1]);c.fillStyle='#ffd84a';c.fillRect(x-6,z-6,12,12)}
  GAT=FATOS.map(f=>{const b=CID.marcos[f[0]];let m=1e9,k=0;P.forEach((p,i)=>{if(f[0]=='catedral'&&i>N/2)return;const d=hypot(p.x-b[0],p.z-b[1]);if(d<m){m=d;k=i}});return[f[0]=='catedral'?wrap(-2):wrap(k-26),f]});
  // marcos vizinhos: adianta a ficha do primeiro, para dar tempo de ler
  GAT.sort((a,b)=>a[0]-b[0]);for(let i=GAT.length-3;i>=0;i--)GAT[i][0]=min(GAT[i][0],GAT[i+1][0]-42);
}
function painel(){
  $('kmh').textContent=round(abs(S.vf)*3.6);const tour=mode=='tour';$('tempos').hidden=tour;$('hud').classList.toggle('corrida',!tour);$('agora').textContent=fmt(S.t);$('volta').textContent='Volta '+(S.lap+1);$('melhor').textContent=best==null?'Sem recorde':'Melhor '+fmt(best);if(online){$('volta').textContent='Volta '+min(S.lap+1,Rede.VOLTAS)+' de '+Rede.VOLTAS;$('melhor').textContent=lugar()+'º de '+Rede.js.length}
  const n=CID.nomes[P[S.i].rua];if($('ruan').textContent!=n)$('ruan').textContent=n;$('ruai').textContent='Centro, '+round(P[S.i].y+700)+' m de altitude';
  const back=S.vf>4&&sin(S.h)*T[S.i].x+cos(S.h)*T[S.i].z<-.3,m=mode=='count'?(count>3?'Prepare-se':String(Math.ceil(count))):noteT>0?note:back?'Contramão':'';if($('msg').textContent!=m)$('msg').textContent=m;
  for(const[k,f]of GAT){let d=S.i-k;if(d<-N/2)d+=N;if(d>=0&&d<12&&fichaI!=f&&mode!='count'&&mode!='fim'){fichaI=f;fichaT=tour?14:7;$('fn').textContent=f[1];$('ft').textContent=f[2]}}
  $('ficha').classList.toggle('fora',fichaT<=0);
  mc.clearRect(0,0,248,380);mc.drawImage(mfundo,0,0);const dot=(x,z,c)=>{mc.fillStyle=c;mc.strokeStyle='#1d2b66';mc.lineWidth=4;mc.beginPath();mc.arc(...mp(x,z),11,0,7);mc.fill();mc.stroke()};if(ghost.visible)dot(ghost.position.x,ghost.position.z,'#aebcf0');if(online)for(const[id,o]of outros)dot(o.x,o.z,PONTOS[id]);dot(S.x,S.z,PONTOS[online?Rede.eu:0]);
}

/* ---------- Balanço da carroceria: só visual ---------- */
const mola={arf:[0,0],rol:[0,0],alt:[0,0]};let vfA=0;
function balanca(dt){
  if(calm||dt<=0)return;const a=clamp((S.vf-vfA)/dt,-26,26);vfA=S.vf;if(snap||mode=='menu'){for(const k in mola)mola[k]=[0,0];fumaca.limpa()}
  const vai=(k,alvo)=>{const m=mola[k];m[1]+=((alvo-m[0])*150-m[1]*12)*dt;m[0]+=m[1]*dt;return m[0]},c=car.corpo;
  c.rotation.x=clamp(vai('arf',-a*.0014),-.045,.045);c.rotation.z=clamp(vai('rol',-S.steer*clamp(S.vf/20,-1,1)*.04),-.06,.06);
  const y=clamp(vai('alt',-abs(a)*.002),-.07,.05);c.scale.set(1-y*.35,1+y,1-y*.35);
  fumaca.passo(dt,(mode=='race'||mode=='tour')&&abs(S.slip)>3&&abs(S.vf)>3,S);
}

/* ---------- Câmera e desenho ---------- */
let cy=0,ch=0,snap=true,acc=0,last=0,frame=0,tm=0;
function render(dt){
  tm+=dt;const t=T[S.i],roll=clamp(S.slip*.01,-.06,.06),pitch=-Math.atan(t.g)*(sin(S.h)*t.x+cos(S.h)*t.z);car.position.set(S.x,S.y,S.z);car.rotation.set(pitch,S.h,roll);
  car.rodas.forEach(r=>r.o.rotation.set(S.giro,r.f?-S.steer*.45:0,0));car.luz.emissiveIntensity=key.down&&mode=='race'?2:.25;
  balanca(dt);
  ghost.visible=false;if(mode=='race'&&!online&&S.running&&bestRun){const f=S.t*10,i=floor(f),a=bestRun[i],b=bestRun[i+1];if(a&&b){const u=f-i;ghost.position.set(lerp(a[0],b[0],u),lerp(a[1],b[1],u),lerp(a[2],b[2],u));ghost.rotation.y=a[3]+atan2(sin(b[3]-a[3]),cos(b[3]-a[3]))*u;ghost.visible=hypot(ghost.position.x-S.x,ghost.position.z-S.z)>4}}
  let fov;
  if(mode=='menu'){ // retrato do carro com a Catedral ao fundo
    const a=calm?0:sin(tm*.12)*.07,b=CID.marcos.catedral,dx=b[0]-S.x,dz=b[1]-S.z,l=hypot(dx,dz),ux=dx/l,uz=dz/l,x=S.x-(ux*cos(a)-uz*sin(a))*8.6,z=S.z-(uz*cos(a)+ux*sin(a))*8.6;cam.position.set(x,max(S.y+1.5,H(x,z)+1),z);cam.lookAt(S.x+ux*20,S.y+5.3,S.z+uz*20);fov=innerWidth>innerHeight?52:66;
    innerWidth>760?cam.setViewOffset(innerWidth,innerHeight,-innerWidth*.2,0,innerWidth,innerHeight):cam.setViewOffset(innerWidth,innerHeight,0,innerHeight*.22,innerWidth,innerHeight);snap=true;
  }else{
    if(cam.view&&cam.view.enabled)cam.clearViewOffset();const e=snap?1:1-exp(-dt*5.5);ch+=atan2(sin(S.h-ch),cos(S.h-ch))*e;const R=7;let x=S.x-sin(ch)*R,z=S.z-cos(ch)*R;
    const[d,k]=perto(x,z,40);if(k>=0){const o=-(x-P[k].x)*T[k].z+(z-P[k].z)*T[k].x,m=P[k].w+1.7;if(abs(o)>m){const c=(abs(o)-m)*Math.sign(o);x+=T[k].z*c;z-=T[k].x*c}}
    const g=max(S.y+2.75,H(x,z)+1.1);cy=snap?g:lerp(cy,g,1-exp(-dt*9));snap=false;cam.position.set(x,cy,z);cam.lookAt(S.x+sin(ch)*7,S.y+1.35+t.g*(sin(ch)*t.x+cos(ch)*t.z)*5,S.z+cos(ch)*7);fov=58+clamp(S.vf,0,54)*.3;
  }
  if(abs(fov-cam.fov)>.05){cam.fov=fov;cam.updateProjectionMatrix()}
  ceu.position.set(cam.position.x,cam.position.y-60,cam.position.z);const fx=mode=='menu'?0:sin(S.h)*48,fz=mode=='menu'?0:cos(S.h)*48,b=CID.marcos.catedral,q=170/sun.shadow.mapSize.x*8,X=mode=='menu'?(S.x+b[0])/2:S.x+fx,Z=mode=='menu'?(S.z+b[1])/2:S.z+fz;sun.target.position.set(round(X/q)*q,S.y,round(Z/q)*q);sun.position.copy(sun.target.position).addScaledVector(SOL,200);
  if(mode!='menu'&&frame++%2==0)painel();renderer.render(scene,cam);
}
let soma=0,qtd=0;
function loop(now){
  const real=(now-last)/1000||0,dt=min(.05,real);last=now;acc+=dt;const DT=1/120;
  if(real<.5&&!document.hidden){soma+=real;if(++qtd==90){if(soma/90>.027&&nitidez>.75){nitidez=max(.75,nitidez*.8);renderer.setPixelRatio(nitidez);fit()}soma=qtd=0}} // reduz a nitidez se a placa não acompanhar
  if(mode=='count'){if(online)count=(Rede.quando-Rede.agora())/1000;else count-=dt;if(count<=0){mode='race';say('Vai!',.9)}}noteT-=dt;fichaT-=dt;
  moveOutros(dt);if(online&&mode=='race')S.t=(Rede.agora()-Rede.quando)/1000;
  while(acc>=DT){acc-=DT;if(mode=='race'){step(DT,key);if(online)empurra()}else if(mode=='fim')step(DT,pilot(9));else if(mode=='tour')step(DT,pilot(11.5))}
  hum();render(dt);requestAnimationFrame(loop);
}
const abre=m=>{for(const k in key)key[k]=0;restart();mode=m;count=3;noteT=fichaT=0;snap=true;$('menu').hidden=true;$('hud').hidden=false;document.activeElement.blur();audio()};
function rescue(){if(mode!='race')return;place(S.i);snap=true}
function menu(){mode='menu';place(2,-1.2);S.h+=.5;$('menu').hidden=false;$('hud').hidden=true}
const K={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'hand'};
addEventListener('keydown',e=>{if(e.code=='Escape'){$('guia').hidden=true;if(!$('sala').hidden&&Rede.fase=='fora')fechaSala();return}if(mode!='race'&&mode!='count')return;if(e.code=='KeyR'&&!e.repeat)rescue();const k=K[e.code];if(k&&!(e.code=='Space'&&e.target.tagName=='BUTTON')){key[k]=1;e.preventDefault()}});
addEventListener('keyup',e=>{const k=K[e.code];if(k)key[k]=0});addEventListener('blur',()=>{for(const k in key)key[k]=0});
document.querySelectorAll('[data-k]').forEach(b=>{const set=v=>e=>{e.preventDefault();key[b.dataset.k]=v;b.classList.toggle('on',!!v)};b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);set(1)(e)};b.onpointerup=b.onpointercancel=set(0)});
$('view').addEventListener('contextmenu',e=>e.preventDefault());
$('correr').onclick=()=>abre('count');$('passeio').onclick=()=>abre('tour');$('voltar').onclick=()=>{rescue();$('voltar').blur()};$('sair').onclick=()=>online?fechaSala():menu();
$('abre').onclick=()=>{$('guia').hidden=false;$('fechar').focus()};$('fechar').onclick=()=>{$('guia').hidden=true;$('abre').focus()};
$('som').onclick=()=>{sound=!sound;$('som').textContent=sound?'Som ligado':'Som desligado';$('som').setAttribute('aria-pressed',sound);$('som').blur()};
const fit=()=>{renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};addEventListener('resize',fit);fit();
const hot=window.claude&&window.claude.hot;
carrega().then(()=>{preparaPainel();const ini=d=>{$('carga').hidden=true;$('acoes').hidden=false;menu();if(d&&d.S){abre('count');Object.assign(S,d.S);rec=d.rec||[]}else if(convite){$('codigo').value=convite;abreSala()}requestAnimationFrame(loop)};
  if(hot&&hot.snapshot)hot.snapshot(()=>mode=='race'&&!online?{S:{...S},rec}:{});hot&&hot.ready?hot.ready(ini):ini(hot&&hot.data)
}).catch(e=>{console.error(e);falha('Não foi possível carregar a cidade ('+e.message+'). Recarregue a página para tentar de novo.')});
}
