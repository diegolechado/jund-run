/* Atualiza prédios e lugares de assets/cidade.json com dados abertos. Pista, ruas e relevo não mudam.
   Uso: node ferramentas/atualiza.js   (baixa ~75 MB na primeira vez; guarda em ferramentas/dados/)
   Fontes: OpenStreetMap (ODbL) e Microsoft Global ML Building Footprints (ODbL). */
const fs=require('fs'),path=require('path'),zlib=require('zlib'),rl=require('readline'),{Readable}=require('stream');
const {hypot,abs,min,max,round,floor,ceil,cos,PI}=Math;
const ARQ=path.join(__dirname,'../assets/cidade.json'),DADOS=path.join(__dirname,'dados'),CAIXA=[-23.1995,-46.8925,-23.1805,-46.8745],LA=-23.19,LO=-46.883;
const xy=(lon,lat)=>[(lon-LO)*111320*cos(LA*PI/180),-(lat-LA)*110750];
const ESP=['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter'];

async function guarda(nome,busca){const f=path.join(DADOS,nome);if(!fs.existsSync(f)){fs.mkdirSync(DADOS,{recursive:true});fs.writeFileSync(f,JSON.stringify(await busca()))}return JSON.parse(fs.readFileSync(f,'utf8'))}
async function osm(){
  const b=CAIXA.join(),q=`[out:json][timeout:40];(way["building"](${b});nwr["name"][~"^(shop|amenity|office|tourism|craft|healthcare)$"~"."](${b}););out tags geom;`;
  for(const u of ESP)try{const r=await fetch(u,{method:'POST',headers:{'User-Agent':'corrida-mapa/1.0'},body:new URLSearchParams({data:q}),signal:AbortSignal.timeout(50000)}),j=await r.json();if(j.elements.length)return j.elements}catch(e){console.log('sem resposta:',u)}
  throw Error('OpenStreetMap indisponível; tente mais tarde');
}
async function microsoft(){
  const l=(await(await fetch('https://minedbuildings.z5.web.core.windows.net/global-buildings/dataset-links.csv')).text()).split('\n').find(l=>l.startsWith('Brazil,210311103,')),r=await fetch(l.split(',')[2]),o=[];
  for await(const s of rl.createInterface({input:Readable.fromWeb(r.body).pipe(zlib.createGunzip())})){const m=/\[\[\[?(-?[\d.]+), ?(-?[\d.]+)/.exec(s);if(m&&m[2]>CAIXA[0]&&m[2]<CAIXA[2]&&m[1]>CAIXA[1]&&m[1]<CAIXA[3])o.push(JSON.parse(s).geometry.coordinates[0])}
  return o;
}

/* ---------- Geometria ---------- */
const area=P=>abs(P.reduce((s,a,i)=>{const b=P[(i+1)%P.length];return s+a[0]*b[1]-b[0]*a[1]},0))/2;
const centro=P=>[P.reduce((s,p)=>s+p[0],0)/P.length,P.reduce((s,p)=>s+p[1],0)/P.length];
const dentro=(P,x,z)=>{let k=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>z)!=(P[j][1]>z)&&x<(P[j][0]-P[i][0])*(z-P[i][1])/(P[j][1]-P[i][1])+P[i][0])k=!k;return k};
const aberto=P=>{const a=P[0],b=P.at(-1);return a[0]==b[0]&&a[1]==b[1]?P.slice(0,-1):P};
const acaso=(x,z,k=0)=>{const s=Math.sin(round(x)*12.9898+round(z)*78.233+k*37.719)*43758.5453;return s-floor(s)}; // sempre igual para o mesmo lugar
function caixa(P){let m=null;P.forEach((a,i)=>{const b=P[(i+1)%P.length],l=hypot(b[0]-a[0],b[1]-a[1]);if(l<2)return;const ux=(b[0]-a[0])/l,uy=(b[1]-a[1])/l,U=P.map(q=>q[0]*ux+q[1]*uy),W=P.map(q=>-q[0]*uy+q[1]*ux),u0=min(...U),u1=max(...U),v0=min(...W),v1=max(...W),A=(u1-u0)*(v1-v0);if(!m||A<m.A)m={A,ux,uy,u0,u1,v0,v1}});return m}
const corta=(P,f)=>{const o=[];P.forEach((a,i)=>{const b=P[(i+1)%P.length],x=f(a),y=f(b);if(x>=0)o.push(a);if(x>=0!=y>=0){const t=x/(x-y);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}});return o};
const reta=(P,e)=>{ // remove pontos quase alinhados
  let o=P.slice(),m=true;while(m&&o.length>3){m=false;for(let i=0;i<o.length;i++){const a=o[(i+o.length-1)%o.length],b=o[i],c=o[(i+1)%o.length],l=hypot(c[0]-a[0],c[1]-a[1]);if(hypot(b[0]-a[0],b[1]-a[1])<.4||(l>.01&&abs((c[0]-a[0])*(a[1]-b[1])-(a[0]-b[0])*(c[1]-a[1]))/l<e)){o.splice(i,1);m=true;break}}}return o};
// quadra inteira num contorno só: divide em lotes. O contorno de fora é real; a divisão interna é estimada.
function lotes(P,o=[]){
  const A=area(P),c=P.length>2&&caixa(P);if(!c||A<25)return o;const U=c.u1-c.u0,W=c.v1-c.v0,L=max(U,W);
  if(L<24||A<240){o.push(P);return o}
  const g=centro(P),eu=U>=W,t=.42+.16*acaso(...g),k=(eu?c.u0:c.v0)+L*t,f=q=>(eu?q[0]*c.ux+q[1]*c.uy:-q[0]*c.uy+q[1]*c.ux)-k;lotes(corta(P,f),o);lotes(corta(P,q=>-f(q)),o);return o;
}

(async()=>{
  const c=JSON.parse(fs.readFileSync(ARQ,'utf8')),[el,ms]=await Promise.all([guarda('osm.json',osm),guarda('microsoft.json',microsoft)]);
  const NR=c.rota.length,R=c.rota.map((r,i)=>{const a=c.rota[(i+NR-1)%NR],b=c.rota[(i+1)%NR],l=hypot(b[0]-a[0],b[2]-a[2]);return[r[0],r[2],r[3]+2.45,-(b[2]-a[2])/l,(b[0]-a[0])/l]}),V=[];c.ruas.forEach(s=>{for(let i=0;i+3<s.p.length;i+=2){const[a,b,d,e]=s.p.slice(i,i+4),l=hypot(d-a,e-b)||1,n=max(1,ceil(l/2));for(let k=0;k<n;k++)V.push([a+(d-a)*k/n,b+(e-b)*k/n,s.w+2.35,-(e-b)/l,(d-a)/l])}});
  const G=new Map(),K=16,ch=(a,b)=>a*10000+b;[...R,...V].forEach(p=>{const k=ch(floor(p[0]/K),floor(p[1]/K));(G.get(k)||G.set(k,[]).get(k)).push(p)});
  const invade=(x,z)=>{let m=null;const i=floor(x/K),j=floor(z/K);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const p of G.get(ch(i+a,j+b))||[]){const d=hypot(x-p[0],z-p[1])-p[2];if(d<0&&(!m||d<m.d))m={d,p}}return m};
  const pista=(x,z)=>{let m=1e9;for(const p of R)m=min(m,hypot(x-p[0],z-p[1]));return m};
  const empurra=q=>{let[x,z]=q;for(let k=0;k<4;k++){const m=invade(x,z);if(!m)break;const d=hypot(x-m.p[0],z-m.p[1])||.01,f=(m.p[2]+.02)/d;x=m.p[0]+(x-m.p[0])*f;z=m.p[1]+(z-m.p[1])*f}return[x,z]};
  const ajusta=P=>{const o=[];P.forEach((a,i)=>{const b=P[(i+1)%P.length],n=max(1,ceil(hypot(b[0]-a[0],b[1]-a[1])/2.5));for(let k=0;k<n;k++)o.push(empurra([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]))});return reta(o,.3)};

  /* ---------- Marcos novos: caixa em volta do contorno real ---------- */
  const marca=(n,P)=>{const b=caixa(P),cu=(b.u0+b.u1)/2,cv=(b.v0+b.v1)/2;c.marcos[n]=[cu*b.ux-cv*b.uy,cu*b.uy+cv*b.ux,b.ux,b.uy,b.u1-b.u0,b.v1-b.v0].map(v=>+v.toFixed(2))};
  const geo=e=>aberto(e.geometry.filter(Boolean).map(g=>xy(g.lon,g.lat))),NOVOS={'Cine Marabá':'maraba','Câmara Municipal de Jundiaí':'camara','Pinacoteca Diógenes Duarte Paes':'pinacoteca'};
  for(const e of el)if(e.type=='way'&&NOVOS[e.tags.name]){ // na Pinacoteca o mapa traz o terreno: usa o maior prédio dentro dele
    const P=geo(e),d=ms.map(m=>aberto(m).map(q=>xy(...q))).filter(q=>dentro(P,...centro(q))).sort((a,b)=>area(b)-area(a))[0];marca(NOVOS[e.tags.name],e.tags.tourism=='museum'&&d&&area(d)>200?d:P)}

  /* ---------- Ocupação do solo, em metros ---------- */
  const oc=new Set(),pt=(x,z)=>floor(x)*20000+floor(z),pinta=P=>{const X=P.map(p=>p[0]),Z=P.map(p=>p[1]);for(let x=floor(min(...X));x<=max(...X);x++)for(let z=floor(min(...Z));z<=max(...Z);z++)if(dentro(P,x+.5,z+.5))oc.add(pt(x,z))};
  const cheio=P=>{const X=P.map(p=>p[0]),Z=P.map(p=>p[1]);let n=0,k=0;for(let x=floor(min(...X));x<=max(...X);x++)for(let z=floor(min(...Z));z<=max(...Z);z++)if(dentro(P,x+.5,z+.5)){n++;if(oc.has(pt(x,z)))k++}return n?k/n:1};
  const FOLGA={pinacoteca:0,catedral:3};for(const n in c.marcos){const[x,z,a,b,w,d]=c.marcos[n],f=FOLGA[n]??1;pinta([[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{const u=i*(w/2+f),v=j*(d/2+f);return[x+u*a-v*b,z+u*b+v*a]}))}
  for(const p of c.pracas){const P=[];for(let i=0;i<p.p.length;i+=2)P.push([p.p[i],p.p[i+1]]);if(area(P)<30000)pinta(P)}
  for(const r of c.rio)for(let i=0;i+3<r.length;i+=2){const[a,b,d,e]=r.slice(i,i+4),l=hypot(d-a,e-b)||1,nx=-(e-b)/l*7,nz=(d-a)/l*7;pinta([[a+nx,b+nz],[d+nx,e+nz],[d-nx,e-nz],[a-nx,b-nz]])}
  const posto=el.find(e=>e.type=='way'&&e.tags.amenity=='fuel'&&pista(...centro(geo(e)))<45);const terreno=P=>{const g=centro(P);pinta(P.map(q=>{const d=hypot(q[0]-g[0],q[1]-g[1]),f=(d+7)/d;return[g[0]+(q[0]-g[0])*f,g[1]+(q[1]-g[1])*f]}))};if(posto)terreno(geo(posto));for(const e of el)if(e.tags.name=='Pinacoteca Diógenes Duarte Paes'&&e.type=='way')pinta(geo(e));

  /* ---------- Prédios: primeiro o OpenStreetMap, depois a Microsoft ---------- */
  const B=[],perto=P=>pista(...centro(P))<250;
  // rua que passa por dentro de um contorno: a pista tem prioridade
  const rua=P=>{const X=P.map(p=>p[0]),Z=P.map(p=>p[1]);for(let i=floor(min(...X)/K);i<=max(...X)/K;i++)for(let j=floor(min(...Z)/K);j<=max(...Z)/K;j++)for(const p of G.get(ch(i,j))||[])if(dentro(P,p[0],p[1]))return p;return null};
  const poe=(P,lv,fonte,n=0)=>{const Q=ajusta(P);{const r=Q.length>2&&rua(Q);if(r){ // o contorno juntou os dois lados da rua: separa
      if(n<6)for(const s of[1,-1]){const T=corta(P,q=>s*((q[0]-r[0])*r[3]+(q[1]-r[1])*r[4])-r[2]);if(T.length>2&&area(T)>22)poe(T,lv,fonte,n+1)}return}}
    if(Q.length<3||area(Q)<22||area(Q)>area(P)*1.25)return;const g=centro(Q);if(invade(...g)&&dentro(Q,...g))return;B.push({p:Q,lv,fonte});pinta(Q)};
  for(const e of el){if(e.type!='way'||!e.tags.building||e.tags.building=='roof'||Object.values(NOVOS).includes(NOVOS[e.tags.name]))continue;const P=geo(e);if(P.length<3||!perto(P)||cheio(P)>.5)continue;const n=parseInt(e.tags['building:levels']);poe(P,n>0?n:0,'osm')}
  for(const m of ms){const T=aberto(m).map(q=>xy(...q));if(T.length<3||!perto(T)&&area(T)<5000)continue;for(const P of lotes(reta(T,.4)))if(perto(P)&&cheio(P)<.35)poe(P,0,'ms')}

  /* ---------- Andares: o valor do mapa ou a média dos vizinhos conhecidos ----------
     No mapa, quase só prédio alto tem andar anotado; por isso a média puxa para sobrado (2 andares). */
  const sei=B.filter(b=>b.lv).map(b=>({g:centro(b.p),lv:b.lv,A:area(b.p)}));
  for(const b of B){if(b.lv){b.real=1;continue}const g=centro(b.p),A=area(b.p),v=sei.map(s=>[hypot(s.g[0]-g[0],s.g[1]-g[1]),s]).sort((a,b)=>a[0]-b[0]).slice(0,5);let s=.16,w=.08;for(const[d,q]of v){const k=1/(15+d)*(A/q.A>.4&&A/q.A<2.5?2:1);s+=min(q.lv,8)*k;w+=k}
    b.lv=max(1,round(s/w+(acaso(...g,1)-.5)*1.3));if(A<70)b.lv=min(b.lv,2);else if(A<140)b.lv=min(b.lv,4)}

  /* ---------- Lugares com nome, no prédio mais próximo ---------- */
  const TIPO=t=>t.amenity=='bank'?'banco':t.shop=='department_store'||t.name=='Torra'?'magazine':t.amenity=='cafe'?'cafe':t.office=='government'?'publico':t.amenity=='school'||t.amenity=='arts_centre'?'escola':t.shop?'loja':t.office||t.name.startsWith('Loja Maçônica')?'publico':null;
  const L=[],usado=new Set(),FORA=/^(Solar|Teatro|Catedral|Igreja|Museu|Gabinete|Ponte|Buffet)/;
  for(const e of el){const n=e.tags.name,t=n&&TIPO(e.tags);if(!t||FORA.test(n)||NOVOS[n])continue;const p=e.type=='way'?centro(geo(e)):e.type=='node'?xy(e.lon,e.lat):null;if(!p||pista(...p)>45)continue;
    let m=1e9,k=-1;B.forEach((b,i)=>{if(usado.has(i)||area(b.p)<40)return;const g=centro(b.p),d=dentro(b.p,...p)?0:min(hypot(g[0]-p[0],g[1]-p[1]),...b.p.map(q=>hypot(q[0]-p[0],q[1]-p[1])));const na=pista(...b.p.reduce((a,q)=>pista(...q)<pista(...a)?q:a));if(na<16&&d<m){m=d;k=i}});
    if(m>25){console.log('sem prédio por perto:',n);continue}usado.add(k);const nome=n.replace(/ - Sede Administrativa$/,'').replace(/^Escola Estadual/,'E. E.');B[k].lugar=L.push([nome,t])}
  c.predios=B.map(b=>[b.lv,b.p.length==4&&area(b.p)<260?0:1,b.p.flat().map(v=>+v.toFixed(1)),...(b.lugar?[b.lugar-1]:[])]);c.lugares=L;
  c.posto=posto?[...centro(geo(posto)).map(v=>+v.toFixed(1)),posto.tags.name]:null;
  c.credito='Dados do mapa © colaboradores do OpenStreetMap (ODbL). Contornos: Microsoft Global ML Building Footprints (ODbL). Relevo: Mapzen/AWS Terrain Tiles.';
  fs.writeFileSync(ARQ,JSON.stringify(c));
  const h={};B.forEach(b=>h[b.lv]=(h[b.lv]||0)+1);console.log('prédios',B.length,'| OpenStreetMap',B.filter(b=>b.fonte=='osm').length,'| Microsoft',B.filter(b=>b.fonte=='ms').length,'| andares do mapa',B.filter(b=>b.real).length,'| por andares',JSON.stringify(h));console.log('lugares',L.length,L.map(l=>l.join(':')).join(', '));console.log('marcos',JSON.stringify(c.marcos),'| kB',round(fs.statSync(ARQ).size/1024));
})().catch(e=>{console.error(e.message);process.exit(1)});
