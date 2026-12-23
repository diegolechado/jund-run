'use strict';
/* Kombi "Corujinha", modelada por código. Medidas em metros: 4,10 x 1,72 x 1,95; entre-eixos 2,40.
   Frente em +z. Cores, vidros e frisos são pintados em projeções lateral, superior, dianteira e traseira. */
function fazKombi(cor='#c4271e',claro='#fbf4e2'){
  const raiz=new THREE.Group(),EIXO=[1.2,-1.2],RR=.33,ARCO=.4,F=2.05,CINTA=1.12;
  // interpolação suave por pontos [z, valor], sem ultrapassar os pontos dados
  const curva=l=>{const n=l.length,d=[],m=[];for(let i=0;i<n-1;i++)d.push((l[i+1][1]-l[i][1])/(l[i+1][0]-l[i][0]));for(let i=0;i<n;i++)m.push(i==0?d[0]:i==n-1?d[n-2]:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]));
    return z=>{if(z<=l[0][0])return l[0][1];if(z>=l[n-1][0])return l[n-1][1];let i=0;while(l[i+1][0]<z)i++;const h=l[i+1][0]-l[i][0],t=(z-l[i][0])/h,a=t*t*(3-2*t);return l[i][1]*(1-a)+l[i+1][1]*a+h*(m[i]*t*(1-t)**2-m[i+1]*t*t*(1-t))}};
  const topo=curva([[-F,.95],[-2.04,1.15],[-2.0,1.4],[-1.93,1.66],[-1.82,1.82],[-1.62,1.9],[-1.2,1.94],[0,1.95],[1.2,1.94],[1.58,1.89],[1.75,1.8],[1.86,1.62],[1.94,1.38],[2.0,1.17],[2.04,1.05],[F,.95]]);
  const base=curva([[-F,.42],[-1.9,.34],[-1.4,.3],[1.4,.3],[1.9,.34],[F,.42]]);
  const larg=curva([[-F,.62],[-2.02,.7],[-1.92,.78],[-1.7,.835],[-1.2,.86],[1.1,.86],[1.6,.835],[1.85,.77],[1.98,.69],[2.04,.6],[F,.56]]);
  const inclina=y=>(y>CINTA?-.1*((y-CINTA)/.83)**1.3:0)-(y<.5?.04*((.5-y)/.2)**2:0)+.014*exp(-(((y-CINTA)/.04)**2));
  const Zs=[];for(let i=0;i<=26;i++)Zs.push(-F+.45*(i/26)**1.6);for(let i=1;i<=40;i++)Zs.push(-F+.45+(2*F-.9)*i/40);for(let i=1;i<=26;i++)Zs.push(F-.45*(1-i/26)**1.6);
  const NL=26,NA=8,NT=9,sec=[];
  for(const z of Zs){const yt=topo(z),yb=base(z),w=larg(z),cr=.03+.03*smooth(1.2,1.85,yt),r=min(.05+.17*smooth(1.2,1.85,yt),(yt-yb)*.4),ye=yt-cr-r,l=[];
    for(let i=0;i<=NL;i++){const y=lerp(yb,ye,i/NL);l.push([w+inclina(y),y])}const xe=l[NL][0];
    for(let i=1;i<=NA;i++){const a=i/NA*PI/2;l.push([xe-r*(1-cos(a)),ye+r*sin(a)])}
    for(let i=1;i<=NT;i++){const t=i/NT;l.push([(xe-r)*(1-t),yt-cr*(1-t)**2])}
    sec.push(l)}
  const C=sec[0].length,nz=Zs.length,ver=(i,j,s)=>V(sec[i][j][0]*s,sec[i][j][1],Zs[i]);
  // normais suaves na grade inteira
  const nor=(i,j,s)=>{const a=ver(max(0,i-1),j,s),b=ver(min(nz-1,i+1),j,s),c=ver(i,max(0,j-1),s),d=j==C-1?ver(i,j-1,-s):ver(i,j+1,s);return b.sub(a).cross(d.sub(c)).multiplyScalar(-s).normalize()};
  const LZ=4.4,LX=1.9,LY=2.1; // tamanho, em metros, coberto por cada pintura
  const G={lado:[],cima:[],frente:[],tras:[]},UV={lado:p=>[p.z/LZ+.5,p.y/LY],cima:p=>[p.x/LX+.5,p.z/LZ+.5],frente:p=>[p.x/LX+.5,p.y/LY],tras:p=>[.5-p.x/LX,p.y/LY]};
  for(const s of[-1,1])for(let i=0;i<nz-1;i++)for(let j=0;j<C-1;j++){
    const q=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]],ps=q.map(a=>ver(...a,s)),ns=q.map(a=>nor(...a,s)),m=ns.reduce((a,b)=>a.clone().add(b),V(0,0,0)).normalize(),g=abs(m.x)>.62?'lado':m.y>.6?'cima':m.z>0?'frente':'tras';for(const k of[0,1,2,0,2,3])G[g].push([ps[k],ns[k]])}
  for(const[i,d]of[[0,-1],[nz-1,1]]){const n=V(0,0,d);for(const s of[-1,1])for(let j=0;j<C-1;j++){const a=ver(i,j,s),b=ver(i,j+1,s),ca=V(0,a.y,a.z),cb=V(0,b.y,b.z);G[d>0?'frente':'tras'].push(...[a,b,cb,a,cb,ca].map(p=>[p,n]))}}

  /* ---------- Pintura: coordenadas em metros, y para cima ---------- */
  const VID='#79bdd6',BORR='#1d262c',FRISO='#8d1812',CROMO='#dfe5e8';
  const tela=(w,h,lx,ly,ox)=>{const e=document.createElement('canvas');e.width=w;e.height=h;const c=e.getContext('2d');c.setTransform(w/lx,0,0,-h/ly,ox*w/lx,h);c.lineJoin=c.lineCap='round';return c};
  const ret=(c,x,y,w,h,r)=>{c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()};
  const lin=(c,k,l,p)=>{c.strokeStyle=k;c.lineWidth=l;c.beginPath();p.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.stroke()};
  const vidro=(c,x,y,w,h,r=.08)=>{ret(c,x,y,w,h,r);c.strokeStyle=BORR;c.lineWidth=.05;c.stroke();c.fillStyle=VID;c.fill();c.save();c.clip();c.fillStyle='#c4e8f3';for(const[a,b]of[[.2,.14],[.44,.05]]){const p=x+w*a;c.beginPath();c.moveTo(p,y);c.lineTo(p+b,y);c.lineTo(p+b+h*.5,y+h);c.lineTo(p+h*.5,y+h);c.fill()}c.restore()};
  const fundo=(c,l)=>{c.fillStyle=cor;c.fillRect(-l/2,0,l,LY);c.fillStyle=claro;c.fillRect(-l/2,CINTA,l,LY)};
  // laterais
  const L=tela(2048,1024,LZ,LY,LZ/2);fundo(L,LZ);lin(L,CROMO,.03,[[-2.2,CINTA],[2.2,CINTA]]);lin(L,'#b9b09a',.018,[[-1.85,1.74],[1.75,1.74]]);
  for(const[a,b]of[[-1.72,-1.0],[-.86,-.1],[.04,.78]])vidro(L,a,1.24,b-a,.38);
  L.beginPath();L.moveTo(.96,1.24);L.lineTo(1.66,1.24);L.quadraticCurveTo(1.66,1.45,1.56,1.62);L.lineTo(1.0,1.62);L.quadraticCurveTo(.96,1.62,.96,1.56);L.closePath();L.strokeStyle=BORR;L.lineWidth=.05;L.stroke();L.fillStyle=VID;L.fill();L.fillStyle='#c4e8f3';L.beginPath();L.moveTo(1.08,1.24);L.lineTo(1.2,1.24);L.lineTo(1.38,1.62);L.lineTo(1.26,1.62);L.fill();lin(L,BORR,.03,[[1.42,1.24],[1.42,1.62]]);
  for(const x of[.87,-.03,-.93]){lin(L,FRISO,.014,[[x,.38],[x,CINTA-.02]]);lin(L,'#c9bfa8',.014,[[x,CINTA+.02],[x,1.72]])}for(const x of[.97,.08])lin(L,CROMO,.035,[[x,1.02],[x+.14,1.02]]);
  for(let i=0;i<7;i++)lin(L,FRISO,.022,[[-1.42-i*.06,.9],[-1.42-i*.06,1.04]]);
  L.globalCompositeOperation='destination-out';for(const z of EIXO){L.beginPath();L.arc(z,RR,ARCO,0,7);L.fill()}L.globalCompositeOperation='source-over';
  // teto
  const K=tela(256,512,LX,LZ,LX/2);K.fillStyle=claro;K.fillRect(-LX,0,LX*2,LZ);
  // dianteira: o V branco desce entre os faróis
  const D=tela(1024,1024,LX,LY,LX/2);fundo(D,LX);
  const vê=()=>{D.beginPath();D.moveTo(-.95,CINTA);D.lineTo(-.74,CINTA);D.bezierCurveTo(-.38,1.08,-.16,.86,0,.5);D.bezierCurveTo(.16,.86,.38,1.08,.74,CINTA);D.lineTo(.95,CINTA)};
  vê();D.closePath();D.fillStyle=claro;D.fill();vê();D.strokeStyle=CROMO;D.lineWidth=.03;D.stroke();
  for(const x of[-.65,.05])vidro(D,x,1.25,.6,.38);for(const s of[-1,1])lin(D,BORR,.016,[[s*.12,1.23],[s*.42,1.3]]);
  // traseira
  const T=tela(1024,1024,LX,LY,LX/2);fundo(T,LX);lin(T,CROMO,.03,[[-.95,CINTA],[.95,CINTA]]);vidro(T,-.52,1.25,1.04,.37);
  ret(T,-.6,1.0,1.2,.7,.1);T.strokeStyle='#c9bfa8';T.lineWidth=.014;T.stroke();T.save();T.beginPath();T.rect(-.95,0,1.9,CINTA-.02);T.clip();T.strokeStyle=FRISO;ret(T,-.6,1.0,1.2,.7,.1);T.stroke();ret(T,-.44,.5,.88,.44,.08);T.stroke();T.restore();
  T.save();T.setTransform(1,0,0,1,0,0);T.fillStyle=claro;T.font='italic 800 50px Overpass,Arial,sans-serif';T.textAlign='center';T.textBaseline='middle';T.fillText('Kombi',(.95+.3)/LX*1024,(1-1.045/LY)*1024);T.restore();

  const tx=c=>{const t=new THREE.CanvasTexture(c.canvas);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t},mat=(c,op={})=>new THREE.MeshStandardMaterial({map:tx(c),side:THREE.DoubleSide,...op}),M={lado:mat(L,{alphaTest:.5}),cima:mat(K),frente:mat(D),tras:mat(T)};
  for(const n in G){const g=new THREE.BufferGeometry(),p=[],q=[],u=[],l=G[n];
    // o sentido dos triângulos acompanha a normal, para a luz e o contorno não inverterem
    for(let i=0;i<l.length;i+=3){let[a,b,c]=[l[i],l[i+1],l[i+2]];if(b[0].clone().sub(a[0]).cross(c[0].clone().sub(a[0])).dot(a[1])<0)[b,c]=[c,b];for(const[P,N]of[a,b,c]){p.push(P.x,P.y,P.z);q.push(N.x,N.y,N.z);u.push(...UV[n](P))}}
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(q,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));const o=new THREE.Mesh(g,M[n]);o.userData.contorno=true;raiz.add(o)}

  /* ---------- Peças ---------- */
  const liso=(c,op={})=>new THREE.MeshStandardMaterial({color:new THREE.Color(c).convertSRGBToLinear(),...op}),peca=(g,m,x,y,z,p=raiz,cont=false)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.userData.contorno=cont;p.add(o);return o};
  const bor=liso('#15181b',{side:THREE.DoubleSide}),cromo=liso(CROMO),creme=liso(claro,{side:THREE.DoubleSide}),luz=liso('#6e0808',{emissive:0xff1208,emissiveIntensity:.25}),bola=new THREE.SphereGeometry(1,24,16);
  peca(new THREE.BoxGeometry(1.2,.42,3.7),bor,0,.56,0);
  for(const s of[-1,1]){
    peca(bola,cromo,s*.47,.79,2.045,raiz,true).scale.set(.135,.135,.06);peca(bola,liso('#fff6cf',{emissive:0xfff0b0,emissiveIntensity:.35}),s*.47,.79,2.075).scale.set(.108,.108,.055);peca(bola,liso('#f28a1c'),s*.56,.985,2.03).scale.set(.05,.032,.03);
    peca(bola,cromo,s*.645,.8,-2.03,raiz,true).scale.set(.085,.13,.045);peca(bola,luz,s*.645,.8,-2.055).scale.set(.062,.105,.04);
    peca(bola,cromo,s*.98,1.3,1.6,raiz,true).scale.set(.085,.1,.03);const h=peca(new THREE.CylinderGeometry(.012,.012,.2,6),bor,s*.88,1.24,1.6);h.rotation.z=s*-1.1;
  }
  { // emblema
    peca(new THREE.TorusGeometry(.135,.02,10,32),cromo,0,.95,2.065);const s=new THREE.Shape();[[-.085,.075],[-.045,.075],[0,-.03],[.045,.075],[.085,.075],[.02,-.09],[-.02,-.09]].forEach((q,i)=>i?s.lineTo(...q):s.moveTo(...q));peca(new THREE.ExtrudeGeometry(s,{depth:.015,bevelEnabled:false}),cromo,0,.95,2.052);
  }
  for(const d of[1,-1]){ // para-choques e placas
    const q=[[-.88,1.72],[-.8,1.98],[-.5,2.13],[0,2.16],[.5,2.13],[.8,1.98],[.88,1.72]].map(([x,z])=>V(x,0,z*d));peca(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q),40,.055,10),creme,0,.42,0,raiz,true).scale.y=1.25;for(const s of[-1,1])peca(bola,creme,s*.88,.42,1.72*d,raiz,true).scale.set(.055,.069,.055);
  }
  const pc=document.createElement('canvas');pc.width=256;pc.height=84;const x=pc.getContext('2d');x.fillStyle='#f4f5f2';x.fillRect(0,0,256,84);x.fillStyle='#1c3f94';x.fillRect(0,0,256,20);x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.font='700 15px Overpass,Arial';x.fillText('BRASIL',128,11);x.fillStyle='#15171a';x.font='800 56px Overpass,Arial';x.fillText('JUN1T51',128,55,236);
  const pm=new THREE.MeshStandardMaterial({map:tx({canvas:pc})}),pg=new THREE.PlaneGeometry(.44,.145);peca(pg,pm,0,.42,2.225);peca(new THREE.BoxGeometry(.48,.185,.02),bor,0,.72,-2.06);peca(pg,pm,0,.72,-2.075).rotation.y=PI;peca(new THREE.BoxGeometry(.2,.04,.06),cromo,0,.84,-2.07);
  // rodas com aro claro e calota
  const pneu=new THREE.LatheGeometry([[.2,-.085],[.28,-.095],[.315,-.088],[.329,-.06],[.33,0],[.329,.06],[.315,.088],[.28,.095],[.2,.085]].map(a=>new THREE.Vector2(...a)),40).rotateZ(PI/2),aro=new THREE.CylinderGeometry(.205,.205,.15,32).rotateZ(PI/2),furo=new THREE.CylinderGeometry(.02,.02,.02,10).rotateZ(PI/2);
  for(const[n,z]of[['Front',EIXO[0]],['Rear',EIXO[1]]])for(const[l,s]of[['L',1],['R',-1]]){const g=new THREE.Group();g.name='Wheel'+n+l;g.position.set(s*.745,RR,z);raiz.add(g);peca(pneu,bor,0,0,0,g);peca(aro,creme,0,0,0,g);peca(bola,cromo,s*.075,0,0,g).scale.set(.04,.115,.115);for(let i=0;i<8;i++){const a=i*PI/4;peca(furo,bor,s*.07,cos(a)*.16,sin(a)*.16,g)}}
  return{raiz,luz,raio:RR};
}
