'use strict';
/* VW up! TSI de 4 portas, modelado por código a partir de fotos. Medidas em metros: 3,69 x 1,645 x 1,504; entre-eixos 2,42.
   Frente em +z. As cores e os detalhes são pintados em projeções lateral, superior, dianteira e traseira. */
function fazUp(cor='#8a0710'){
  const raiz=new THREE.Group(),EIXO=[1.2,-1.22],RR=.292,ARCO=.352;
  // interpolação suave por pontos [z, valor], sem ultrapassar os pontos dados
  const curva=l=>{const n=l.length,d=[],m=[];for(let i=0;i<n-1;i++)d.push((l[i+1][1]-l[i][1])/(l[i+1][0]-l[i][0]));for(let i=0;i<n;i++)m.push(i==0?d[0]:i==n-1?d[n-2]:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]));
    return z=>{if(z<=l[0][0])return l[0][1];if(z>=l[n-1][0])return l[n-1][1];let i=0;while(l[i+1][0]<z)i++;const h=l[i+1][0]-l[i][0],t=(z-l[i][0])/h,a=t*t*(3-2*t);return l[i][1]*(1-a)+l[i+1][1]*a+h*(m[i]*t*(1-t)**2-m[i+1]*t*t*(1-t))}};
  const topo=curva([[-1.845,.60],[-1.825,.70],[-1.79,.76],[-1.755,.90],[-1.70,1.10],[-1.63,1.30],[-1.585,1.395],[-1.5,1.435],[-1.2,1.475],[-.7,1.503],[-.3,1.498],[-.02,1.478],[.14,1.43],[.34,1.32],[.78,1.055],[.90,1.005],[1.15,.975],[1.45,.92],[1.64,.862],[1.75,.79],[1.81,.68],[1.845,.54]]);
  const base=curva([[-1.845,.36],[-1.75,.29],[-1.5,.21],[-1,.175],[1,.175],[1.5,.19],[1.75,.22],[1.845,.27]]);
  const larg=curva([[-1.845,.60],[-1.81,.69],[-1.72,.755],[-1.55,.797],[-1.2,.819],[-.4,.8225],[.6,.8225],[1.2,.815],[1.45,.79],[1.64,.735],[1.76,.655],[1.82,.57],[1.845,.49]]);
  const inclina=(y,z)=>{let k=0;if(y>.9)k-=.2*((y-.9)/.6)**1.2;if(y<.5)k-=.05*((.5-y)/.33)**2;k+=.012*exp(-(((y-.84)/.05)**2))*smooth(-1.7,-1.2,z)*(1-smooth(1,1.5,z));return k};
  const Zs=[];for(let i=0;i<=26;i++)Zs.push(-1.845+.345*(i/26)**1.6);for(let i=1;i<=44;i++)Zs.push(-1.5+2.95*i/44);for(let i=1;i<=26;i++)Zs.push(1.845-.395*(1-i/26)**1.6);
  const NL=26,NA=8,NT=9,sec=[];
  for(const z of Zs){const yt=topo(z),yb=base(z),w=larg(z),cor_=.035+.02*smooth(.9,1.3,yt),r=min(.05+.06*smooth(.8,1.35,yt),(yt-yb)*.4),ye=yt-cor_-r,l=[];
    for(let i=0;i<=NL;i++){const y=lerp(yb,ye,i/NL);l.push([w+inclina(y,z),y])}const xe=l[NL][0];
    for(let i=1;i<=NA;i++){const a=i/NA*PI/2;l.push([xe-r*(1-cos(a)),ye+r*sin(a)])}
    for(let i=1;i<=NT;i++){const t=i/NT;l.push([(xe-r)*(1-t),yt-cor_*(1-t)**2])}
    sec.push(l)}
  const C=sec[0].length,nz=Zs.length,ver=(i,j,s)=>V(sec[i][j][0]*s,sec[i][j][1],Zs[i]);
  // normais suaves na grade inteira
  const nor=(i,j,s)=>{const a=ver(max(0,i-1),j,s),b=ver(min(nz-1,i+1),j,s),c=ver(i,max(0,j-1),s),d=j==C-1?ver(i,j-1,-s):ver(i,j+1,s),n=b.sub(a).cross(d.sub(c)).multiplyScalar(-s);return n.normalize()};
  const G={lado:[],cima:[],frente:[],tras:[]},UV={lado:p=>[(p.z+1.9)/3.8,p.y/1.6],cima:p=>[(p.x+.9)/1.8,(p.z+1.9)/3.8],frente:p=>[(p.x+.9)/1.8,p.y/1.6],tras:p=>[(.9-p.x)/1.8,p.y/1.6]};
  const poe=(ps,ns)=>{const m=ns.reduce((a,b)=>a.clone().add(b),V(0,0,0)).normalize(),c=ps[0].clone().add(ps[2]).multiplyScalar(.5);let g=abs(m.x)>.62?'lado':m.y>.6?'cima':m.z>0?'frente':'tras';if(c.z>-.1&&c.z<.88&&c.y>.99&&abs(m.x)<.62)g='cima';if(c.z<-1.6&&abs(m.x)<.72&&c.y<1.41)g='tras';if(c.z>1.6&&abs(m.x)<.72&&m.y<.8)g='frente';for(const k of ps.length==4?[0,1,2,0,2,3]:[0,1,2])G[g].push([ps[k],ns[k]])};
  for(const s of[-1,1])for(let i=0;i<nz-1;i++)for(let j=0;j<C-1;j++){const q=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]];poe(q.map(a=>ver(...a,s)),q.map(a=>nor(...a,s)))}
  for(const[i,d]of[[0,-1],[nz-1,1]]){const n=V(0,0,d),yb=sec[i][0][1],k=[];for(const s of[-1,1])for(let j=0;j<C-1;j++){const a=ver(i,j,s),b=ver(i,j+1,s),ca=V(0,a.y,a.z),cb=V(0,b.y,b.z);G[d>0?'frente':'tras'].push(...[a,b,cb,a,cb,ca].map(p=>[p,n]))}}

  /* ---------- Pintura ---------- */
  const PRETO='#0c0e10',VID='#0d1418',frestas='#250204';
  const pinta=(w,h,fx,fy)=>{const p=new Pintor(w,h,cor);p.r(0,0,w,h,cor,128,.36,.12);p.pol=(pts,...a)=>p.forma(c=>{pts.forEach(([x,y],i)=>i?c.lineTo(fx(x),fy(y)):c.moveTo(fx(x),fy(y)));c.closePath()},...a);
    p.cur=(pts,...a)=>p.forma(c=>{const q=pts.map(([x,y])=>[fx(x),fy(y)]),n=q.length,m=i=>[(q[i%n][0]+q[(i+1)%n][0])/2,(q[i%n][1]+q[(i+1)%n][1])/2];c.moveTo(...m(0));for(let i=1;i<=n;i++)c.quadraticCurveTo(...q[i%n],...m(i));c.closePath()},...a);
    p.lin=(pts,lw,cor2,alt)=>{for(const[x,s]of[[p.c,cor2],[p.a,`rgb(${alt},${alt},${alt})`]]){x.strokeStyle=s;x.lineWidth=lw;x.lineJoin='round';x.lineCap='round';x.beginPath();pts.forEach(([a,b],i)=>i?x.lineTo(fx(a),fy(b)):x.moveTo(fx(a),fy(b)));x.stroke()}return p};
    p.disco=(x,y,r,...a)=>p.forma(c=>c.arc(fx(x),fy(y),r*w/(w>h*1.5||h>w*1.5?3.8:1.8)*(h>w*1.5?h/w:1),0,7),...a);return p};
  const mat=(p,op={})=>{const m=p.material(),t=new THREE.MeshPhysicalMaterial({map:m.map,normalMap:m.normalMap,roughnessMap:m.roughnessMap,metalnessMap:m.metalnessMap,roughness:1,metalness:1,clearcoat:1,clearcoatRoughness:.03,side:THREE.DoubleSide,...op});t.normalScale.set(.6,.6);t.map.anisotropy=8;return t};
  const lampada=(p,f)=>{const c=document.createElement('canvas');c.width=p.w;c.height=p.h;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,p.w,p.h);f(x);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t};

  // laterais: portas, vidros, caixas de roda recortadas
  const L=pinta(2048,862,z=>(z+1.9)/3.8*2048,y=>862-y/1.6*862);
  L.cur([[.80,.945],[.68,1.045],[.42,1.21],[.20,1.345],[.06,1.385],[-.2,1.402],[-.6,1.405],[-1.0,1.388],[-1.2,1.362],[-1.31,1.29],[-1.32,1.2],[-1.21,1.07],[-1.02,.99],[-.5,.95],[.2,.93],[.8,.918]],PRETO,118,.25,.1);
  L.pol([[.67,.965],[.45,1.13],[.17,1.32],[.02,1.355],[-.10,1.365],[-.10,.958]],VID,108,.04,.35);L.pol([[-.20,.963],[-.20,1.367],[-.7,1.37],[-1.02,1.352],[-1.16,1.325],[-1.24,1.27],[-1.22,1.17],[-1.10,1.045],[-.92,.985]],VID,108,.04,.35);
  for(const[a,b]of[[[.72,.97],[-.08,1.34]],[[-.24,.98],[-1.15,1.32]]]){const x=(a[0]+1.9)/3.8*2048,x2=(b[0]+1.9)/3.8*2048,g=L.c.createLinearGradient(x,0,x2,0);g.addColorStop(0,'#2d3b4430');g.addColorStop(.5,'#4a5a6455');g.addColorStop(1,'#10161a20');L.c.fillStyle=g;L.c.fillRect(min(x,x2),862-1.33/1.6*862,abs(x-x2),862*.33/1.6)}
  const f=(...p)=>L.lin(p,4,frestas,60);f([.86,.95],[.84,.7],[.80,.45],[.76,.27],[.70,.245],[-.12,.245],[-.15,.3],[-.15,1.4]);f([-.15,.245],[-.72,.245],[-.82,.36],[-.90,.55],[-1.04,.68],[-1.2,.74],[-1.31,.86],[-1.36,1.05],[-1.33,1.25],[-1.2,1.38]);f([1.62,.60],[1.4,.62]);f([-1.6,.60],[-1.45,.62]);f([-1.62,1.35],[-1.66,1.1],[-1.67,.75]);
  for(const z of[.02,-1.0]){L.cur([[z+.13,.845],[z+.02,.862],[z-.10,.853],[z-.10,.815],[z+.02,.806],[z+.13,.82]],cor,225,.3,.15);L.lin([[z+.12,.812],[z-.09,.806]],4,'#2a0406',70)}
  L.lin([[1.05,.80],[.4,.835],[-.4,.86],[-1.35,.89]],7,cor,150);L.pol([[1.9,.225],[-1.9,.225],[-1.9,0],[1.9,0]],'#15171a',110,.75,0);L.pol([[1.84,.70],[1.70,.80],[1.44,.82],[1.52,.74],[1.70,.66],[1.84,.63]],'#cfd8dd',118,.05,.4);L.pol([[-1.60,.80],[-1.9,.78],[-1.9,1.17],[-1.655,1.17],[-1.62,1.0]],'#8d0a0d',118,.08,.1);
  L.pol([[1.0,.765],[.93,.765],[.93,.735],[1.0,.735]],'#d8731c',150,.15,.1);for(const z of EIXO){L.disco(z,RR,ARCO+.03,cor,150,.36,.12)}
  { // recorte transparente dos arcos
    const x=L.c;x.globalCompositeOperation='destination-out';for(const z of EIXO){x.beginPath();x.arc((z+1.9)/3.8*2048,862-RR/1.6*862,ARCO*539,0,7);x.fill()}x.globalCompositeOperation='source-over'}
  // topo: capô, para-brisa e teto
  const K=pinta(1024,2162,x=>(x+.9)/1.8*1024,z=>2162-(z+1.9)/3.8*2162);
  K.cur([[0,.92],[.4,.905],[.73,.84],[.70,.68],[.61,.32],[.57,.13],[.4,.085],[0,.07],[-.4,.085],[-.57,.13],[-.61,.32],[-.70,.68],[-.73,.84],[-.4,.905]],PRETO,118,.3,.1);K.cur([[0,.86],[.4,.845],[.675,.785],[.65,.66],[.565,.32],[.53,.165],[.35,.13],[0,.12],[-.35,.13],[-.53,.165],[-.565,.32],[-.65,.66],[-.675,.785],[-.4,.845]],VID,110,.04,.35);
  {const g=K.c.createLinearGradient(0,2162-(.82+1.9)/3.8*2162,0,2162-(.1+1.9)/3.8*2162);g.addColorStop(0,'#4d5d6766');g.addColorStop(1,'#0a0f1300');K.c.fillStyle=g;K.c.beginPath();K.c.rect(200,2162-(.82+1.9)/3.8*2162,624,430);K.c.fill()}
  K.lin([[.05,.855],[.52,.75]],9,'#050607',170);K.lin([[-.48,.86],[.02,.77]],9,'#050607',170);K.lin([[-.74,.87],[-.68,1.25],[-.52,1.5],[-.36,1.66],[0,1.72],[.36,1.66],[.52,1.5],[.68,1.25],[.74,.87]],4,frestas,60);for(const s of[-1,1]){K.lin([[s*.30,1.62],[s*.44,.95]],14,cor,142);K.lin([[s*.585,.1],[s*.6,-.6],[s*.58,-1.45]],5,'#26070a',70)}
  K.pol([[-.56,-1.5],[.56,-1.5],[.56,-1.9],[-.56,-1.9]],PRETO,124,.12,.1);
  // dianteira
  const F=pinta(1024,910,x=>(x+.9)/1.8*1024,y=>910-y/1.6*910);
  for(const s of[-1,1]){const h=[[s*.40,.665],[s*.44,.735],[s*.56,.80],[s*.68,.845],[s*.80,.83],[s*.80,.70],[s*.66,.635],[s*.5,.625]];F.cur(h,'#101418',110,.05,.3);F.disco(s*.60,.72,.066,'#dfe7ea',150,.06,.75);F.disco(s*.60,.72,.045,'#f7fbff',175,.03,.5);F.disco(s*.70,.745,.036,'#c98a3c',150,.1,.4);F.disco(s*.50,.69,.028,'#cfd8dd',150,.08,.7);
    F.cur([[s*.50,.47],[s*.56,.50],[s*.70,.49],[s*.72,.40],[s*.60,.36],[s*.50,.39]],'#111315',90,.6);F.disco(s*.61,.43,.038,'#e8eef0',160,.05,.5)}
  F.pol([[-.42,.695],[.42,.695],[.42,.672],[-.42,.672]],'#0d0f10',90,.4);F.lin([[-.42,.668],[-.12,.668]],5,'#c9ced1',185);F.lin([[.12,.668],[.42,.668]],5,'#c9ced1',185);F.disco(0,.695,.066,'#aeb5b9',190,.15,.9);F.disco(0,.695,.053,'#16191c',150,.2,.3);F.disco(0,.695,.020,'#aeb5b9',185,.15,.9);
  F.cur([[-.47,.50],[-.2,.485],[.2,.485],[.47,.50],[.44,.36],[.30,.325],[-.30,.325],[-.44,.36]],'#0b0c0d',80,.7);for(let i=0;i<5;i++)F.lin([[-.42,.355+i*.028],[.42,.355+i*.028]],5,'#25282a',120);F.lin([[-.46,.507],[-.2,.492],[.2,.492],[.46,.507]],5,'#c0c6c9',190);F.pol([[-.9,.285],[.9,.285],[.9,0],[-.9,0]],'#15171a',110,.75);
  const chapa=(p,x,y)=>{const w=228,h=74,c=p.c;p.r(x-w/2,y-h/2,w,h,'#f4f5f2',190,.35);c.fillStyle='#1c3f94';c.fillRect(x-w/2,y-h/2,w,17);c.fillStyle='#fff';c.font='700 13px Overpass,Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('BRASIL',x,y-h/2+10);c.fillStyle='#15171a';c.font='800 50px Overpass,Arial';c.fillText('JUN1T51',x,y+13,w-16)};chapa(F,512,910-.43/1.6*910);
  // traseira: tampa preta brilhante, vidro, lanternas verticais e para-choque
  const T=pinta(1024,910,x=>(.9-x)/1.8*1024,y=>910-y/1.6*910);T.cur([[-.60,.76],[-.655,.95],[-.63,1.15],[-.575,1.33],[-.50,1.42],[0,1.44],[.50,1.42],[.575,1.33],[.63,1.15],[.655,.95],[.60,.76],[.4,.735],[0,.73],[-.4,.735]],PRETO,122,.08,.15);T.cur([[-.53,1.03],[-.555,1.16],[-.51,1.31],[-.43,1.365],[0,1.38],[.43,1.365],[.51,1.31],[.555,1.16],[.53,1.03],[.3,1.0],[0,.99],[-.3,1.0]],'#10181d',108,.03,.4);
  for(const s of[-1,1]){const l=[[s*.565,.775],[s*.53,.90],[s*.56,1.0],[s*.60,1.15],[s*.665,1.17],[s*.76,1.13],[s*.79,.95],[s*.76,.80],[s*.66,.765]];T.cur(l,'#9c0b10',150,.07,.1);T.cur([[s*.625,.845],[s*.62,.89],[s*.65,.925],[s*.70,.92],[s*.71,.87],[s*.68,.84]],'#e9d9d6',140,.06,.2);T.lin([[s*.63,1.0],[s*.655,1.12]],12,'#d8202a',165)}
  T.lin([[-.02,1.02],[-.36,1.07]],8,'#050607',170);T.disco(-.02,1.015,.024,'#08090a',180,.4);T.disco(0,.90,.062,'#b4bbbf',190,.15,.9);T.disco(0,.90,.049,'#15181b',150,.2,.3);T.disco(0,.90,.018,'#b4bbbf',185,.15,.9);
  {const c=T.c;c.textBaseline='middle';c.textAlign='left';c.fillStyle='#d5dadd';c.font='800 44px Overpass,Arial';c.fillText('up!',512-.46*569,910-.835/1.6*910);c.textAlign='right';c.font='800 38px Overpass,Arial';c.fillText('TS',512+.43*569,910-.835/1.6*910);c.fillStyle='#e01b24';c.fillText('I',512+.448*569,910-.835/1.6*910)}
  T.lin([[-.8,.715],[-.4,.70],[.4,.70],[.8,.715]],4,frestas,60);T.cur([[-.30,.645],[.30,.645],[.27,.50],[-.27,.50]],cor,98,.36,.12);chapa(T,512,910-.575/1.6*910);T.cur([[-.62,.40],[.62,.40],[.72,.30],[.72,.1],[-.72,.1],[-.72,.30]],'#15171a',90,.75);for(const s of[-1,1])T.pol([[s*.56,.455],[s*.72,.465],[s*.72,.435],[s*.56,.43]],'#a50f14',150,.1);
  const luzes=lampada(T,x=>{x.fillStyle='#ff1208';for(const s of[-1,1]){const X=v=>(.9-v)/1.8*1024,Y=y=>910-y/1.6*910;x.beginPath();[[.60,.97],[.62,1.13],[.67,1.155],[.74,1.11],[.76,.97]].forEach(([a,b],i)=>i?x.lineTo(X(s*a),Y(b)):x.moveTo(X(s*a),Y(b)));x.fill()}x.fillRect(512-70,910-1.402/1.6*910,140,7)}),far=lampada(F,x=>{x.fillStyle='#dfeaff';for(const s of[-1,1]){x.beginPath();x.arc(512+s*.6*569,910-.72/1.6*910,24,0,7);x.fill()}});
  const M={lado:mat(L,{alphaTest:.5}),cima:mat(K),frente:mat(F,{emissive:0xffffff,emissiveMap:far,emissiveIntensity:.8}),tras:mat(T,{emissive:0xffffff,emissiveMap:luzes,emissiveIntensity:.25})};
  for(const n in G){const g=new THREE.BufferGeometry(),p=[],q=[],u=[];for(const[a,b]of G[n]){p.push(a.x,a.y,a.z);q.push(b.x,b.y,b.z);u.push(...UV[n](a))}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(q,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));
    // o sentido dos triângulos acompanha a normal, para a luz não inverter
    for(let i=0;i<p.length;i+=9){const e=V(p[i+3]-p[i],p[i+4]-p[i+1],p[i+5]-p[i+2]).cross(V(p[i+6]-p[i],p[i+7]-p[i+1],p[i+8]-p[i+2]));if(e.x*q[i]+e.y*q[i+1]+e.z*q[i+2]<0)for(const[A,k]of[[g.attributes.position,3],[g.attributes.normal,3],[g.attributes.uv,2]]){const b=i/3+1,c=b+1;for(let t=0;t<k;t++){const o=A.array[b*k+t];A.array[b*k+t]=A.array[c*k+t];A.array[c*k+t]=o}}}
    raiz.add(new THREE.Mesh(g,M[n]))}

  /* ---------- Peças ---------- */
  const liso=(c,r=.5,m=0)=>new THREE.MeshStandardMaterial({color:new THREE.Color(c).convertSRGBToLinear(),roughness:r,metalness:m}),peca=(g,m,x,y,z,p=raiz)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o},bor=liso('#0a0b0c',.85),pb=new THREE.MeshPhysicalMaterial({color:0x060708,roughness:.25,clearcoat:1,clearcoatRoughness:.05}),alu=liso('#a4a9ad',.3,.85),esc=liso('#1b1e21',.45,.5);
  peca(new THREE.BoxGeometry(1.14,.42,3.1),bor,0,.5,0);for(const s of[-1,1])peca(new THREE.BoxGeometry(.24,.12,1.5),bor,s*.66,.24,0);
  for(const s of[-1,1]){const e=peca(new THREE.SphereGeometry(1,20,14),pb,s*.90,.985,.60);e.scale.set(.105,.072,.062);const v=peca(new THREE.CircleGeometry(1,20),liso('#9fb2bf',.05,.9),s*.905,.985,.542);v.scale.set(.085,.055,1);v.rotation.y=PI;peca(new THREE.BoxGeometry(.12,.03,.05),pb,s*.80,.955,.61)}
  { // aerofólio da tampa
    const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(.15,-.02);s.lineTo(.155,.002);s.lineTo(0,.028);const g=new THREE.ExtrudeGeometry(s,{depth:1.06,bevelEnabled:true,bevelSize:.01,bevelThickness:.02,bevelSegments:2});g.translate(0,0,-.53);g.rotateY(PI/2);g.rotateY(0);const o=peca(g,new THREE.MeshPhysicalMaterial({color:new THREE.Color(cor).convertSRGBToLinear(),roughness:.36,metalness:.12,clearcoat:1,clearcoatRoughness:.03}),0,1.408,-1.5)}
  const ant=peca(new THREE.CylinderGeometry(.004,.007,.2,6),bor,0,1.55,-1.33);ant.rotation.x=-.75;
  // rodas aro 15 com raios duplos
  const pneu=new THREE.LatheGeometry([[.195,-.085],[.255,-.094],[.28,-.088],[.291,-.066],[.292,0],[.291,.066],[.28,.088],[.255,.094],[.195,.085]].map(a=>new THREE.Vector2(...a)),40).rotateZ(PI/2),aro=new THREE.LatheGeometry([[.17,-.08],[.198,-.088],[.2,-.07],[.18,-.05],[.176,.05],[.2,.07],[.198,.088],[.17,.08]].map(a=>new THREE.Vector2(...a)),40).rotateZ(PI/2);pneu.computeVertexNormals();aro.computeVertexNormals();aro.scale(1,1,1);alu.side=bor.side=THREE.DoubleSide;
  for(const[n,z]of[['Front',EIXO[0]],['Rear',EIXO[1]]])for(const[l,s]of[['L',1],['R',-1]]){const g=new THREE.Group();g.name='Wheel'+n+l;g.position.set(s*.725,RR,z);raiz.add(g);peca(pneu,bor,0,0,0,g);peca(aro,alu,0,0,0,g);peca(new THREE.CylinderGeometry(.128,.128,.02,28).rotateZ(PI/2),liso('#73787b',.4,.8),s*.01,0,0,g);
    for(let i=0;i<5;i++)for(const d of[-1,1]){const a=i/5*2*PI+d*.17,o=peca(new THREE.BoxGeometry(.022,.155,.024),alu,s*.066,cos(a)*.115,sin(a)*.115,g);o.rotation.x=a+d*.10}
    peca(new THREE.CylinderGeometry(.042,.046,.026,20).rotateZ(PI/2),esc,s*.072,0,0,g);peca(new THREE.CylinderGeometry(.03,.03,.03,20).rotateZ(PI/2),alu,s*.074,0,0,g)}
  return{raiz,luz:M.tras,raio:RR};
}
