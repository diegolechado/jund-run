'use strict';
/* Estilo de desenho animado: luz em degraus, texturas simplificadas, céu pintado, contorno do carro e fumaça. */

/* ---------- Cores: saturação aplicada no fim de cada pixel ---------- */
const VIVO=1.3; // 1 = cores originais
THREE.ShaderChunk.tonemapping_pars_fragment=THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',
  `vec3 CustomToneMapping( vec3 color ) { color*=toneMappingExposure; return clamp(mix(vec3(dot(color,vec3(.2126,.7152,.0722))),color,${VIVO.toFixed(2)}),0.,1.); }`);

/* ---------- Texturas: poucos detalhes sobre a cor dada ou a média ---------- */
function simplifica(t,px,forca,cor){
  const tela=n=>{const c=document.createElement('canvas');c.width=c.height=n;return c.getContext('2d')},p=tela(px),m=tela(1),g=tela(512);
  p.drawImage(t.image,0,0,px,px);m.drawImage(p.canvas,0,0,1,1);const[r,v,b]=m.getImageData(0,0,1,1).data;
  g.fillStyle=cor||`rgb(${r},${v},${b})`;g.fillRect(0,0,512,512);g.globalAlpha=forca;g.drawImage(p.canvas,0,0,512,512);return new THREE.CanvasTexture(g.canvas);
}

/* ---------- Materiais: sombra, meio-tom e luz ---------- */
function desenha(cena){
  const tons=new THREE.DataTexture(new Uint8Array([0,0,0,0,150,255,255,255]),8,1,THREE.LuminanceFormat);tons.minFilter=tons.magFilter=THREE.NearestFilter;tons.needsUpdate=true;
  const feitos=new Map(),troca=m=>{
    if(!m.isMeshStandardMaterial)return m;if(feitos.has(m))return feitos.get(m);
    const n=new THREE.MeshToonMaterial({gradientMap:tons});
    for(const k of['map','emissiveMap','transparent','opacity','alphaTest','side','vertexColors','depthWrite','emissiveIntensity','polygonOffset','polygonOffsetFactor','polygonOffsetUnits'])n[k]=m[k];
    n.color.copy(m.color);if(m.alphaTest&&m.alphaTest<.5)n.color.setRGB(1.2,2,1); // folhas mais verdes e claras
    n.emissive.copy(m.emissive);n.onBeforeCompile=m.onBeforeCompile;feitos.set(m,n);return n};
  cena.traverse(o=>{if(o.isMesh)o.material=troca(o.material)});return troca;
}

/* ---------- Céu ---------- */
const HORIZONTE='#cdeaf7';
function pintaCeu(){ // metade de cima da esfera; o sol fica em u=.6
  const W=4096,A=1024,c=document.createElement('canvas');c.width=W;c.height=A;const x=c.getContext('2d'),y=g=>A*(1-g/90),lar=g=>1/cos(g*PI/180);
  const f=x.createLinearGradient(0,0,0,A);f.addColorStop(0,'#2f8fe0');f.addColorStop(.55,'#62b8f0');f.addColorStop(1,HORIZONTE);x.fillStyle=f;x.fillRect(0,0,W,A);
  const gs=Math.asin(SOL.y)*180/PI,us=.6*W;for(const[r,k]of[[64,'#fff6c440'],[46,'#fff3a870'],[30,'#fff2a0']]){x.fillStyle=k;x.beginPath();x.ellipse(us,y(gs),r*lar(gs),r,0,0,7);x.fill()}
  // sorteio próprio: usar rnd() aqui mudaria os prédios da cidade
  let s=11;const al=()=>(s=s*16807%2147483647)/2147483647;
  for(let i=0;i<26;i++){
    const g=9+al()*30,cx=(i+al()*.7)/26*W,b=y(g),t=(.6+al()*.8)*(.55+g/45),e=lar(g),n=4+floor(al()*3),bolas=[];if(abs(cx-us)<260&&abs(g-gs)<16)continue;
    for(let k=0;k<n;k++){const q=(k/(n-1)-.5)*2;bolas.push([q*70*t,(30+26*(1-q*q)+al()*10)*t])}
    for(const d of[-W,0,W])for(const[cor,dy]of[['#cfe6f6',0],['#ffffff',-11*t]]){x.save();x.beginPath();x.rect(0,0,W,b+dy);x.clip();x.fillStyle=cor;for(const[o,r]of bolas){x.beginPath();x.ellipse(cx+d+o*e,b-r*.35+dy*.4,r*e,r,0,0,7);x.fill()}x.restore()}
  }
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;return t;
}

/* ---------- Contorno: casca escura, um pouco maior, vista por dentro ---------- */
function contorna(raiz,esp=.022){
  const l=[];raiz.traverse(o=>{if(o.isMesh&&o.geometry.attributes.normal&&o.userData.contorno)l.push(o)});
  for(const o of l){const m=new THREE.MeshBasicMaterial({color:0x000000,side:THREE.BackSide,map:o.material.alphaTest?o.material.map:null,alphaTest:o.material.alphaTest}),e=(esp/o.scale.y).toFixed(4);
    m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=position+normal*${e};`)};m.customProgramCacheKey=()=>'contorno'+e;
    o.add(new THREE.Mesh(o.geometry,m))}
}

/* ---------- Fumaça da derrapagem ---------- */
class Fumaca{
  constructor(cena,n=40){
    const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');for(const[k,a,b,r]of[['#d3dde6',64,64,62],['#ffffff',60,56,53]]){x.fillStyle=k;x.beginPath();x.arc(a,b,r,0,7);x.fill()}
    const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;this.i=0;this.resto=0;
    this.l=Array.from({length:n},()=>{const o=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));o.visible=false;o.userData.v=9;cena.add(o);return o});
  }
  limpa(){for(const o of this.l){o.visible=false;o.userData.v=9}}
  passo(dt,solta,S){
    this.resto=solta?this.resto+dt*44:0;
    while(this.resto>=1){this.resto--;const o=this.l[this.i++%this.l.length],s=this.i%2?1:-1,f=sin(S.h),g=cos(S.h);o.position.set(S.x-f*1.3+g*s*.72,S.y,S.z-g*1.3-f*s*.72);o.userData={v:0,y:S.y,t:.5+Math.random()*.5,x:(Math.random()-.5)*1.2,z:(Math.random()-.5)*1.2}}
    for(const o of this.l){const u=o.userData;if(u.v>=1){o.visible=false;continue}u.v+=dt/.7;o.position.x+=u.x*dt;o.position.z+=u.z*dt;const k=u.v<.6?.55+u.v:max(0,(1-u.v)*2.875);const r=max(.001,k*u.t*1.2);o.scale.setScalar(r);o.position.y=u.y+r*.55+u.v*.5; // apoiada no chão, sem ser cortada
      o.visible=u.v<1}
  }
}
