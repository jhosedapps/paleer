"""Arma Mini Fantasy Theater para el catálogo con lo que bajó mini-fantasy-theater-bajar.py (en /tmp/mft)."""
import json,os,sys
sys.path.insert(0,'/home/user/paleer/herramientas')
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
R='/home/user/paleer/'; P='data/comics/mini-fantasy-theater/'
I=json.load(open('/tmp/mft/info.json')); I=[e for e in I if e['pub'] and e.get('ps')]
def one(p):
    o=R+P+p.replace('es_','t').replace('_miniFantasyTheater.jpg','.webp')
    i=Image.open('/tmp/mft/'+p).convert('RGB'); i=i.resize((1000,round(i.height*1000/i.width)),Image.LANCZOS)
    if not p[6]=='d':
        j=Image.new('RGB',(1000,i.height+14),(245,230,210)); j.paste(i,(0,0)); i=j
    i.save(o,'WEBP',quality=80,method=4); return os.path.getsize(o)
if __name__=='__main__':
    os.makedirs(R+P,exist_ok=True)
    with ProcessPoolExecutor(4) as x: s=list(x.map(one,[p for e in I for p in e['ps']]))
    print(len(s),sum(s)/1e6)
    T=lambda e:' '.join(e['t'].rsplit(' - ',1)[0].split('. ',1)[1].split())
    n=lambda p:P+p.replace('es_','t').replace('_miniFantasyTheater.jpg','.webp')
    ep=[]
    for k in range(0,len(I),10):
        g=I[k:k+10]; ep.append(dict(t=f"Tiras {g[0]['n']} a {g[-1]['n']}: {T(g[0])}",paginas=[n(p) for e in g for p in e['ps']],web=True))
    c=json.load(open(R+'data/catalogo.json')); c['obras']=[o for o in c['obras'] if o['id']!='mini-fantasy-theater']
    c['obras'].insert(1,dict(id='mini-fantasy-theater',tipo='comic',origen='libre',titulo='Mini Fantasy Theater',autor='David Revoy',anio=2025,pais='Francia',region='mundo',generos=['Cómic','Fantasía','Humor'],
     sinopsis='Tiras cortas de humor en un mundo de fantasía: sirenas cansadas de la basura, brujas sin inspiración, aventureros con misiones absurdas y un loro mágico que siempre cree tener la razón.',
     capitulos=len(ep),paginas=sum(len(e['paginas']) for e in ep),portada='data/portadas/mini-fantasy-theater.jpg',episodios=ep,licencia='CC BY-SA 4.0',fuente='peppercarrot.com',
     credito=f"Mini Fantasy Theater, de David Revoy (www.davidrevoy.com), licencia CC BY-SA 4.0. Guion de la tira 26: ShouldbeWriting. Traducción oficial al español: Raúl García, con aportes de Andrej Ficko. Son {len(I)} tiras de cuatro viñetas, en español de España. Imágenes reducidas para leer en el celular y con un borde entre viñetas; la portada es una viñeta recortada con el título encima, con la misma licencia.",creador='david-revoy'))
    json.dump(c,open(R+'data/catalogo.json','w'),ensure_ascii=False,separators=(',',':')); print([e['t'] for e in ep])
