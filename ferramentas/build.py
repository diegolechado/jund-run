# Gera cidade.json a partir do OpenStreetMap (area.json) e dos blocos de altitude Terrarium.
import json,math,random,os,contextlib,io
from PIL import Image,ImageDraw
with contextlib.redirect_stdout(io.StringIO()):
    from route import *
random.seed(11)
OUT='/Users/diego.lechado/Documents/Code/jogo-corrida-jundiai/assets/cidade.json'
CL=math.cos(math.radians(LA))
def ll(x,z):return LA-z/110750,LO+x/(111320*CL)
IM={}
def alt(la,lo,z,pref):
    n=2**z;r=math.radians(la);x=(lo+180)/360*n*256-.5;y=(1-math.asinh(math.tan(r))/math.pi)/2*n*256-.5
    def px(i,j):
        k=(i//256,j//256)
        if (z,k) not in IM:IM[z,k]=Image.open(f'{pref}{k[0]}_{k[1]}.png').convert('RGB').load()
        c=IM[z,k][i%256,j%256];return c[0]*256+c[1]+c[2]/256-32768
    i,j=math.floor(x),math.floor(y);u,v=x-i,y-j
    return (px(i,j)*(1-u)+px(i+1,j)*u)*(1-v)+(px(i,j+1)*(1-u)+px(i+1,j+1)*u)*v
# --- rota
with contextlib.redirect_stdout(io.StringIO()):
    R=run('R',[(-23.1951,-46.8806),(-23.1925,-46.8813),(-23.1906,-46.8830),(-23.18885,-46.8840),(-23.1846,-46.8872)])
raw=[(xy(N[r[0]]),r[1]) for r in R]
p=[];
for q,nm in raw:
    if not p or math.dist(p[-1][0],q)>5:p.append((q,nm))
def rdp(a,e):
    if len(a)<3:return a
    (x0,y0),(x1,y1)=a[0][0],a[-1][0];L=math.hypot(x1-x0,y1-y0) or 1
    m,k=max((abs((x1-x0)*(y0-b[0][1])-(x0-b[0][0])*(y1-y0))/L,i) for i,b in enumerate(a[1:-1],1))
    return [a[0],a[-1]] if m<e else rdp(a[:k+1],e)[:-1]+rdp(a[k:],e)
h=len(p)//2;p=rdp(p[:h+1],1.0)[:-1]+rdp(p[h:]+p[:1],1.0)[:-1]
fil=[]
for i,(b,nm) in enumerate(p):
    a=p[i-1][0];c=p[(i+1)%len(p)][0];u=(a[0]-b[0],a[1]-b[1]);v=(c[0]-b[0],c[1]-b[1]);lu,lv=math.hypot(*u),math.hypot(*v)
    u=(u[0]/lu,u[1]/lu);v=(v[0]/lv,v[1]/lv);ang=math.acos(max(-1,min(1,u[0]*v[0]+u[1]*v[1])));turn=math.pi-ang
    d=min(9.5*math.tan(turn/2),lu*.45,lv*.45) if turn>.05 else 0
    s=(b[0]+u[0]*d,b[1]+u[1]*d);e=(b[0]+v[0]*d,b[1]+v[1]*d);k=max(1,int(turn/.12)) if d else 0
    for j in range(k+1):
        t=j/k if k else 0;fil.append(((1-t)**2*s[0]+2*t*(1-t)*b[0]+t*t*e[0],(1-t)**2*s[1]+2*t*(1-t)*b[1]+t*t*e[1]))
def resample(P,step):
    P=P+P[:1];L=[0]
    for a,b in zip(P,P[1:]):L.append(L[-1]+math.dist(a,b))
    n=round(L[-1]/step);o=[];k=0
    for i in range(n):
        s=L[-1]*i/n
        while L[k+1]<s:k+=1
        t=(s-L[k])/((L[k+1]-L[k]) or 1);o.append((P[k][0]+(P[k+1][0]-P[k][0])*t,P[k][1]+(P[k+1][1]-P[k][1])*t))
    return o
S=resample(fil,2)
for _ in range(5):S=[((S[i-1][0]+2*S[i][0]+S[(i+1)%len(S)][0])/4,(S[i-1][1]+2*S[i][1]+S[(i+1)%len(S)][1])/4) for i in range(len(S))]
S=resample(S,2)
cat=(-130,-98);k0=min(range(len(S)),key=lambda i:math.dist(S[i],cat));k0=(k0-32)%len(S);S=S[k0:]+S[:k0];n=len(S)
def sd(p,a,b):
    dx,dy=b[0]-a[0],b[1]-a[1];L=dx*dx+dy*dy;t=0 if L==0 else max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L));return math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)
names=[]
rn=[(raw[i-1][0],raw[i][0],raw[i][1]) for i in range(len(raw))]
for s in S:
    names.append(min((x for x in rn if x[2]!='?'),key=lambda x:sd(s,x[0],x[1]))[2])
big={'Rua José do Patrocínio','Rua Senador Fonseca'}
hw=[5.2 if q in big else 4.3 for q in names]
def smooth(v,r,k):
    for _ in range(k):
        c=sum(v[j%n] for j in range(-r,r+1));o=[]
        for i in range(n):o.append(c/(2*r+1));c+=v[(i+r+1)%n]-v[(i-r)%n]
        v=o
    return v
hw=smooth(hw,6,2)
ry=smooth([alt(*ll(*s),14,'osm/dem_') for s in S],11,3)
# --- relevo local
x0=min(s[0] for s in S)-340;x1=max(s[0] for s in S)+340;z0=min(s[1] for s in S)-340;z1=max(s[1] for s in S)+340
C=12;W_=int((x1-x0)/C)+2;H_=int((z1-z0)/C)+2
D=[[alt(*ll(x0+i*C,z0+j*C),14,'osm/dem_') for i in range(W_)] for j in range(H_)]
for _ in range(3):D=[[sum(D[min(H_-1,max(0,j+b))][min(W_-1,max(0,i+a))] for a in(-1,0,1) for b in(-1,0,1))/9 for i in range(W_)] for j in range(H_)]
# --- horizonte real em grade polar
RAD=[500*1.108**i for i in range(34)];AZ=240;far=[]
for r in RAD:far.append([round(alt(*ll(-80+r*math.sin(a*2*math.pi/AZ),10+r*math.cos(a*2*math.pi/AZ)),11,'dem11/')-700) for a in range(AZ)])
# --- vizinhança
CELL=30;grid={}
for i,s in enumerate(S):grid.setdefault((int(s[0]//CELL),int(s[1]//CELL)),[]).append(i)
def near(p,rings=9):
    cx,cy=int(p[0]//CELL),int(p[1]//CELL);b=(1e9,0)
    for r in range(rings+1):
        for i in range(-r,r+1):
            for j in range(-r,r+1):
                if max(abs(i),abs(j))==r:
                    for k in grid.get((cx+i,cy+j),()):
                        d=math.dist(p,S[k]);b=min(b,(d,k))
        if b[0]<r*CELL:break
    return b
HW={'primary':5.2,'secondary':4.6,'tertiary':4.2,'residential':3.9,'unclassified':3.6,'primary_link':3.6,'secondary_link':3.6,'tertiary_link':3.6,'living_street':3}
streets=[];cross={}
nodeuse=collections.Counter(q for w in W if w.get('tags',{}).get('highway') in ok for q in set(w['nodes']))
for w in W:
    t=w.get('tags',{})
    if t.get('highway') not in ok or t.get('tunnel'):continue
    P=[xy(N[q]) for q in w['nodes'] if q in N]
    run_=[]
    for a,b in list(zip(P,P[1:])):
        L=math.dist(a,b);k=max(1,round(L/6))
        for j in range(k):run_.append((a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k))
    run_.append(P[-1]);cur=[]
    for q in run_+[None]:
        if q and near(q)[0]<250:cur.append(q)
        else:
            if len(cur)>1:streets.append({'n':t.get('name',''),'w':HW[t['highway']],'p':cur})
            cur=[]
# --- ocupação do solo
gx,gz=int(x1-x0),int(z1-z0);occ=Image.new('L',(gx,gz),0);dr=ImageDraw.Draw(occ);T_=lambda q:(q[0]-x0,q[1]-z0)
B=[];LM={};parks=[]
special={'Catedral Nossa Senhora do Desterro':'catedral','Solar do Barão':'solar','Igreja São Bento':'bento','Teatro Polytheama':'poly','Ponte Torta':'ponte','Gabinete de Leitura Ruy Barbosa':'gabinete'}
def obb(P):
    best=None
    for a,b in zip(P,P[1:]+P[:1]):
        L=math.dist(a,b)
        if L<2:continue
        ux,uy=(b[0]-a[0])/L,(b[1]-a[1])/L;U=[q[0]*ux+q[1]*uy for q in P];V=[-q[0]*uy+q[1]*ux for q in P];w,h=max(U)-min(U),max(V)-min(V)
        if best is None or w*h<best[0]:
            cu,cv=(max(U)+min(U))/2,(max(V)+min(V))/2;best=(w*h,cu*ux-cv*uy,cu*uy+cv*ux,ux,uy,w,h)
    return best[1:]
def area(P):return abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(P,P[1:]+P[:1])))/2
for w in W:
    t=w.get('tags',{});P=[xy(N[q]) for q in w['nodes'] if q in N]
    if len(P)>1 and P[0]==P[-1]:P=P[:-1]
    if len(P)<3:continue
    c=(sum(q[0] for q in P)/len(P),sum(q[1] for q in P)/len(P));d=near(c)[0]
    if t.get('leisure') in('park','garden') and d<240:parks.append({'n':t.get('name',''),'p':P});continue
    if 'building' not in t or d>250:continue
    if t.get('name') in special:
        LM[special[t['name']]]=[round(v,2) for v in obb(P)];dr.polygon([T_(q) for q in P],fill=3);continue
    if t['building']=='roof':continue
    Q=[]
    for q in P: # afasta do alinhamento da pista
        dd,k=near(q);m=hw[k]+2.3
        if dd<m:
            f=m/max(dd,.3);q=(S[k][0]+(q[0]-S[k][0])*f,S[k][1]+(q[1]-S[k][1])*f)
        Q.append(q)
    if area(Q)<20:continue
    lv=t.get('building:levels');A=area(Q)
    try:lv=int(float(lv)) or 1
    except:lv=random.choices([1,2,3,4,9,13],[18,45,20,8,5,4])[0] if A<900 else random.choice([1,2,2,3])
    B.append({'p':Q,'l':lv,'r':1})
for g in parks:dr.polygon([T_(q) for q in g['p']],fill=2)
for b in B:dr.polygon([T_(q) for q in b['p']],fill=3,outline=3)
river=[]
for w in W:
    t=w.get('tags',{})
    if t.get('waterway') in('river','stream') and not t.get('tunnel') and t.get('name')=='Rio Guapeva':
        P=[xy(N[q]) for q in w['nodes'] if q in N]
        if min(near(q)[0] for q in P)<200:river.append(P);dr.line([T_(q) for q in P],fill=4,width=18)
def disk(P,w,v):
    dr.line([T_(q) for q in P],fill=v,width=int(2*w))
    for q in P:a=T_(q);dr.ellipse([a[0]-w,a[1]-w,a[0]+w,a[1]+w],fill=v)
for s in streets:disk(s['p'],s['w']+2,1)
for i,s in enumerate(S):a=T_(s);r=hw[i]+2.2;dr.ellipse([a[0]-r,a[1]-r,a[0]+r,a[1]+r],fill=1)
for k in LM:
    if k=='catedral':x,y=LM[k][:2];dr.ellipse([x-x0-32,y-z0-32,x-x0+32,y-z0+32],fill=2)
px=occ.load()
def rect(o,u,v,w,d):return [(o[0]+u[0]*a+v[0]*b,o[1]+u[1]*a+v[1]*b) for a,b in((0,0),(w,0),(w,d),(0,d))]
def free(o,u,v,w,d):
    a=0
    while a<=w:
        b=.6
        while b<=d:
            X,Y=int(o[0]+u[0]*a+v[0]*b-x0),int(o[1]+u[1]*a+v[1]*b-z0)
            if not(0<=X<gx and 0<=Y<gz) or px[X,Y]:return False
            b+=1.2
        a+=1.2
    return True
lines=[(S+S[:1],None)]+[(s['p'],s['w']) for s in sorted(streets,key=lambda s:-s['w'])]
made=0
for P,w0 in lines:
    for sg in(1,-1):
        L=[0]
        for a,b in zip(P,P[1:]):L.append(L[-1]+math.dist(a,b))
        t=0;k=0
        while t<L[-1]-5:
            w=random.uniform(6.5,12)
            def at(s):
                j=0 if s<=0 else max(0,min(len(L)-2,__import__('bisect').bisect_right(L,s)-1));f=(s-L[j])/((L[j+1]-L[j]) or 1);return (P[j][0]+(P[j+1][0]-P[j][0])*f,P[j][1]+(P[j+1][1]-P[j][1])*f),j
            a,ja=at(t);b,_=at(min(L[-1],t+w));l=math.dist(a,b)
            if l<4:t+=2;continue
            u=((b[0]-a[0])/l,(b[1]-a[1])/l);v=(-u[1]*sg,u[0]*sg);o=(hw[ja%n]+2.35) if w0 is None else w0+2.2
            O=(a[0]+v[0]*o,a[1]+v[1]*o);done=False
            for dp in(random.uniform(14,22),12,8,5):
                if free(O,u,v,l-.1,dp):
                    q=rect(O,u,v,l,dp);lv=random.choices([1,2,3,4,8,12,16],[24,43,17,6,4,4,2])[0]
                    if dp<9:lv=min(lv,2)
                    B.append({'p':q,'l':lv,'r':0});dr.polygon([T_(x) for x in rect((O[0]+u[0]*.4+v[0]*.4,O[1]+u[1]*.4+v[1]*.4),u,v,l-.8,dp-.8)],fill=3);made+=1;done=True;break
            t+=l if done else 2
# calçada: falha onde outra rua cruza
bars=[]
def gaps(sg):
    o=[]
    for i,s in enumerate(S):
        a,b=S[i-1],S[(i+1)%n];l=math.dist(a,b);nx,nz=-(b[1]-a[1])/l*sg,(b[0]-a[0])/l*sg;m=hw[i]+4.5;q=(s[0]+nx*m,s[1]+nz*m);g=0
        for st in streets:
            P=st['p']
            if not any(abs(z[0]-q[0])<9 and abs(z[1]-q[1])<9 for z in P):continue
            for c,d in zip(P,P[1:]):
                if sd(q,c,d)<st['w']+.3 and sd(q,c,d)<9:
                    dl=math.dist(c,d) or 1;par=abs(((b[0]-a[0])*(d[0]-c[0])+(b[1]-a[1])*(d[1]-c[1]))/l/dl)
                    if par<.8:g=1
        o.append(g)
    return o
gl=[gaps(1),gaps(-1)]
# cruzamentos com placa
ints=[]
for q,cn in nodeuse.items():
    if cn<2 or q not in N:continue
    c=xy(N[q]);d,k=near(c)
    if d>5:continue
    nm={w['tags'].get('name') for w in W if q in w['nodes'] and w.get('tags',{}).get('highway') in ok}-{None,names[k]}
    if nm and all(math.dist(c,(z[0],z[1]))>18 for z in ints):ints.append([round(c[0],1),round(c[1],1),k,sorted(nm)[0]])
nl=sorted(set(names));f1=lambda P:[round(v,1) for q in P for v in q]
out={'credito':'Dados do mapa © colaboradores do OpenStreetMap (ODbL). Relevo: Mapzen/AWS Terrain Tiles.','rota':[[round(s[0],2),round(ry[i]-700,2),round(s[1],2),round(hw[i],2),nl.index(names[i]),gl[0][i],gl[1][i]] for i,s in enumerate(S)],'nomes':nl,
'relevo':{'x':round(x0,1),'z':round(z0,1),'c':C,'w':W_,'h':H_,'d':[round((v-700)*10) for r in D for v in r]},'longe':{'r':[round(r) for r in RAD],'az':AZ,'cx':-80,'cz':10,'d':far},
'ruas':[{'n':s['n'],'w':s['w'],'p':f1(s['p'])} for s in streets],'predios':[[b['l'],b['r'],f1(b['p'])] for b in B],'pracas':[{'n':g['n'],'p':f1(g['p'])} for g in parks],'rio':[f1(r) for r in river],'marcos':LM,'esquinas':ints}
json.dump(out,open(OUT,'w'),ensure_ascii=False,separators=(',',':'))
gr=max(abs(ry[i]-ry[i-1])/2 for i in range(n))
rad=min((lambda a,b,c:(math.dist(a,b)*math.dist(b,c)*math.dist(a,c))/(2*abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))+1e-6))(S[i-3],S[i],S[(i+3)%n]) for i in range(n))
print('amostras',n,'compr',n*2,'rampa',round(gr,3),'raio',round(rad,1),'alt',round(min(ry)),round(max(ry)),'predios',len(B),'gerados',made,'ruas',len(streets),'esquinas',len(ints),'kB',os.path.getsize(OUT)//1024);print(LM);print('sem calcada',sum(gl[0]),sum(gl[1]));print('pico longe',max(max(r) for r in far)+700)
m=Image.new('RGB',(gx,gz),'#ddd');dd=ImageDraw.Draw(m)
for g in parks:dd.polygon([T_(q) for q in g['p']],fill='#8c6')
for r in river:dd.line([T_(q) for q in r],fill='#48f',width=9)
for s in streets:dd.line([T_(q) for q in s['p']],fill='#fff',width=int(2*s['w']))
for b in B:dd.polygon([T_(q) for q in b['p']],fill='#b75' if b['r'] else '#aab',outline='#555')
dd.line([T_(q) for q in S+S[:1]],fill='#d00',width=8);a=T_(S[0]);dd.ellipse([a[0]-9,a[1]-9,a[0]+9,a[1]+9],fill='#00f')
for k,v in LM.items():dd.ellipse([v[0]-x0-8,v[1]-z0-8,v[0]-x0+8,v[1]-z0+8],fill='#909');dd.text((v[0]-x0+10,v[1]-z0),k,fill='#000')
m.save('plan.png')
