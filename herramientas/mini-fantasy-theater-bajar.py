"""Baja las viñetas oficiales en español de Mini Fantasy Theater a /tmp/mft."""
import re,html,json,urllib.request,os,concurrent.futures as cf
W='/tmp/mft/'; B='https://www.peppercarrot.com/'; S=B+'0_sources/miniFantasyTheater/'
UA={'User-Agent':'Mozilla/5.0 (comic mirror; CC BY-SA)'}
def get(u):
    for i in range(3):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read()
        except urllib.error.HTTPError as e: return None
        except Exception: pass
def one(n):
    k='%03d'%n; j=json.loads(get(f'{S}.{k}.json')); h=get(f'{B}es/miniFantasyTheater/{k}.html')
    if not h: return dict(n=n,pub=j['public'],falta=True)
    h=h.decode(); t=re.sub(r'\s+',' ',html.unescape(re.sub('<[^>]+>',' ',h)))
    ps=list(dict.fromkeys(re.findall(r'low-res/panels/(es_\d+\w*?_miniFantasyTheater\.\w+)',h)))
    for p in ps:
        if not os.path.exists(W+p): open(W+p,'wb').write(get(S+'low-res/panels/'+p))
    m=re.search('Atribución a: (.*?) Más información',t)
    return dict(n=n,pub=j['public'],t=html.unescape(re.search('<title>(.*?)</title>',h)[1]),ps=ps,lic='CC' if 'Compartir Igual 4.0' in t else '?',cred=m and m[1].replace('\xa0',' '),ia='Prohibida' in t,fecha=j['published'])
with cf.ThreadPoolExecutor(4) as x: r=list(x.map(one,range(1,85)))
json.dump(r,open(W+'info.json','w'),ensure_ascii=False)
for e in r: print(e.get('n'),e['pub'],e.get('t'),len(e.get('ps',[])),e.get('lic'),'|',e.get('cred'))
