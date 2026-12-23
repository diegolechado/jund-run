"""Gera o zip do jogo: um HTML único que abre sem servidor e sem internet, mais o código separado.
Uso: python3 ferramentas/empacota.py"""
import base64,re,urllib.request,zipfile
from pathlib import Path
R=Path(__file__).resolve().parent.parent
UA={'User-Agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130.0 Safari/537.36'}
baixa=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=30).read()
b64=lambda b,t:f'data:{t};base64,'+base64.b64encode(b).decode()
def troca(h,a,b):
    assert h.count(a)==1,(h.count(a),a[:80]);return h.replace(a,b)
h=(R/'index.html').read_text()
link=re.search(r'<link rel="stylesheet" href="(https://fonts[^"]+)">',h)
css=baixa(link[1].replace('&amp;','&')).decode()
blocos=[b for n,b in re.findall(r'/\* ([\w-]+) \*/\s*(@font-face \{.*?\})',css,re.S) if n=='latin'];assert blocos
cache={}
def fonte(m):
    if m[1] not in cache:cache[m[1]]=b64(baixa(m[1]),'font/woff2')
    return f'url({cache[m[1]]})'
if len({re.search(r'url\((.*?)\)',b)[1] for b in blocos})==1:  # fonte variável: um bloco basta
    blocos=[re.sub(r'font-weight: \d+','font-weight: 500 900',blocos[0])]
h=troca(h,link[0],'<style>'+'\n'.join(re.sub(r'url\((https[^)]+)\)',fonte,b) for b in blocos)+'</style>')
h=re.sub(r'<link rel="preconnect"[^>]*>\n?','',h)
jogo=(R/'jogo.js').read_text()
jogo=troca(jogo,"tl.load('assets/'+n+'.jpg'","tl.load(ARQUIVOS[n]")
jogo=troca(jogo,"fetch('assets/cidade.json').then(r=>{if(!r.ok)throw Error('mapa');return r.json()})","Promise.resolve(CIDADE)")
dados='const CIDADE='+(R/'assets/cidade.json').read_text().replace('</','<\\/')+';\nconst ARQUIVOS={'+','.join(f"{p.stem}:'{b64(p.read_bytes(),'image/jpeg')}'" for p in sorted((R/'assets').glob('*.jpg')) if p.stem!='ceu' and not p.stem.endswith('_n'))+'};'
def poe(h,src,js):
    assert '</script' not in js.lower(),src
    return troca(h,f'<script src="{src}"></script>','<script>\n'+js+'\n</script>')
three=re.search(r'<script src="(https://cdnjs[^"]+)"></script>',h)[1]
three_js=baixa(three).decode()
peer_tag,peer=re.search(r'(<script src="(https://cdnjs[^"]+/peerjs[^"]+)"[^>]*></script>)',h).groups()
peer_js=baixa(peer).decode()
# a pasta codigo também abre com dois cliques: dados e biblioteca viram arquivos .js locais
sep=troca((R/'index.html').read_text(),f'<script src="{three}"></script>','<script src="three.min.js"></script>\n<script src="dados.js"></script>')
sep=troca(sep,peer_tag,'<script src="peerjs.min.js"></script>')
h=troca(h,peer_tag,'<script src="peerjs.min.js"></script>')
h=poe(h,three,three_js)
h=poe(h,'peerjs.min.js',peer_js)
for n in('mundo.js','carro.js','desenho.js','rede.js'):h=poe(h,n,(R/n).read_text())
h=poe(h,'jogo.js',dados+'\n'+jogo)
LEIA="""CORRIDA EM JUNDIAÍ

Para jogar: extraia o zip e abra "corrida-em-jundiai.html" no navegador.
Esse arquivo contém o jogo inteiro e funciona sem internet.
Só o botão "Jogar com amigos" precisa de conexão.

Controles: setas ou WASD para dirigir, Espaço para o freio de mão, R para voltar à pista.

A pasta "codigo" traz o mesmo jogo em arquivos separados, para editar.
Abra "codigo/index.html". O mapa e as texturas ficam em "dados.js".

Mapa: colaboradores do OpenStreetMap (licença ODbL).
As demais fontes e os créditos estão no "Guia da cidade", dentro do jogo.
Projeto de fã, sem vínculo com a Volkswagen.
"""
saida=R/'corrida-em-jundiai.zip';raiz='corrida-em-jundiai/'
with zipfile.ZipFile(saida,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    z.writestr(raiz+'corrida-em-jundiai.html',h);z.writestr(raiz+'LEIA-ME.txt',LEIA)
    for n,c in(('index.html',sep),('three.min.js',three_js),('peerjs.min.js',peer_js),('dados.js',dados),('jogo.js',jogo),('mundo.js',(R/'mundo.js').read_text()),('carro.js',(R/'carro.js').read_text()),('desenho.js',(R/'desenho.js').read_text()),('rede.js',(R/'rede.js').read_text())):z.writestr(raiz+'codigo/'+n,c)
print(saida,round(saida.stat().st_size/1e6,1),'MB; html',round(len(h.encode())/1e6,1),'MB')
