import json,math,heapq,collections
d=json.load(open('osm/area.json'))['elements'];N={e['id']:e for e in d if e['type']=='node'};W=[e for e in d if e['type']=='way']
LA,LO=-23.1900,-46.8830
xy=lambda n:((n['lon']-LO)*111320*math.cos(math.radians(LA)),-(n['lat']-LA)*110750)
G=collections.defaultdict(list)
ok={'primary','secondary','tertiary','residential','unclassified','primary_link','secondary_link','tertiary_link','living_street'}
for w in W:
    t=w.get('tags',{})
    if t.get('highway') not in ok:continue
    ns=[n for n in w['nodes'] if n in N]
    for a,b in zip(ns,ns[1:]):
        L=math.dist(xy(N[a]),xy(N[b]));G[a].append((b,L,t.get('name','?'),t['highway']))
        if t.get('oneway')!='yes' and t.get('junction')!='roundabout':G[b].append((a,L,t.get('name','?'),t['highway']))
def near(la,lo):
    q=((lo-LO)*111320*math.cos(math.radians(LA)),-(la-LA)*110750);return min(G,key=lambda n:math.dist(q,xy(N[n])))
def path(a,b):
    D={a:0};P={};h=[(0,a)]
    while h:
        c,u=heapq.heappop(h)
        if u==b:break
        if c>D[u]:continue
        for v,L,nm,_ in G[u]:
            if c+L<D.get(v,1e9):D[v]=c+L;P[v]=(u,nm,L);heapq.heappush(h,(c+L,v))
    if b not in P and a!=b:return None
    r=[]
    while b!=a:u,nm,L=P[b];r.append((b,nm,L));b=u
    return r[::-1]
def run(name,pts):
    ids=[near(*p) for p in pts];tot=0;R=[]
    for a,b in zip(ids,ids[1:]+ids[:1]):
        p=path(a,b)
        if p is None:print(name,'sem caminho',N[a]['lat'],N[a]['lon']);return
        R+=p
    print(name,round(sum(x[2] for x in R)),'m; nos repetidos',len(R)-len({x[0] for x in R}))
    s=[]
    for _,nm,L in R:
        if s and s[-1][0]==nm:s[-1][1]+=L
        else:s.append([nm,L])
    print('  '+' > '.join(f'{a} {b:.0f}' for a,b in s))
    return R
if __name__=='__main__':
    SB=(-23.1846,-46.8872);CAT=(-23.18885,-46.8840);PRB=(-23.1906,-46.8830);POL=(-23.1925,-46.8813);PT=(-23.1951,-46.8806)
    run('A',[SB,CAT,PRB,POL,PT])
    run('A inv',[PT,POL,PRB,CAT,SB])
    run('B',[SB,CAT,POL,PT,(-23.1905,-46.8895)])
    run('C',[SB,(-23.1905,-46.8895),PT,POL,CAT])
    run('D',[SB,CAT,POL,PT,(-23.1853,-46.8795)])
