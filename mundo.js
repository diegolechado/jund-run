'use strict';
/* Mundo 3D: transforma assets/cidade.json (OpenStreetMap + relevo) em cena. */
const {sin,cos,abs,min,max,PI,hypot,atan2,exp,floor,round,sqrt}=Math;
const V=(x,y,z)=>new THREE.Vector3(x,y,z),clamp=(v,a,b)=>max(a,min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
let semente=7;const rnd=()=>{semente=(semente*16807)%2147483647;return semente/2147483647},pick=a=>a[floor(rnd()*a.length)];
const SOL=V(-.42,.66,-.62).normalize();

/* ---------- Pista e altura do terreno ---------- */
let P,T,N,STEP=2,wrap,CID,H,perto;
const side=(i,o,y=0)=>V(P[i].x-T[i].z*o,P[i].y+y,P[i].z+T[i].x*o); // o>0: direita
function prepara(c){
  CID=c;N=c.rota.length;wrap=i=>((i%N)+N)%N;
  P=c.rota.map(r=>({x:r[0],y:r[1],z:r[2],w:r[3],rua:r[4],gap:{1:r[5],'-1':r[6]}}));
  T=P.map((p,i)=>{const a=P[wrap(i-1)],b=P[wrap(i+1)],l=hypot(b.x-a.x,b.z-a.z);return{x:(b.x-a.x)/l,z:(b.z-a.z)/l,g:(b.y-a.y)/l}});
  const G=new Map(),K=20,k=(a,b)=>a*4096+b;
  P.forEach((p,i)=>{const q=k(floor(p.x/K)+2000,floor(p.z/K)+2000);G.has(q)?G.get(q).push(i):G.set(q,[i])});
  perto=(x,z,R=60)=>{const cx=floor(x/K)+2000,cz=floor(z/K)+2000,n=Math.ceil(R/K);let m=1e9,b=-1;for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const l=G.get(k(cx+i,cz+j));if(l)for(const q of l){const d=(P[q].x-x)**2+(P[q].z-z)**2;if(d<m){m=d;b=q}}}return[sqrt(m),b]};
  const r=c.relevo,L=c.longe,rel=(i,j)=>r.d[clamp(j,0,r.h-1)*r.w+clamp(i,0,r.w-1)]/10;
  const longe=(x,z)=>{const d=hypot(x-L.cx,z-L.cz),a=((atan2(x-L.cx,z-L.cz)/(2*PI)*L.az)+L.az)%L.az,i=floor(a),u=a-i;let q=0;while(q<L.r.length-2&&L.r[q+1]<d)q++;const v=clamp((d-L.r[q])/(L.r[q+1]-L.r[q]),0,1),f=(b,e)=>L.d[b][e%L.az];return lerp(lerp(f(q,i),f(q,i+1),u),lerp(f(q+1,i),f(q+1,i+1),u),v)};
  H=(x,z)=>{
    const u=(x-r.x)/r.c,v=(z-r.z)/r.c;if(u<0||v<0||u>r.w-1||v>r.h-1)return longe(x,z);
    const i=floor(u),j=floor(v),a=u-i,b=v-j,h=lerp(lerp(rel(i,j),rel(i+1,j),a),lerp(rel(i,j+1),rel(i+1,j+1),a),b),[d,q]=perto(x,z,50);
    if(q<0)return h;const al=(x-P[q].x)*T[q].x+(z-P[q].z)*T[q].z;return lerp(P[q].y+clamp(al,-1.5,1.5)*T[q].g,h,smooth(12,46,d));
  };
}

/* ---------- Pintor: cor, relevo e brilho desenhados juntos ---------- */
class Pintor{
  constructor(w,h,cor='#fff'){this.w=w;this.h=h;[this.c,this.a,this.o]=[0,1,2].map(()=>{const e=document.createElement('canvas');e.width=w;e.height=h;return e.getContext('2d')});this.r(0,0,w,h,cor,128,.92,0)}
  forma(f,cor,alt=128,rug=.9,met=0){for(const[x,s]of[[this.c,cor],[this.a,`rgb(${alt},${alt},${alt})`],[this.o,`rgb(255,${round(rug*255)},${round(met*255)})`]]){if(!s)continue;x.fillStyle=s;x.beginPath();f(x);x.fill()}return this}
  r(x,y,w,h,...a){return this.forma(c=>c.rect(x,y,w,h),...a)}
  arco(x,y,w,h,...a){return this.forma(c=>{c.moveTo(x,y+h);c.lineTo(x,y+w/2);c.arc(x+w/2,y+w/2,w/2,PI,0);c.lineTo(x+w,y+h)},...a)}
  ogiva(x,y,w,h,...a){return this.forma(c=>{c.moveTo(x,y+h);c.lineTo(x,y+w*.8);c.quadraticCurveTo(x+w*.05,y+w*.25,x+w/2,y);c.quadraticCurveTo(x+w*.95,y+w*.25,x+w,y+w*.8);c.lineTo(x+w,y+h)},...a)}
  vidro(x,y,w,h,nx=2,ny=2,cx='#e9e9e6'){const c=this.c;this.r(x-5,y-5,w+10,h+10,cx,150,.5);this.r(x,y,w,h,'#1b2730',84,.07,.55);
    const g=c.createLinearGradient(x,y,x+w*.4,y+h);g.addColorStop(0,'#5d7485');g.addColorStop(.55,'#24323c');g.addColorStop(1,'#121a20');c.fillStyle=g;c.fillRect(x,y,w,h);
    if(rnd()<.55){c.fillStyle=pick(['#d8d2c255','#b7a99455','#e9e6dd66']);const q=rnd()*.6+.2;c.fillRect(x,y,w*q,h)}
    for(let i=1;i<nx;i++)this.r(x+w*i/nx-3,y,6,h,cx,140,.5);for(let i=1;i<ny;i++)this.r(x,y+h*i/ny-3,w,6,cx,140,.5);return this}
  suja(img,f=.5){const c=this.c;c.globalCompositeOperation='multiply';c.globalAlpha=f;for(let x=0;x<this.w;x+=512)for(let y=0;y<this.h;y+=512)c.drawImage(img,x,y,512,512);c.globalAlpha=1;c.globalCompositeOperation='source-over';return this}
  material(op={}){
    const w=this.w,h=this.h,s=this.a.getImageData(0,0,w,h).data,o=this.a.createImageData(w,h),d=o.data;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const g=(a,b)=>s[(((b+h)%h)*w+((a+w)%w))*4],nx=(g(x-1,y)-g(x+1,y))/70,ny=(g(x,y+1)-g(x,y-1))/70,l=1/sqrt(nx*nx+ny*ny+1),i=(y*w+x)*4;d[i]=(nx*l*.5+.5)*255;d[i+1]=(ny*l*.5+.5)*255;d[i+2]=(l*.5+.5)*255;d[i+3]=255}
    this.a.putImageData(o,0,0);const t=(c,srgb)=>{const q=new THREE.CanvasTexture(c.canvas);q.wrapS=q.wrapT=THREE.RepeatWrapping;q.anisotropy=8;if(srgb)q.encoding=THREE.sRGBEncoding;return q},orm=t(this.o);
    return new THREE.MeshStandardMaterial({map:t(this.c,1),normalMap:t(this.a),roughnessMap:orm,metalnessMap:orm,roughness:1,metalness:1,side:THREE.DoubleSide,...op});
  }
}
/* ---------- Malha: junta quadriláteros em uma geometria ---------- */
class Malha{
  constructor(){this.p=[];this.u=[];this.c=[];this.i=[]}
  v(a,u,v,c){this.p.push(a.x,a.y,a.z);this.u.push(u,v);this.c.push(c.r,c.g,c.b);return this.p.length/3-1}
  quad(a,b,c,d,u0,v0,u1,v1,k=BR,kb=k){const n=this.v(a,u0,v0,kb);this.v(b,u1,v0,kb);this.v(c,u1,v1,k);this.v(d,u0,v1,k);this.i.push(n,n+1,n+2,n,n+2,n+3)}
  tri(a,b,c,ua,ub,uc,k=BR){const n=this.v(a,...ua,k);this.v(b,...ub,k);this.v(c,...uc,k);this.i.push(n,n+1,n+2)}
  caixa(x,y,z,w,h,d,ux,uz,e=1,k=BR){ // centro da base; eixo (ux,uz) na largura
    const q=(a,b,c)=>V(x+ux*a*w/2-uz*b*d/2,y+c*h,z+uz*a*w/2+ux*b*d/2),f=(a,b,l)=>this.quad(q(...a,0),q(...b,0),q(...b,1),q(...a,1),0,0,l/e,h/e,k);
    f([-1,1],[1,1],w);f([1,-1],[-1,-1],w);f([1,1],[1,-1],d);f([-1,-1],[-1,1],d);this.quad(q(-1,1,1),q(1,1,1),q(1,-1,1),q(-1,-1,1),0,0,w/e,d/e,k)}
  faz(m,cena,sombra=true){if(!this.i.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setIndex(this.i);g.computeVertexNormals();const o=new THREE.Mesh(g,m);m.vertexColors=true;o.castShadow=sombra;o.receiveShadow=true;cena.add(o);return o}
}
const cor=h=>new THREE.Color(h).convertSRGBToLinear(),BR=new THREE.Color(1,1,1),CZ=new THREE.Color(.55,.55,.55);

function constroi(cena,tx,maxAni){
  // retira construções que ocupam a frente ou o volume dos marcos
  CID.predios=CID.predios.filter(([,,f])=>{let x=0,z=0;for(let i=0;i<f.length;i+=2){x+=f[i]*2/f.length;z+=f[i+1]*2/f.length}return !Object.entries(CID.marcos).some(([n,b])=>{const a=abs((x-b[0])*b[2]+(z-b[1])*b[3]),e=abs(-(x-b[0])*b[3]+(z-b[1])*b[2]);return n=='catedral'?hypot(x-b[0],z-b[1])<46&&a<24&&e<54:n!='ponte'&&a<b[4]/2&&e<b[5]/2})});
  const rep=(t,srgb,r=1)=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=maxAni;t.repeat.set(r,r);if(srgb)t.encoding=THREE.sRGBEncoding;t.needsUpdate=true;return t};
  const pbr=(n,r,o={})=>new THREE.MeshStandardMaterial({map:rep(tx[n],1),normalMap:rep(tx[n+'_n']),roughness:r,metalness:0,side:THREE.DoubleSide,...o});
  const M={asfalto:pbr('asfalto',.88,{color:0x64676d}),calcada:pbr('calcada',.9,{color:0xd6d2ca}),telha:pbr('telha',.85),tijolo:pbr('tijolo',.92,{color:0xffc6a4}),grama:pbr('grama',1,{color:0xc3cf9f}),reboco:pbr('reboco',.92)};
  M.calcada.normalScale.set(.7,.7);
  const liso=(c,r=.8,m=0,o={})=>new THREE.MeshStandardMaterial({color:cor(c),roughness:r,metalness:m,side:THREE.DoubleSide,...o});
  const D=new THREE.Object3D(),inst=(g,m,l,somb=true)=>{if(!l.length)return;const o=new THREE.InstancedMesh(g,m,l.length);o.castShadow=somb;o.receiveShadow=true;o.frustumCulled=false;l.forEach((q,i)=>{D.position.set(q[0],q[1],q[2]);D.scale.set(q[3],q[4],q[5]);D.rotation.set(q[8]||0,q[6]||0,0);D.updateMatrix();o.setMatrixAt(i,D.matrix);if(q[7])o.setColorAt(i,q[7])});cena.add(o);return o};
  const ruido=(x,z)=>.5+.25*sin(x*.13+sin(z*.09)*2)+.25*sin(z*.17+sin(x*.07)*2);

  /* ruas: pontos em grade para consultas rápidas */
  const RG=new Map(),rk=(x,z)=>(floor(x/12)+3000)*8192+floor(z/12)+3000;
  CID.ruas.forEach((s,n)=>{s.q=[];for(let i=0;i<s.p.length;i+=2)s.q.push([s.p[i],s.p[i+1]]);s.q.forEach((a,i)=>{const b=s.q[i+1]||a;for(let t=0;t<1;t+=.5){const x=lerp(a[0],b[0],t),z=lerp(a[1],b[1],t),k=rk(x,z);(RG.get(k)||RG.set(k,[]).get(k)).push([x,z,s.w,n])}})});
  const rua=(x,z,fora=-1)=>{let m=99;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const l=RG.get(rk(x+i*12,z+j*12));if(l)for(const q of l)if(q[3]!=fora)m=min(m,hypot(q[0]-x,q[1]-z)-q[2])}const[d,k]=perto(x,z,20);return k<0?m:min(m,d-P[k].w)};
  /* rio */
  const RIO=[];for(const r of CID.rio)for(let i=0;i<r.length-2;i+=2){const l=hypot(r[i+2]-r[i],r[i+3]-r[i+1]),n=max(1,round(l/5));for(let k=0;k<n;k++)RIO.push([lerp(r[i],r[i+2],k/n),lerp(r[i+1],r[i+3],k/n)])}
  const drio=(x,z)=>{let m=1e9;for(const q of RIO)m=min(m,(q[0]-x)**2+(q[1]-z)**2);return sqrt(m)};

  { // terreno local, horizonte e serra
    const r=CID.relevo,C=8,W=floor((r.w-1)*r.c/C),A=floor((r.h-1)*r.c/C),m=new Malha();
    const L1=W+1,alt=new Float64Array(L1*(A+1));for(let j=0;j<=A;j++)for(let i=0;i<=W;i++){const x=r.x+i*C,z=r.z+j*C;alt[j*L1+i]=H(x,z)-.32-(RIO.length&&drio(x,z)<12?6:0)}
    // a malha do terreno é grossa: onde um triângulo passaria por cima de uma rua, abaixa os três cantos dele
    const sob=(x,y,z)=>{const u=(x-r.x)/C,v=(z-r.z)/C,i=floor(u),j=floor(v),a=u-i,b=v-j;if(i<0||j<0||i>=W||j>=A)return;const k=j*L1+i,t=a+b<=1,h=t?alt[k]*(1-a-b)+alt[k+1]*a+alt[k+L1]*b:alt[k+L1+1]*(a+b-1)+alt[k+L1]*(1-a)+alt[k+1]*(1-b),e=h-y+.12;if(e>0)for(const q of[t?k:k+L1+1,k+1,k+L1])alt[q]-=e};
    for(let i=0;i<N;i++)for(const s of[-1,1]){const l=P[i].w+(P[i].gap[s]?5:2.75);for(let o=0;o<=l;o+=.75){const p=side(i,s*o);sob(p.x,p.y,p.z)}}
    for(const s of CID.ruas)for(let i=0;i<s.q.length-1;i++){const[a,b]=[s.q[i],s.q[i+1]],l=hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;for(let t=0;t<=l;t+=2)for(let o=-s.w;o<=s.w;o+=s.w/3){const x=lerp(a[0],b[0],t/l)+nx*o,z=lerp(a[1],b[1],t/l)+nz*o;sob(x,H(x,z)-.03,z)}}
    for(let j=0;j<=A;j++)for(let i=0;i<=W;i++){const x=r.x+i*C,z=r.z+j*C,t=ruido(x,z);m.v(V(x,alt[j*L1+i],z),x/5,z/5,new THREE.Color(.62+t*.3,.62+t*.25,.55+t*.2));if(i<W&&j<A){const k=j*(W+1)+i;m.i.push(k,k+W+1,k+1,k+1,k+W+1,k+W+2)}}
    m.faz(M.grama,cena,false);
    const L=CID.longe,f=new Malha(),mata=cor('#24402f'),campo=cor('#7d8a55'),urb=cor('#a39c90'),c=new THREE.Color();
    L.r.forEach((R,q)=>{for(let a=0;a<=L.az;a++){const an=a/L.az*2*PI,x=L.cx+sin(an)*R,z=L.cz+cos(an)*R,h=L.d[q][a%L.az],dentro=x>r.x+40&&z>r.z+40&&x<r.x+r.w*r.c-60&&z<r.z+r.h*r.c-60;
      c.copy(urb).lerp(campo,smooth(1500,4200,R+ruido(x*.02,z*.02)*1600)).lerp(mata,smooth(35,130,h+ruido(x*.05,z*.05)*50));c.multiplyScalar(.85+.3*ruido(x*.11,z*.13));f.v(V(x,h-(dentro?35:1.5),z),x/40,z/40,c.clone());
      if(a<L.az&&q<L.r.length-1){const k=q*(L.az+1)+a;f.i.push(k,k+1,k+L.az+1,k+1,k+L.az+2,k+L.az+1)}}});
    f.faz(new THREE.MeshStandardMaterial({roughness:1,side:THREE.DoubleSide}),cena,false);
  }

  /* ---------- Pista ---------- */
  const faixa=(o1,o2,y1,y2,m,on,e=4,tint)=>{for(let i=0;i<N;i++){if(on&&!on(i))continue;const j=wrap(i+1),f=(o,k)=>typeof o=='function'?o(k):o,a=side(i,f(o1,i),y1),b=side(i,f(o2,i),y2),c=side(j,f(o2,j),y2),d=side(j,f(o1,j),y1),w=max(abs(f(o2,i)-f(o1,i)),abs(y2-y1)),k=tint?tint(i):BR;m.quad(a,b,c,d,0,i*STEP/e,w/e,(i+1)*STEP/e,k)}};
  const pista=new Malha(),calc=new Malha(),guia=new Malha(),tinta=new Malha();
  for(const s of[-1,1])faixa(0,i=>s*(P[i].w+.02),0,0,pista,null,4,i=>{const v=.82+.25*ruido(P[i].x,P[i].z);return new THREE.Color(v,v,v)});
  for(const s of[-1,1]){const on=i=>!P[i].gap[s]&&!P[wrap(i+1)].gap[s];
    faixa(i=>s*(P[i].w+.18),i=>s*(P[i].w+2.75),.16,.18,calc,on,2);faixa(i=>s*P[i].w,i=>s*(P[i].w+.18),.15,.16,guia,on,2);faixa(i=>s*P[i].w,i=>s*P[i].w,-.05,.15,guia,on,2);faixa(i=>s*(P[i].w+2.75),i=>s*(P[i].w+2.75),-.6,.18,guia,on,2);
    faixa(i=>s*P[i].w,i=>s*(P[i].w+5),-.01,-.02,pista,i=>!on(i),4)}
  faixa(-.07,.07,.018,.018,tinta,i=>i%4<2&&!P[i].gap[1]&&!P[i].gap[-1]);
  for(const s of[-1,1])faixa(i=>s*(P[i].w-.32),i=>s*(P[i].w-.2),.018,.018,tinta,i=>!P[i].gap[s]);
  for(let i=0;i<N;i++){const g=P[i].gap[1]||P[i].gap[-1],h=P[wrap(i+3)].gap[1]||P[wrap(i+3)].gap[-1],b=P[wrap(i-1)].gap[1]||P[wrap(i-1)].gap[-1];
    if(!g&&h&&!(P[wrap(i+2)].gap[1]||P[wrap(i+2)].gap[-1])||(!g&&b))for(let o=-P[i].w+.5;o<P[i].w-.6;o+=.95){const j=wrap(i+1);tinta.quad(side(i,o,.02),side(i,o+.48,.02),side(j,o+.48,.02),side(j,o,.02),0,0,.2,1)}}
  { // largada
    for(let a=0;a<2;a++)for(let k=0;k<16;k++)if((a+k)%2){const w=P[0].w*2/16,o=-P[0].w+k*w,e=(t,q)=>side(0,q,.024).add(V(T[0].x*t,T[0].g*t,T[0].z*t));tinta.quad(e(a*w,o),e(a*w,o+w),e(a*w+w,o+w),e(a*w+w,o),0,0,1,1)}
  }
  /* ruas laterais */
  CID.ruas.forEach((s,n)=>{if(s.q.length<2)return;
    // pedaços de até 4 m acompanham o relevo e não passam por cima da pista nas esquinas
    const q=[s.q[0]];for(let i=1;i<s.q.length;i++){const[a,b]=[s.q[i-1],s.q[i]],k=max(1,Math.ceil(hypot(b[0]-a[0],b[1]-a[1])/4));for(let t=1;t<=k;t++)q.push([lerp(a[0],b[0],t/k),lerp(a[1],b[1],t/k)])}
    const nr=q.map((p,i)=>{const a=q[max(0,i-1)],b=q[min(q.length-1,i+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1;return[-(b[1]-a[1])/l,(b[0]-a[0])/l]});
    const e=(i,o,y)=>{const x=q[i][0]+nr[i][0]*o,z=q[i][1]+nr[i][1]*o;return V(x,H(x,z)+y,z)};let d=0;
    for(let i=0;i<q.length-1;i++){const l=hypot(q[i+1][0]-q[i][0],q[i+1][1]-q[i][1]);
      for(const[a,b]of[[-s.w,0],[0,s.w]])pista.quad(e(i,a,-.03),e(i,b,-.03),e(i+1,b,-.03),e(i+1,a,-.03),a/4,d/4,b/4,(d+l)/4);
      for(const g of[-1,1]){const x=(q[i][0]+q[i+1][0])/2+nr[i][0]*g*(s.w+1),z=(q[i][1]+q[i+1][1])/2+nr[i][1]*g*(s.w+1);if(rua(x,z,n)<2.9)continue;const a=g*s.w,b=g*(s.w+2.3);calc.quad(e(i,a,.13),e(i,b,.15),e(i+1,b,.15),e(i+1,a,.13),0,d/2,1.1,(d+l)/2);guia.quad(e(i,a,-.05),e(i+1,a,-.05),e(i+1,a,.13),e(i,a,.13),0,0,1,.1)}
      if(i%2&&rua(q[i][0],q[i][1],n)>3)tinta.quad(e(i,-.06,0),e(i,.06,0),e(i+1,.06,0),e(i+1,-.06,0),0,0,1,1);d+=l}});
  pista.faz(M.asfalto,cena,false);calc.faz(M.calcada,cena,false);guia.faz(liso('#c9c6bf',.9),cena,false);
  tinta.faz(liso('#eceae2',.65,0,{polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),cena,false);

  /* ---------- Rio Guapeva canalizado ---------- */
  if(RIO.length){const muro=new Malha(),agua=new Malha(),m=new Malha();for(const r of CID.rio){const q=[];for(let i=0;i<r.length-2;i+=2){const l=hypot(r[i+2]-r[i],r[i+3]-r[i+1]),n=max(1,round(l/5));for(let k=0;k<n;k++)q.push([lerp(r[i],r[i+2],k/n),lerp(r[i+1],r[i+3],k/n)])}
      const e=(i,o,y)=>{const a=q[max(0,i-1)],b=q[min(q.length-1,i+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1,x=q[i][0]-(b[1]-a[1])/l*o,z=q[i][1]+(b[0]-a[0])/l*o;return V(x,(y==null?H(q[i][0],q[i][1])-3.9:H(x,z)+y),z)};
      for(let i=0;i<q.length-1;i++){if(abs(q[i][0])>900)continue;agua.quad(e(i,-4),e(i,4),e(i+1,4),e(i+1,-4),0,i,1,i+1);for(const s of[-4,4]){{ // a mureta some onde o rio passa por baixo de uma rua
          const a0=e(i,s),b0=e(i+1,s),a1=e(i,s,.5),b1=e(i+1,s,.5),n=5;for(let k=0;k<n;k++){const f=t=>[a0.clone().lerp(b0,t),a1.clone().lerp(b1,t)],[c,d]=f(k/n),[g,h]=f((k+1)/n);if(rua((d.x+h.x)/2,(d.z+h.z)/2)<3.4){d.y=min(d.y,H(d.x,d.z)-.4);h.y=min(h.y,H(h.x,h.z)-.4)}muro.quad(c,g,h,d,(i+k/n)*2.5,0,(i+(k+1)/n)*2.5,2)}}const t=s*4.2;m.quad(e(i,s,-.12),e(i,t,-.12),e(i+1,t,-.12),e(i+1,s,-.12),0,i,2.5,i+1)}}}
    muro.faz(new THREE.MeshStandardMaterial({map:M.calcada.map,normalMap:M.calcada.normalMap,roughness:.95,color:0x9a9890,side:THREE.DoubleSide}),cena);agua.faz(liso('#3f4a38',.12,.1),cena,false);m.faz(M.grama,cena,false)}

  /* ---------- Praças ---------- */
  const arv=[],palm=[];
  // mantém livre a vista da fachada da Catedral, da largada e da praça
  const tapa=(x,z)=>{const b=CID.marcos.catedral,fx=b[0]-.5*b[5]/2,fz=b[1]-.87*b[5]/2;return[[P[2].x,P[2].z],[fx-30,fz-52]].some(([a,c])=>{const dx=fx-a,dz=fz-c,t=clamp(((x-a)*dx+(z-c)*dz)/(dx*dx+dz*dz),0,1);return hypot(x-a-t*dx,z-c-t*dz)<15})};
  { const m=new Malha(),g=new Malha();for(const p of CID.pracas){const q=[];for(let i=0;i<p.p.length;i+=2)q.push([p.p[i],p.p[i+1]]);const X=q.map(a=>a[0]),Z=q.map(a=>a[1]),x0=min(...X),x1=max(...X),z0=min(...Z),z1=max(...Z);if((x1-x0)*(z1-z0)>30000)continue;
      const dentro=(x,z)=>{let c=false;for(let i=0,j=q.length-1;i<q.length;j=i++)if((q[i][1]>z)!=(q[j][1]>z)&&x<(q[j][0]-q[i][0])*(z-q[i][1])/(q[j][1]-q[i][1])+q[i][0])c=!c;return c};
      const lm=(x,z)=>Object.values(CID.marcos).some(b=>{const a=(x-b[0])*b[2]+(z-b[1])*b[3],e=-(x-b[0])*b[3]+(z-b[1])*b[2];return abs(a)<b[4]/2+3&&abs(e)<b[5]/2+4}),S=2;
      for(let x=x0;x<x1;x+=S)for(let z=z0;z<z1;z+=S){if(!dentro(x+1,z+1)||rua(x+1,z+1)<1.2)continue;const h=(a,b)=>V(a,H(a,b)+.17,b),v=(((x/15)%1+1)%1-.5)**2+(((z/15)%1+1)%1-.5)**2<.115&&!lm(x,z);(v?g:m).quad(h(x,z),h(x+S,z),h(x+S,z+S),h(x,z+S),x/2.2,z/2.2,(x+S)/2.2,(z+S)/2.2);
        if(v&&rnd()<.028){const y=H(x,z);if(rua(x,z)<3||tapa(x,z))continue;(rnd()<.4?palm:arv).push([x,y,z,rnd()])}}}
    m.faz(M.calcada,cena,false);g.faz(M.grama,cena,false);
  }

  /* ---------- Fachadas ---------- */
  const reb=tx.reboco.image;
  const est=[
    p=>{for(let i=0;i<4;i++)for(let j=0;j<4;j++){const x=i*256,y=j*256;p.r(x+66,y+34,124,190,'#efe9dd',165,.8);p.vidro(x+84,y+52,88,158,2,3,'#f4f1ea');for(const s of[52,176]){p.r(x+s,y+48,28,166,'#5b6f63',178,.6);for(let k=0;k<15;k++)p.r(x+s+3,y+54+k*10.5,22,4,'#46584e',150,.6)}p.r(x+50,y+218,156,10,'#d9d2c4',210,.8)}for(let j=0;j<4;j++)p.r(0,j*256,1024,12,'#e8e2d5',190,.8)},
    p=>{for(let i=0;i<4;i++)for(let j=0;j<4;j++){const x=i*256,y=j*256;p.vidro(x+48,y+62,160,112,rnd()<.5?2:4,1,'#c9cccd');p.r(x+40,y+180,176,9,'#cfcac0',205,.8);const g=p.c.createLinearGradient(0,y+190,0,y+256);g.addColorStop(0,'#00000030');g.addColorStop(1,'#0000');p.c.fillStyle=g;p.c.fillRect(x+44,y+190,168,66);if(rnd()<.4){p.r(x+88,y+198,74,42,'#dcdcd6',230,.5);p.r(x+94,y+204,40,30,'#8c8f8f',190,.5)}}},
    p=>{for(let j=0;j<4;j++){const y=j*256;p.r(0,y,1024,26,'#f3f1ec',215,.8);for(let i=0;i<4;i++){const x=i*256;if(i%2){p.vidro(x+62,y+82,130,96,2,1,'#3a3d40')}else{p.r(x+14,y+40,228,216,'#8b8780',60,.9);p.vidro(x+34,y+52,188,196,3,1,'#33363a');p.r(x+8,y+160,240,92,'#7f98a0',205,.12,.35);p.r(x+8,y+154,240,8,'#d5d8d8',225,.3,.6)}}}},
    p=>{for(let j=0;j<4;j++){const y=j*256;p.r(0,y,1024,256,'#d8d6cf',150,.7);p.vidro(0,y+66,1024,150,12,1,'#6d7478')}},
    p=>{for(let k=0;k<26;k++){const x=rnd()*1024,g=p.c.createLinearGradient(0,0,0,900);g.addColorStop(0,'#3a352b14');g.addColorStop(1,'#0000');p.c.fillStyle=g;p.c.fillRect(x,0,8+rnd()*50,300+rnd()*600)}p.r(0,0,1,1,'#fff')}
  ];
  const paredes=est.map(f=>{const p=new Pintor(1024,1024,'#f4f2ee');f(p);p.suja(reb,.75);return{m:new Malha(),mat:p.material()}});
  const terreo=(()=>{const p=new Pintor(2048,320,'#f1efea');const X=i=>i*256;
    const grade=(x)=>{p.r(x+14,56,228,264,'#9ba0a2',100,.45,.5);for(let k=0;k<26;k++)p.r(x+14,56+k*10,228,4,'#7e8487',140,.45,.5);p.r(x+8,44,240,14,'#c7c5bf',190)},vit=(x,c)=>{p.vidro(x+16,60,150,214,2,1,c);p.r(x+16,276,150,44,'#5b5650',150,.7);p.vidro(x+180,60,62,250,1,1,c);p.c.fillStyle='#ffe2ac30';p.c.fillRect(x+16,60,150,214)},porta=(x)=>{p.r(x+30,38,80,282,'#e7dfcf',170);p.r(x+40,54,60,266,'#5a3a26',110,.6);for(let k=0;k<4;k++)p.r(x+46,64+k*62,48,50,'#6b4730',135,.55);p.vidro(x+146,84,76,120,2,2,'#efeae0')};
    [grade,x=>vit(x,'#2d3033'),porta,x=>vit(x,'#c8cbcc'),grade,x=>vit(x,'#7b2d26'),x=>vit(x,'#2d3033'),porta].forEach((f,i)=>f(X(i)));p.r(0,296,2048,24,'#6a665f',165,.9);[1,3,5,6].forEach(i=>vit(X(i),'#2d3033'));p.suja(reb,.7);return{m:new Malha(),mat:p.material()}})();
  /* ---------- Lugares reais: térreo desenhado por tipo, com o nome em letras simples ---------- */
  const TIPOS={banco:['#dfe4e8','#2c4a6e','#fff'],magazine:['#efeae0','#a8322a','#fff'],loja:['#f1e6d2','#2f6f62','#fff'],cafe:['#ead2ae','#5a3521','#fff3dc'],publico:['#ddd6c6','#ddd6c6','#26324f'],escola:['#f2dda6','#8c4a2c','#fff']};
  const fachada=(tipo,nome,w,h)=>{const[f,fx,tx_]=TIPOS[tipo],k=1024/w,c=document.createElement('canvas');c.width=1024;c.height=round(h*k);const x=c.getContext('2d');x.scale(k,k);
    const r=(X,Y,W,A,cr)=>{x.fillStyle=cr;x.fillRect(X,Y,W,A)},vid=(X,Y,W,A,n=1)=>{r(X-.06,Y-.06,W+.12,A+.12,'#2b3136');x.save();x.beginPath();x.rect(X,Y,W,A);x.clip();r(X,Y,W,A,'#4d8299');x.fillStyle='#8fc0d2';for(let q=X;q<X+W;q+=2.2){x.beginPath();x.moveTo(q+.7,Y);x.lineTo(q+1.05,Y);x.lineTo(q+.35,Y+A);x.lineTo(q,Y+A);x.fill()}for(let i=1;i<n;i++)r(X+W*i/n-.03,Y,.06,A,'#2b3136');x.restore()};
    r(0,0,w,h,f);const y=1.15,b=h-.12,m=w/2;r(0,h-.3,w,.3,'#8d867a');
    if(tipo=='banco'){vid(.4,y,w-.8,b-y,max(2,round(w/1.6)));r(m-.95,y,1.9,b-y,'#2b3136');vid(m-.85,y+.1,1.7,b-y-.1,2)}
    else if(tipo=='magazine'){const n=max(2,round(w/3.6)),l=w/n;for(let i=0;i<n;i++)if(i==n>>1)r(i*l+.2,y,l-.4,b-y,'#3a3430'),r(i*l+.4,y+.2,l-.8,b-y-.2,'#e8c98a');else vid(i*l+.2,y,l-.4,b-y-.35)}
    else if(tipo=='escola'||tipo=='publico'){const n=max(3,round(w/2.4))|1,l=w/n;for(let i=0;i<n;i++){const X=i*l+l/2;if(i==n>>1){r(X-.75,y,1.5,h-y,'#fff8ea');r(X-.6,y+.15,1.2,h-y-.15,'#5a3a26');r(X-.02,y+.15,.04,h-y-.15,'#33200f')}else{r(X-.62,y+.05,1.24,1.7,'#fff8ea');vid(X-.48,y+.2,.96,1.4,2)}}}
    else{const p=min(1.3,w*.28);vid(.4,y+.1,w-p-1.2,b-y-.7,2);r(w-p-.4,y+.1,p,h-y-.1,'#5a3a26');vid(w-p-.25,y+.3,p-.3,1.1);for(let i=0,l=w/round(w/.5);i*l<w-.01;i++)r(i*l,.95,l+.01,.34,i%2?'#fff':fx)}
    r(0,.08,w,.86,fx);x.fillStyle=tx_;x.textAlign='center';x.textBaseline='middle';const fo=t=>x.font='800 '+t+'px Overpass,Arial,sans-serif';x.setTransform(1,0,0,1,0,0);let t=.72*k;fo(t);const lw=x.measureText(nome).width;if(lw>940){t*=940/lw;fo(t)}x.fillText(nome,512,.54*k);
    const q=new THREE.CanvasTexture(c);q.encoding=THREE.sRGBEncoding;q.anisotropy=8;return new THREE.MeshStandardMaterial({map:q,side:THREE.DoubleSide})};
  const FAIXAS=['#a3423a','#2f5f8a','#d9a53a','#2d7059','#efe9dc','#5d6a72','#c46a3a','#7a5a86'].map(cor),lugar=(e,a,b,i)=>{const[nome,tipo]=CID.lugares[i],w=min(e.l-.1,16),h=3.6,dx=(b[0]-a[0])/e.l,dz=(b[1]-a[1])/e.l,y=max(H(e.mx,e.mz),H(e.mx-dx*w/2,e.mz-dz*w/2),H(e.mx+dx*w/2,e.mz+dz*w/2))+.05,m=new Malha(),p=(o,y)=>V(e.mx+dx*o+e.nx*.16,y,e.mz+dz*o+e.nz*.16);m.quad(p(-w/2,y),p(w/2,y),p(w/2,y+h),p(-w/2,y+h),0,0,1,1);m.faz(fachada(tipo,nome.toUpperCase(),w,h),cena,false)};
  const telhas=new Malha(),laje=new Malha(),toldo=new Malha(),caixas=[],PAL=['#efe4cf','#f3efe6','#e8c98f','#dba98a','#c9d3cb','#e9d7c9','#b9c7d2','#f0dfa8','#d9d5cc','#e2b9a4','#cbd6b8','#ffffff'].map(cor);
  for(const[lv,real,f,lug]of CID.predios){
    const q=[];for(let i=0;i<f.length;i+=2)q.push([f[i],f[i+1]]);let A=0;q.forEach((a,i)=>{const b=q[(i+1)%q.length];A+=a[0]*b[1]-b[0]*a[1]});const sg=A>0?1:-1;
    const E=q.map((a,i)=>{const b=q[(i+1)%q.length],l=hypot(b[0]-a[0],b[1]-a[1])||.01,nx=(b[1]-a[1])/l*sg,nz=-(b[0]-a[0])/l*sg,mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;return{a,b,l,nx,nz,mx,mz,frente:(r=>r<7&&rua(mx-nx*1.5,mz-nz*1.5)-r>1.6)(rua(mx+nx*1.5,mz+nz*1.5))}});
    const fr=E.filter(e=>e.frente).sort((a,b)=>b.l-a.l)[0]||E[0],base=H(fr.mx,fr.mz)+.1,k=pick(PAL).clone().lerp(BR,.25).multiplyScalar(.92+rnd()*.12),alto=lv>=5,s=alto?pick([1,2,2,3]):lv>1?pick([0,0,1,1,2]):1,T0=3.7,topo=base+T0+(lv-1)*3.1,loja=lug==null&&(!alto?rnd()<.6:rnd()<.4),pt=topo+(lv<5?.55+rnd()*.5:1);
    const el=lug==null?null:E.filter(e=>e.l>3.5).sort((a,b)=>perto(a.mx+a.nx*2,a.mz+a.nz*2,40)[0]-perto(b.mx+b.nx*2,b.mz+b.nz*2,40)[0])[0];
    for(const e of E){if(e.l<.3)continue;let[a,b]=[e.a,e.b];if((b[0]-a[0])*e.nz-(b[1]-a[1])*e.nx<0)[a,b]=[b,a];
      if(e==el)lugar(e,a,b,lug);const w=(o,y)=>V(o[0],y,o[1]),jan=e.frente||(alto&&e.l>6),nb=max(1,round(e.l/3.2)),off=floor(rnd()*8);
      if(e.frente&&e.l>2.4){const n=max(1,round(e.l/3.6));terreo.m.quad(w(a,base),w(b,base),w(b,base+T0),w(a,base+T0),off/8,0,(off+n)/8,1,k);paredes[4].m.quad(w(a,base-3),w(b,base-3),w(b,base),w(a,base),0,0,e.l/12,.24,CZ);
        if(loja){const L=min(e.l*.8,5.2),dx=(b[0]-a[0])/e.l,dz=(b[1]-a[1])/e.l,kf=pick(FAIXAS),c=(o,y,f=.14)=>V(e.mx+dx*o+e.nx*f,y,e.mz+dz*o+e.nz*f),y0=base+2.95,y1=y0+.75;toldo.quad(c(-L/2,y0),c(L/2,y0),c(L/2,y1),c(-L/2,y1),0,0,1,1,kf); // sem nome: o mapa não diz qual loja é
          if(rnd()<.4){const kc=pick(['#8c2f2b','#2f5d50','#d8d2c4','#2b4a75','#c98a2b'].map(cor)),L2=e.l*.46;toldo.quad(c(-L2,base+2.35,1.25),c(L2,base+2.35,1.25),c(L2,base+2.9,.05),c(-L2,base+2.9,.05),0,0,1,1,kc);toldo.quad(c(-L2,base+2.1,1.25),c(L2,base+2.1,1.25),c(L2,base+2.35,1.25),c(-L2,base+2.35,1.25),0,0,1,1,kc)}}
      }else paredes[4].m.quad(w(a,base-3),w(b,base-3),w(b,base+T0),w(a,base+T0),0,0,e.l/12,.55,k);
      if(lv>1){if(jan)paredes[s].m.quad(w(a,base+T0),w(b,base+T0),w(b,topo),w(a,topo),0,0,nb/4,(lv-1)/4,k);else paredes[4].m.quad(w(a,base+T0),w(b,base+T0),w(b,topo),w(a,topo),0,.55,e.l/12,.55+(lv-1)*.26,k)}
      paredes[4].m.quad(w(a,topo),w(b,topo),w(b,pt),w(a,pt),0,0,e.l/12,.05,k);
    }
    if(!real&&lv<4&&rnd()<.72){const[a,b,c,d]=q,ex=(p,o,t)=>[p[0]+(p[0]-o[0])*t,p[1]+(p[1]-o[1])*t],y=topo+.12,m1=[(b[0]+c[0])/2,(b[1]+c[1])/2],m2=[(a[0]+d[0])/2,(a[1]+d[1])/2],dp=hypot(c[0]-b[0],c[1]-b[1]),w=hypot(b[0]-a[0],b[1]-a[1]),h=y+dp*.17,t=o=>V(o[0],y,o[1]),u=o=>V(o[0],h,o[1]),ck=new THREE.Color().setHSL(.05,.1,.62+rnd()*.35);telhas.quad(t(a),t(b),u(m1),u(m2),0,0,w/3,dp/6,ck);telhas.quad(t(c),t(d),u(m2),u(m1),0,0,w/3,dp/6,ck);for(const[p,r,m]of[[b,c,m1],[a,d,m2]])paredes[4].m.tri(t(p),t(r),u(m),[0,0],[1,0],[.5,.2],k)}
    else{const ct=q.map(a=>new THREE.Vector2(a[0],a[1])),z=laje.p.length/3,g=new THREE.Color().setHSL(.09,.05,.42+rnd()*.25);q.forEach(a=>laje.v(V(a[0],topo+.08,a[1]),a[0]/3,a[1]/3,g));for(const t of THREE.ShapeUtils.triangulateShape(ct,[]))laje.i.push(...t.map(i=>i+z));
      const cx=q.reduce((s,a)=>s+a[0],0)/q.length,cz=q.reduce((s,a)=>s+a[1],0)/q.length;if(alto){const l=min(5,fr.l*.4);laje.caixa(cx,topo,cz,l,3.4,l,-fr.nz,fr.nx,3,k)}else if(rnd()<.6)caixas.push([cx,topo+.65,cz,.75,1.1,.75,0,cor('#3e78b5')])}
  }
  for(const s of paredes)s.m.faz(s.mat,cena);terreo.m.faz(terreo.mat,cena);telhas.faz(M.telha,cena);laje.faz(new THREE.MeshStandardMaterial({map:M.reboco.map,roughness:.95,side:THREE.DoubleSide}),cena);toldo.faz(liso('#ffffff',.85),cena);
  inst(new THREE.CylinderGeometry(1,.85,1,14),liso('#ffffff',.5),caixas);

  { // cidade ao longe
    const casa=[],teto=[],pre=[];const r=CID.relevo;for(let n=0;n<5200;n++){const a=rnd()*2*PI,R=250+rnd()**.8*3400,x=-80+sin(a)*R,z=10+cos(a)*R,[,k]=perto(x,z,262);if(k>=0)continue;const y=H(x,z),ro=floor(rnd()*4)*PI/2+.55+rnd()*.1;if(y>95)continue;
      if(rnd()<.13){const h=26+rnd()*34;pre.push([x,y+h/2-2,z,15+rnd()*6,h,15+rnd()*5,ro,pick(PAL)])}else{const w=9+rnd()*7,h=4+rnd()*4,d=10+rnd()*8;casa.push([x,y+h/2-1,z,w,h+2,d,ro,pick(PAL)]);teto.push([x,y+h,z,w*.74,2.2,d*.74,ro+PI/4])}}
    const g=new THREE.BoxGeometry(1,1,1),gp=new THREE.BoxGeometry(1,1,1),u=gp.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*1.25,u.getY(i)*3.5);
    inst(g,new THREE.MeshStandardMaterial({roughness:.9}),casa,false);inst(new THREE.ConeGeometry(1,1,4),liso('#a4573a',.9),teto,false);const m=paredes[1].mat.clone();m.vertexColors=false;inst(gp,m,pre,false)
  }

  /* ---------- Marcos ---------- */
  marcos(cena,M,liso,reb);

  /* ---------- Postes, fios, barreiras ---------- */
  { const po=[],br=[],tr=[],lu=[],cab=[],bar=[];let ant=null;for(let i=8;i<N-6;i+=15){let s=1,k=i;while(P[k%N].gap[s]&&k<i+8)k++;const o=P[k].w+.62;if(P[k].gap[s]){ant=null;continue}
      const p=side(k,o*s),a=atan2(T[k].x,T[k].z);po.push([p.x,p.y+4.6,p.z,1,9.4,1,a]);br.push([p.x,p.y+8.6,p.z,1.9,.1,.1,a],[p.x,p.y+7.5,p.z,1.1,.08,.08,a]);const q=side(k,(o-1.3)*s,7.25);br.push([q.x,q.y+.03,q.z,2.6,.07,.07,a]);const l=side(k,(o-2.5)*s,7.2);lu.push([l.x,l.y,l.z,.75,.13,.3,a]);if(rnd()<.22)tr.push([p.x-T[k].z*.5,p.y+6.7,p.z+T[k].x*.5,.33,.95,.33,a]);
      const at=[-.85,-.3,.3,.85].map(e=>side(k,o*s+e,8.68)).concat([side(k,o*s-.15,6.5),side(k,o*s+.12,6.2),side(k,o*s-.1,5.95)]);if(ant)at.forEach((b,j)=>{const a=ant[j],n=8,sag=j>3?.55:.32;for(let t=0;t<n;t++)for(const u of[t/n,(t+1)/n])cab.push(lerp(a.x,b.x,u),lerp(a.y,b.y,u)-sag*4*u*(1-u),lerp(a.z,b.z,u))});ant=at}
    const con=liso('#a9a69e',.95),fer=liso('#6d7072',.5,.6);inst(new THREE.CylinderGeometry(.11,.17,1,10),con,po);inst(new THREE.BoxGeometry(1,1,1),fer,br);inst(new THREE.CylinderGeometry(1,1,1,12),liso('#8d9496',.5,.3),tr);inst(new THREE.BoxGeometry(1,1,1),liso('#d9dcdc',.4,.3),lu,false);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(cab,3));cena.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x15171a})));
    const la=cor('#e2541b'),bc=cor('#ecebe6');let c=0;for(const s of[-1,1])for(let i=0;i<N;i++)if(P[i].gap[s]){const p=side(i,s*(P[i].w+1.75));bar.push([p.x,p.y+.02,p.z,1,1,STEP*1.02,atan2(T[i].x,T[i].z),c++%2?la:bc])}
    const f=new THREE.Shape();[[-.28,0],[.28,0],[.28,.12],[.12,.36],[.09,.88],[-.09,.88],[-.12,.36],[-.28,.12]].forEach((q,i)=>i?f.lineTo(...q):f.moveTo(...q));const e=new THREE.ExtrudeGeometry(f,{depth:.96,bevelEnabled:false});e.translate(0,0,-.48);inst(e,liso('#ffffff',.42),bar);
  }
  { // placas azuis de esquina e pórtico de largada
    const l=CID.esquinas.filter(e=>e[2]>=0),c=document.createElement('canvas');c.width=1024;c.height=128*Math.ceil(l.length/2+1);const x=c.getContext('2d'),m=new Malha(),mt=[];
    l.forEach((e,i)=>{const n=CID.nomes[P[e[2]].rua],a=(i%2)*512,b=floor(i/2)*128;x.fillStyle='#1d2b66';x.fillRect(a,b,512,128);x.strokeStyle='#fff';x.lineWidth=4;x.strokeRect(a+7,b+7,498,114);x.fillStyle='#fff';x.textAlign='center';x.font='700 44px Overpass,Arial,sans-serif';x.fillText(n,a+256,b+60,470);x.font='600 26px Overpass,Arial,sans-serif';x.fillText('Centro  ·  Jundiaí',a+256,b+100);
      let k=e[2],t=0;while((P[k].gap[1]||P[k].gap[-1])&&t++<12)k=wrap(k-1);k=wrap(k-1);const p=side(k,-(P[k].w+.75)),q=T[k];mt.push([p.x,p.y+1.6,p.z,.035,3.3,.035]);const y=p.y+2.75,w=.85,g=(o,h)=>V(p.x-q.z*o,y+h,p.z+q.x*o),v=1-b/c.height,u=(i%2)/2;m.quad(g(-w,0),g(w,0),g(w,.44),g(-w,.44),u,v-128/c.height,u+.5,v)});
    const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;m.faz(new THREE.MeshStandardMaterial({map:t,roughness:.35,side:THREE.DoubleSide}),cena,false);inst(new THREE.CylinderGeometry(1,1,1,8),liso('#8b9092',.4,.7),mt);
    const b=document.createElement('canvas');b.width=2048;b.height=256;const y=b.getContext('2d');y.fillStyle='#1d2b66';y.fillRect(0,0,2048,256);y.fillStyle='#fff';y.textAlign='center';y.textBaseline='middle';y.font='900 170px Overpass,Arial,sans-serif';y.fillText('CIRCUITO JUNDIAÍ',1024,140,1600);for(let i=0;i<4;i++)for(let j=0;j<4;j++)if((i+j)%2){y.fillRect(20+i*50,28+j*50,50,50);y.fillRect(1828+i*50,28+j*50,50,50)}
    const bt=new THREE.CanvasTexture(b);bt.encoding=THREE.sRGBEncoding;bt.anisotropy=8;const o=P[0].w+.6,h=6.2,z=new Malha();z.quad(side(0,-o,h),side(0,o,h),side(0,o,h+1.35),side(0,-o,h+1.35),0,0,1,1);z.faz(new THREE.MeshStandardMaterial({map:bt,roughness:.6,side:THREE.DoubleSide}),cena);
    const j=[],a=atan2(T[0].x,T[0].z);for(const s of[-1,1]){const p=side(0,s*o);j.push([p.x,p.y+3.8,p.z,.28,7.6,.28,a])}for(const e of[h-.1,h+1.45])j.push([P[0].x,P[0].y+e,P[0].z,o*2,.12,.2,a]);inst(new THREE.BoxGeometry(1,1,1),liso('#c4c8ca',.35,.8),j);
  }

  /* ---------- Vegetação ---------- */
  { const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');for(let i=0;i<1500;i++){const a=rnd()*2*PI,r=sqrt(rnd())*(195+40*sin(a*5)),g=floor(48+rnd()*62);x.save();x.translate(256+cos(a)*r,256+sin(a)*r);x.rotate(rnd()*7);x.fillStyle=`rgb(${floor(g*.68+rnd()*16)},${g},${floor(g*.36)})`;x.beginPath();x.ellipse(0,0,4+rnd()*4,11+rnd()*6,0,0,7);x.fill();x.restore()}
    const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;
    const copa=n=>{const p=[],u=[],nn=[],id=[];for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,r=sqrt(1-y*y),a=i*2.4,R=.62+rnd()*.3,ce=V(cos(a)*r*R,y*R*.72,sin(a)*r*R),s=.42+rnd()*.2,q=new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd()*6,rnd()*6,rnd()*6)),k=p.length/3;for(const[X,Y]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const v=V(X*s,Y*s,0).applyQuaternion(q).add(ce);p.push(v.x,v.y,v.z);u.push((X+1)/2,(Y+1)/2);const m=v.clone().normalize();nn.push(m.x,m.y+.35,m.z)}id.push(k,k+1,k+2,k,k+2,k+3)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));g.setIndex(id);return g};
    const fm=new THREE.MeshStandardMaterial({map:t,alphaTest:.45,side:THREE.DoubleSide,roughness:1,envMapIntensity:.6});
    fm.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;')};
    for(let n=0;n<2600;n++){const k=floor(rnd()*N),o=(rnd()<.5?-1:1)*(22+rnd()*170),x=P[k].x-T[k].z*o,z=P[k].z+T[k].x*o;if(rua(x,z)<4||!livre(x,z,3.4))continue;arv.push([x,H(x,z),z,rnd()])}
    for(const q of RIO)for(const s of[-1,1])if(rnd()<.35){const x=q[0]+s*(8+rnd()*4),z=q[1]+s*3;if(rua(x,z)>1.5&&livre(x,z,3))arv.push([x,H(x,z),z,rnd()])}
    const L=[[],[],[]],tr=[];arv.forEach((a,i)=>{const s=2.6+a[3]*2.2,h=3.4+a[3]*3,g=.75+rnd()*.5;L[i%3].push([a[0],a[1]+h+s*.45,a[2],s,s*(.8+rnd()*.3),s,rnd()*6,new THREE.Color(g*(.9+rnd()*.3),g,g*.85)]);tr.push([a[0],a[1]+h/2,a[2],.2+a[3]*.14,h+1.6,.2+a[3]*.14,rnd()*6])});
    const dm=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:t,alphaTest:.45});L.forEach(l=>{const o=inst(copa(60),fm,l);if(o)o.customDepthMaterial=dm});inst(new THREE.CylinderGeometry(.75,1.25,1,8),liso('#5d5145',1),tr);
    // palmeiras
    const c2=document.createElement('canvas');c2.width=128;c2.height=512;const y=c2.getContext('2d');y.strokeStyle='#6f7f3a';y.lineWidth=5;y.beginPath();y.moveTo(64,512);y.lineTo(64,6);y.stroke();for(let i=0;i<62;i++){const b=500-i*8,w=60*sin(PI*min(1,(i+5)/66))**.6;for(const s of[-1,1]){y.strokeStyle=`rgb(${60+rnd()*30},${95+rnd()*45},40)`;y.lineWidth=4;y.beginPath();y.moveTo(64,b);y.quadraticCurveTo(64+s*w*.6,b-14,64+s*w,b-34);y.stroke()}}
    const t2=new THREE.CanvasTexture(c2);t2.encoding=THREE.sRGBEncoding;const p=[],u=[],id=[];for(let f=0;f<17;f++){const a=f*2.4,e=.95-f*.085,n=6;for(let i=0;i<=n;i++){const s=i/n,r=3.5*s*cos(e*.6),h=3.2*(s*sin(e)-s*s*.95),w=.62;const k=p.length/3;for(const g of[-1,1]){p.push(cos(a)*r-sin(a)*g*w,h-abs(g)*.12,sin(a)*r+cos(a)*g*w);u.push((g+1)/2,s)}if(i<n)id.push(k,k+1,k+2,k+1,k+3,k+2)}}
    const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(p,3));pg.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));pg.setIndex(id);pg.computeVertexNormals();
    const pf=[],pt=[];palm.forEach(a=>{const h=7+a[3]*7;pt.push([a[0],a[1]+h/2,a[2],1,h,1,0]);pf.push([a[0],a[1]+h,a[2],1,1,1,rnd()*6])});const po=inst(pg,new THREE.MeshStandardMaterial({map:t2,alphaTest:.4,side:THREE.DoubleSide,roughness:.7}),pf);if(po)po.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:t2,alphaTest:.4});inst(new THREE.CylinderGeometry(.17,.27,1,10),liso('#8f877a',1),pt);
  }
  function livre(x,z,m){if(!livre.g){livre.g=new Set();for(const[, ,f]of CID.predios){let X=f.filter((_,i)=>i%2==0),Z=f.filter((_,i)=>i%2);const cx=X.reduce((a,b)=>a+b)/X.length,cz=Z.reduce((a,b)=>a+b)/Z.length;for(let i=0;i<X.length;i++){const j=(i+1)%X.length;for(let t=0;t<1;t+=.12)for(let s=0;s<=1;s+=.2)livre.g.add(floor(lerp(lerp(X[i],X[j],t),cx,s)/3)*10000+floor(lerp(lerp(Z[i],Z[j],t),cz,s)/3))}}
      for(const b of Object.values(CID.marcos))for(let a=-b[4]/2-3;a<=b[4]/2+3;a+=2)for(let e=-b[5]/2-3;e<=b[5]/2+3;e+=2)livre.g.add(floor((b[0]+a*b[2]-e*b[3])/3)*10000+floor((b[1]+a*b[3]+e*b[2])/3))}
    for(const a of[-m,0,m])for(const b of[-m,0,m])if(livre.g.has(floor((x+a)/3)*10000+floor((z+b)/3)))return false;return true}
}

/* ---------- Marcos históricos, modelados a partir de fotos ---------- */
function marcos(cena,M,liso,reb){
  const base=(n,fx,fz)=>{ // eixo z local aponta para a fachada
    const b=CID.marcos[n],o=[[b[2],b[3],b[5],b[4]],[-b[2],-b[3],b[5],b[4]],[-b[3],b[2],b[4],b[5]],[b[3],-b[2],b[4],b[5]]];let alvo;
    if(fx!=null)alvo=[fx,fz];else{let m=1e9;for(const p of P){const d=hypot(p.x-b[0],p.z-b[1]);if(d<m){m=d;alvo=[(p.x-b[0])/d,(p.z-b[1])/d]}}}
    const f=o.sort((p,q)=>q[0]*alvo[0]+q[1]*alvo[1]-p[0]*alvo[0]-p[1]*alvo[1])[0],g=new THREE.Group(),fxz=[b[0]+f[0]*f[3]/2,b[1]+f[1]*f[3]/2];g.position.set(b[0],H(...fxz)+.12,b[1]);g.rotation.y=atan2(f[0],f[1]);cena.add(g);return{g,w:f[2],d:f[3]}};
  const add=(g,geo,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o},cx=(g,w,h,d,m,x,y,z)=>add(g,new THREE.BoxGeometry(w,h,d),m,x,y+h/2,z);
  const painel=(g,w,h,m,x,y,z,ry=0)=>{const o=add(g,new THREE.PlaneGeometry(w,h),m,x,y+h/2,z);o.rotation.y=ry;return o};
  const perfil=(g,pts,d,m,z)=>{const s=new THREE.Shape();pts.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));return add(g,new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}),m,0,0,z)};
  const telhado=(g,w,d,y,h,m,q=0,x=0,z=0)=>{const a=new Malha(),W=w/2,D=d/2,c=[V(-W,y,D),V(W,y,D),V(W,y,-D),V(-W,y,-D)],e=w>d?[V(-W+q,y+h,0),V(W-q,y+h,0)]:[V(0,y+h,D-q),V(0,y+h,-D+q)];
    if(w>d){a.quad(c[0],c[1],e[1],e[0],0,0,w/3,D/3);a.quad(c[2],c[3],e[0],e[1],0,0,w/3,D/3);a.tri(c[1],c[2],e[1],[0,0],[d/3,0],[d/6,1]);a.tri(c[3],c[0],e[0],[0,0],[d/3,0],[d/6,1])}else{a.quad(c[1],c[2],e[1],e[0],0,0,d/3,W/3);a.quad(c[3],c[0],e[0],e[1],0,0,d/3,W/3);a.tri(c[0],c[1],e[0],[0,0],[w/3,0],[w/6,1]);a.tri(c[2],c[3],e[1],[0,0],[w/3,0],[w/6,1])}const o=a.faz(m,g);o.position.set(x,0,z)};
  const placa=(g,t,w,x,y,z,f,c,px=66)=>{const k=document.createElement('canvas');k.width=1024;k.height=96;const q=k.getContext('2d');if(f){q.fillStyle=f;q.fillRect(0,0,1024,96)}q.fillStyle=c;q.font=`700 ${px}px Overpass,Arial,sans-serif`;q.textAlign='center';q.textBaseline='middle';q.fillText(t,512,52,980);const e=new THREE.CanvasTexture(k);e.encoding=THREE.sRGBEncoding;painel(g,w,w*96/1024,new THREE.MeshStandardMaterial({map:e,transparent:!f,roughness:.6}),x,y,z)};

  { // Catedral: duas torres, empena central com rosácea e janelas ogivais
    const a=CID.marcos.catedral,{g}=base('catedral',-.5,-.87),ow='#f1d9a0',cl='#fbf0d0',W=22,Dp=54,z0=26,par=liso(ow,.88),bor=liso(cl,.85),cz=liso('#6f6a66',.8);par.map=M.reboco.map;
    const lado=new Pintor(1024,512,ow);for(let i=0;i<4;i++){const x=i*256;lado.r(x,0,38,512,cl,220);lado.ogiva(x+92,110,106,300,cl,190);lado.ogiva(x+108,132,74,268,'#26364a',70,.1,.5);for(const[c,k]of[['#8c2f35',0],['#c79a35',1],['#2f5f86',2],['#3d7a55',3]]){lado.c.fillStyle=c+'99';for(let q=0;q<5;q++)lado.c.fillRect(x+112+((q+k)%4)*17,190+q*40+k*7,14,26)}}lado.r(0,0,1024,26,cl,210).r(0,470,1024,42,'#b9ad93',190).suja(reb,.6);const ml=lado.material();ml.map.repeat.set(2,1);ml.normalMap.repeat.set(2,1);ml.roughnessMap.repeat.set(2,1);
    cx(g,W-1,13,Dp,par,0,0,-1);for(const s of[-1,1])painel(g,Dp,13,ml,s*(W/2-.45),0,-1,s*PI/2);telhado(g,W,Dp,13,7,cz,0,0,-1);cx(g,33,11,13,par,0,0,-14);telhado(g,33.6,13.6,11,5,cz,0,0,-14);
    const f=new Pintor(1024,1536,ow);f.r(0,0,60,1536,cl,200).r(964,0,60,1536,cl,200).r(0,1470,1024,66,'#b9ad93',200);f.ogiva(282,770,460,766,cl,200);f.ogiva(322,820,380,716,'#e6cf97',90);f.r(352,1140,320,396,'#4c2f1f',60,.55);f.r(508,1140,8,396,'#2b1a10',30);for(let i=0;i<4;i++)for(let j=0;j<4;j++)f.r(366+i*76+(i>1?8:0),1156+j*92,60,76,'#5d3b28',85,.5);
    f.ogiva(372,850,280,260,'#223044',55,.1,.5);for(let i=1;i<4;i++)f.r(372+i*70-5,870,10,240,cl,150);f.r(330,1112,364,24,cl,205);f.forma(c=>c.arc(512,560,112,0,7),cl,205);f.forma(c=>c.arc(512,560,88,0,7),'#26364a',60,.1,.5);for(let i=0;i<8;i++)f.forma(c=>{const q=i*PI/4;c.arc(512+cos(q)*54,560+sin(q)*54,20,0,7)},['#a33d45','#d0a53e','#3e76a5'][i%3],70,.15,.3);f.forma(c=>c.arc(512,560,22,0,7),cl,150);f.r(0,700,1024,18,cl,200).suja(reb,.5);
    const mf=f.material(),w=11.4,hh=17;painel(g,w,hh,mf,0,0,z0+1.35);cx(g,w,hh,2,par,0,0,z0+.3);perfil(g,[[-w/2-.3,hh],[w/2+.3,hh],[0,hh+7.2]],2.4,par,z0-.8);for(const s of[-1,1]){const o=cx(g,hypot(w/2+.4,7.4),.5,3,bor,s*(w/4+.05),hh+3.5,z0+.4);o.rotation.z=-s*atan2(7.3,w/2+.3)}
    cx(g,.25,2,.25,bor,0,hh+7.2,z0+.4);cx(g,1.1,.25,.25,bor,0,hh+8.3,z0+.4);
    const t=new Pintor(512,1536,ow);t.r(0,0,56,1536,cl,215).r(456,0,56,1536,cl,215);for(const y of[20,430,760])t.r(0,y,512,26,cl,220);for(const x of[120,276]){t.ogiva(x,90,116,320,cl,195);t.ogiva(x+16,114,84,290,'#1c1a17',40,.9);for(let i=0;i<9;i++)t.r(x+16,190+i*24,84,9,'#6b6253',90)}t.forma(c=>c.arc(256,590,82,0,7),cl,200);t.forma(c=>c.arc(256,590,62,0,7),'#f6f3ea',120,.4);t.c.strokeStyle='#222';t.c.lineWidth=7;t.c.beginPath();t.c.moveTo(256,545);t.c.lineTo(256,590);t.c.lineTo(288,606);t.c.stroke();t.ogiva(188,860,136,470,cl,195);t.ogiva(210,890,92,430,'#26364a',60,.1,.5);t.r(0,1470,512,66,'#b9ad93',205).suja(reb,.5);const mt=t.material(),tw=5.4,th=26;
    for(const s of[-1,1]){const x=s*(w/2+tw/2);cx(g,tw-.1,th,tw,par,x,0,z0-.6);painel(g,tw,th,mt,x,0,z0-.6+tw/2+.06);painel(g,tw,th,mt,x+s*(tw/2+.06),0,z0-.6,s*PI/2);painel(g,tw,th,mt,x,0,z0-.6-tw/2-.06,PI);painel(g,tw,th,mt,x-s*(tw/2+.06),0,z0-.6,-s*PI/2);cx(g,tw+.7,.6,tw+.7,bor,x,th,z0-.6);cx(g,tw-.6,1.6,tw-.6,par,x,th+.6,z0-.6);
      const c=add(g,new THREE.ConeGeometry(2.6,4.2,4),cz,x,th+4.3,z0-.6);c.rotation.y=PI/4;for(const a of[-1,1])for(const b of[-1,1]){cx(g,.7,1.9,.7,bor,x+a*2.5,th+.6,z0-.6+b*2.5);const p=add(g,new THREE.ConeGeometry(.52,1.8,4),bor,x+a*2.5,th+3.4,z0-.6+b*2.5);p.rotation.y=PI/4}cx(g,.14,1.8,.14,bor,x,th+6.2,z0-.6);cx(g,.8,.14,.14,bor,x,th+7.2,z0-.6)}
    for(let i=0;i<5;i++)cx(g,15-i*.8,.17*(5-i),.5,liso('#bdb7aa',.9),0,0,z0+1.6+i*.5);
  }
  { // Teatro Polytheama: fachada branca com frontões curvos e marquise de ferro
    const{g,w,d}=base('poly'),br='#f5f4f0',par=liso(br,.85),h=12.5,fe=liso('#23272b',.45,.6);par.map=M.reboco.map;cx(g,w-.2,h-1,d-.4,par,0,0,-.2);telhado(g,w-1,d-3,h-1,3,liso('#7b7f80',.6,.3),0,0,-1);
    const f=new Pintor(2048,1024,br),X=[0,300,680,1368,1748,2048-44];for(const x of X)f.r(x,60,44,964,'#ffffff',225);for(let y=560;y<1000;y+=58)f.r(0,y,2048,5,'#d5d4cf',90);f.r(0,300,2048,14,'#fff',210).r(0,520,2048,18,'#fff',215).r(0,962,2048,62,'#c9c7c0',220);
    const j=(x,y,a,b)=>{f.r(x-14,y-14,a+28,b+28,'#fff',205);f.r(x,y,a,b,'#161b20',50,.15,.4);for(let i=1;i<6;i++)f.r(x+a*i/6-2,y,4,b,'#3a4147',120,.5);for(let i=1;i<4;i++)f.r(x,y+b*i/4-2,a,4,'#3a4147',120,.5)};j(140,350,110,120);j(1798,350,110,120);j(900,340,248,140);j(760,350,72,120);j(1216,350,72,120);j(960,130,128,110);for(const x of[195,1853])f.forma(c=>{c.arc(x,318,86,PI,0);c.arc(x,318,64,0,PI,true)},'#fff',235);
    for(const x of[110,924,1740]){f.r(x-16,650,232,374,'#fff',200);f.r(x,668,200,356,'#5b3a24',60,.5);for(const k of[8,72,136])f.vidro(x+k,690,54,210,1,3,'#6b4730')}for(const x of[560,1430])f.arco(x,800,54,90,'#15181b',50,.4);f.suja(reb,.35);painel(g,w,h,f.material(),0,0,d/2+.05);
    const cur=(x,l,y,k)=>{const s=new THREE.Shape();s.moveTo(x-l/2,h-.1);s.lineTo(x-l/2,h+y*.35);s.quadraticCurveTo(x-l*.36,h+y*.4,x-l*.28,h+y*.75);s.quadraticCurveTo(x,h+y*1.3,x+l*.28,h+y*.75);s.quadraticCurveTo(x+l*.36,h+y*.4,x+l/2,h+y*.35);s.lineTo(x+l/2,h-.1);add(g,new THREE.ExtrudeGeometry(s,{depth:.5,bevelEnabled:false,curveSegments:16}),par,0,0,d/2-.4)};cur(0,w*.34,2.4);cur(-w*.36,w*.2,1.3);cur(w*.36,w*.2,1.3);for(const x of X)cx(g,.75,1.5,.6,par,(x+22)/2048*w-w/2,h-.1,d/2-.1);
    const m=cx(g,w*.74,.14,2.2,fe,0,4.75,d/2+1.15);m.rotation.x=.08;for(let i=0;i<9;i++){const x=(i/8-.5)*w*.72;cx(g,.08,.08,2.1,fe,x,4.5,d/2+1.05);const b=cx(g,.08,1.5,.08,fe,x,3.6,d/2+.6);b.rotation.x=.85}
  }
  { // Solar do Barão
    const{g,w,d}=base('solar'),p=new Pintor(2048,560,'#f3ead6');for(let i=0;i<8;i++){const x=i*256;p.r(x+72,40,112,200,'#fffaf0',185);p.vidro(x+88,56,80,170,2,3,'#f7f3ea');for(const s of[46,184]){p.r(x+s,46,28,184,'#c9b98f',190,.6);for(let k=0;k<16;k++)p.r(x+s+3,54+k*11,22,4,'#a8996f',150)}if(i==3){p.arco(x+66,300,124,260,'#fffaf0',190);p.arco(x+80,316,96,244,'#4a3222',60,.5)}else{p.r(x+76,320,104,150,'#fffaf0',185);p.vidro(x+90,334,76,122,2,2,'#f7f3ea')}}p.r(0,0,2048,20,'#fffaf0',225).r(0,268,2048,14,'#fffaf0',205).r(0,508,2048,52,'#b3a78c',205).suja(reb,.6);
    const m=p.material(),par=liso('#f3ead6',.9),h=9;par.map=M.reboco.map;cx(g,w-.1,h,d-.1,par,0,0,0);painel(g,w,h,m,0,0,d/2+.02);telhado(g,w+1.4,d+1.4,h,3.4,M.telha,d/2);cx(g,w+1,.3,d+1,liso('#fffaf0',.8),0,h-.25,0);placa(g,'MUSEU HISTÓRICO E CULTURAL',7,0,4.35,d/2+.1,'#26324f','#fff');
  }
  { // Mosteiro de São Bento: branco com molduras salmão
    const{g,w,d}=base('bento'),br='#f4efe4',sa='#d99a7c',fw=16,h=10,p=new Pintor(1024,640,br);p.r(0,560,1024,80,'#cf8e70',205).r(0,250,1024,16,sa,210).r(0,0,1024,18,sa,220);for(const x of[0,974,300,674])p.r(x,18,50,542,x&&x<900?sa:br,205);for(const x of[96,170,770,844])p.arco(x,110,60,120,sa,190),p.arco(x+11,122,38,108,'#22262a',60,.2,.4);p.arco(380,200,264,430,sa,215);p.arco(420,240,184,390,br,150);p.r(440,340,144,290,'#e9e4d8',100,.6);p.r(509,340,6,290,'#b9b2a2',70);p.suja(reb,.5);
    const par=liso(br,.9);par.map=M.reboco.map;const s=liso(sa,.85),z=d/2;cx(g,fw,h,d-2,par,0,0,-1);painel(g,fw,h,p.material(),0,0,z+.05);perfil(g,[[-fw/2-.4,h],[fw/2+.4,h],[0,h+4]],1,par,z-.9);for(const q of[-1,1]){const o=cx(g,hypot(fw/2+.5,4.1),.42,1.5,s,q*(fw/4+.1),h+1.9,z-.4);o.rotation.z=-q*atan2(4,fw/2+.4)}add(g,new THREE.TorusGeometry(.75,.16,8,24),s,0,h+1.5,z+.14);telhado(g,fw,d-2,h,3.8,M.telha,0,0,-1);cx(g,.18,1.8,.18,s,0,h+4,z-.4);cx(g,.9,.18,.18,s,0,h+5,z-.4);
    for(const q of[-1,1]){const l=(w-fw)/2,x=q*(fw/2+l/2);cx(g,l,7,d-8,par,x,0,-4);telhado(g,l+.8,d-7,7,2.2,M.telha,2,x,-4);cx(g,l,3,.35,par,x,0,z-.4);cx(g,l,.4,.42,s,x,2.7,z-.4)}placa(g,'MOSTEIRO DE SÃO BENTO',5.6,-(fw/2+3.4),2.15,z-.18,null,'#6b2430');
  }
  { // Gabinete de Leitura
    const{g,w,d}=base('gabinete'),p=new Pintor(2048,820,'#e7dcc3');for(let i=0;i<8;i++)for(let j=0;j<3;j++){const x=i*256,y=30+j*266;if(j==2&&i%3==1){p.r(x+58,y+10,140,250,'#fff7e6',190);p.r(x+72,y+24,112,236,'#4b3020',60,.5)}else{p.r(x+52,y+20,152,200,'#fff7e6',190);p.vidro(x+68,y+36,120,166,2,3,'#8b8f8f')}}for(const y of[0,268,534])p.r(0,y,2048,18,'#fff7e6',220);p.r(0,770,2048,50,'#a89c82',205).suja(reb,.6);const par=liso('#e7dcc3',.9),h=11.5;par.map=M.reboco.map;cx(g,w-.1,h+.8,d-.1,par,0,0,0);painel(g,w,h,p.material(),0,0,d/2+.02);placa(g,'GABINETE DE LEITURA RUY BARBOSA',11,0,h-.35,d/2+.08,'#5a2a22','#fff');
  }
  { // Cine Marabá: marquise com letreiro, grade de enrolar e platibanda em degraus, a partir de foto antiga
    const{g,w,d}=base('maraba'),cl='#efe2c4',par=liso(cl,.9),esc=liso('#23272d'),h=9.5,z=d/2;par.map=M.reboco.map;cx(g,w,h,d,par,0,0,0);
    const f=new Pintor(1024,560,cl);for(const x of[40,330,630,920])f.r(x,0,64,300,'#fff6df');for(const x of[150,440,740]){f.r(x-10,70,190,170,'#fff6df');f.vidro(x,80,170,150,3,2,'#6b5136')}
    f.r(90,350,560,210,'#1d2024');f.c.strokeStyle='#5d6670';f.c.lineWidth=2;for(let i=-12;i<34;i++){f.c.beginPath();f.c.moveTo(90+i*18,350);f.c.lineTo(300+i*18,560);f.c.moveTo(300+i*18,350);f.c.lineTo(90+i*18,560);f.c.stroke()}f.r(0,350,90,210,cl).r(650,350,374,210,cl).r(355,350,26,210,'#3a4048').r(700,370,230,190,'#7d858a');for(let y=378;y<556;y+=12)f.r(700,y,230,4,'#5f676c');f.r(1000,350,24,210,cl);
    painel(g,w,h,f.material(),0,0,z+.05);[[.66,.7],[.46,1.3],[.26,1.9]].forEach(([k,a])=>cx(g,w*k,a,.5,par,0,h,z-.3));
    cx(g,w*.7,1.15,2.3,esc,-w*.1,3.45,z+1.15);placa(g,'M  A  R  A  B  Á',w*.66,-w*.1,3.5,z+2.33,'#23272d','#fff',88);cx(g,w*.7,.12,2.34,liso('#f4ecd8'),-w*.1,3.36,z+1.15);
  }
  { // Câmara Municipal: laje de concreto sobre pilares, vidro recuado, mureta e três mastros
    const{g,w,d}=base('camara'),con=liso('#c9c2b4',.95),vd=liso('#4d8299'),W=w*.8,D=d*.62,z=D/2;con.map=M.reboco.map;cx(g,W,.5,D,con,0,-.35,0);cx(g,W-3,3.2,D-4,vd,0,.1,-.6);for(let i=0;i<15;i++)cx(g,.12,3.2,.12,liso('#3a4046'),-W/2+1.6+i*(W-3.2)/14,.1,z-2.55);cx(g,W+.8,1.35,D+.8,con,0,3.3,0);for(let i=0;i<8;i++)for(const s of[-1,1])cx(g,.35,3.2,.55,con,-W/2+.3+i*(W-.6)/7,.1,s*(z-.35));
    placa(g,'CÂMARA MUNICIPAL DE JUNDIAÍ',9.5,0,3.55,z+.45,null,'#26324f');cx(g,W*.36,1.1,.35,con,-W*.3,-.3,z+1.9);const ms=liso('#d9dcdc');[['#1f8a4c','#f2c230'],['#f4f4f0','#2b2b2b'],['#2f6fb5','#fff']].forEach(([a,b],i)=>{const x=W*.08+i*1.5;add(g,new THREE.CylinderGeometry(.05,.07,8,8),ms,x,4,z+1.9);cx(g,1.15,.75,.04,liso(a),x+.62,7,z+1.9);cx(g,.5,.3,.06,liso(b),x+.62,7.22,z+1.9)});
  }
  { // Pinacoteca: antigo grupo escolar de 1896. As janelas em arco são reais; o resto da fachada é estimado
    const{g,w,d}=base('pinacoteca'),cl='#f0d7a4',mo='#fff6e2',h=8,z=d/2,n=max(5,round(w/3.4))|1,f=new Pintor(2048,round(2048*h/w),cl),A=f.h,k=2048/w,l=2048/n;f.r(0,A-1.1*k,2048,1.1*k,'#b9a988').r(0,0,2048,.5*k,mo);
    for(let i=0;i<n;i++){const x=(i+.5)*l,a=1.7*k,m=i==n>>1;f.r(i*l-.15*k,.5*k,.3*k,A,mo);f.arco(x-a/2-.18*k,1.5*k,a+.36*k,m?A:4.9*k,mo);f.arco(x-a/2,1.68*k,a,m?A:4.55*k,m?'#5a3a26':'#4d8299');for(const q of[-.17,.17])f.r(x+a*q-.04*k,1.8*k,.08*k,m?A:4.4*k,mo);f.r(x-a/2,3.2*k,a,.1*k,mo)}
    const par=liso(cl,.9),b=liso(mo,.8);par.map=M.reboco.map;cx(g,w-.1,h,d-.1,par,0,0,0);painel(g,w,h,f.material(),0,0,z+.05);cx(g,w+.7,.35,d+.7,b,0,h-.2,0);telhado(g,w+.8,d+.8,h+.1,3,M.telha,min(w,d)*.4);perfil(g,[[-w*.16,h+.1],[w*.16,h+.1],[0,h+2.6]],.6,b,z-.2);placa(g,'PINACOTECA',5.2,0,h+.45,z+.45,null,'#7a4a2a');for(let i=0;i<4;i++)cx(g,4.4-i*.4,.22*(4-i),.45,liso('#c9c0ae'),0,0,z+.25+i*.45);
  }
  if(CID.posto){ // posto de combustível: cobertura, bombas e loja
    const[x,z,nome]=CID.posto,[,k]=perto(x,z,60),g=new THREE.Group(),br=liso('#f4f1ea'),az=liso('#2c5f8a');g.position.set(x,H(x,z)+.05,z);g.rotation.y=atan2(P[k].x-x,P[k].z-z);cena.add(g);
    cx(g,12,.12,10,liso('#b9b6ae'),0,-.1,0);cx(g,11,.9,6.5,br,0,4.5,1.2);cx(g,11.1,.35,6.6,az,0,4.6,1.2);for(const s of[-1,1]){cx(g,.4,4.6,.4,br,s*3.4,0,1.2);for(const q of[-1,1]){cx(g,.7,1.6,.5,liso('#d8453a'),s*3.4+q*.95,.1,1.2);cx(g,.5,.4,.54,liso('#26323a'),s*3.4+q*.95,1.1,1.2)}}cx(g,9,3.1,2.6,br,0,0,-3.4);cx(g,6.5,1.7,.1,liso('#4d8299'),0,.7,-2.08);placa(g,nome.toUpperCase(),8.5,0,4.55,4.52,'#2c5f8a','#fff');
  }
  { // Ponte Torta: arco de tijolos com contrafortes
    const b=CID.marcos.ponte,g=new THREE.Group();g.position.set(b[0],H(b[0],b[1])-.4,b[1]);g.rotation.y=atan2(-b[3],b[2])+PI/2;cena.add(g);const s=new THREE.Shape(),m=M.tijolo.clone(),t=c=>{const q=c.clone();q.repeat.set(.42,.42);q.needsUpdate=true;return q};m.map=t(m.map);m.normalMap=t(m.normalMap);
    s.moveTo(-9.4,-4);s.lineTo(-8.3,8.2);s.lineTo(8.3,9.3);s.lineTo(9.4,-4);s.lineTo(5.6,-4);s.lineTo(5.6,1.4);s.absellipse(0,1.4,5.6,5.5,0,PI,false);s.lineTo(-5.6,-4);const e=new THREE.ExtrudeGeometry(s,{depth:3.6,bevelEnabled:false,curveSegments:28});add(g,e,m,0,0,-1.8);
    for(let i=0;i<31;i++){const a=PI*i/30,o=add(g,new THREE.BoxGeometry(.7,.42,3.8),m,cos(a)*5.85,1.4+sin(a)*5.8,0);o.rotation.z=a}const c=cx(g,17,.35,4,liso('#a3634a',.95),0,8.6,0);c.rotation.z=.066;const f=liso('#3a3d40',.5,.6);for(let i=0;i<7;i++)for(const z of[-1.8,1.8])cx(g,.06,1.1,.06,f,-7.8+i*2.6,8.45+i*.17,z);
  }
}
