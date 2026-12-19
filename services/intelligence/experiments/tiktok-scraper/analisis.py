import json, csv, re, threading, webbrowser, html, unicodedata
from pathlib import Path
from datetime import datetime
import tkinter as tk
from tkinter import ttk
from playwright.sync_api import sync_playwright, Error

def sentiment(s):
    s_original=s
    s=unicodedata.normalize('NFKD',s.lower()).encode('ascii','ignore').decode()
    words=re.findall('[a-z]+',s)
    scores=set()
    for i,w in enumerate(words):
        if w in 'amo encanta encanto excelente genial hermoso hermosa increible precioso preciosa bueno buena maravilloso perfecto gracias love amazing beautiful great awesome'.split():
            val=1
        elif w in 'odio horrible terrible malo mala pesimo pesima asco feo fea decepcion basura aburrido hate awful bad worst'.split():
            val=-1
        else:
            continue
        scores.add(-val if set(words[max(0,i-2):i]) & {'no','nunca','not'} else val)
    if any(c in s_original for c in '❤😍👏🔥👍🥰😂🤣'): scores.add(1)
    if any(c in s_original for c in '👎🤮😡🤢'): scores.add(-1)
    return 'Favorables' if scores=={1} else 'Desfavorables' if scores=={-1} else 'Sin clasificar'

def embedded(page,key):
    raw=page.evaluate("()=>document.querySelector('#__UNIVERSAL_DATA_FOR_REHYDRATION__')?.textContent")
    return json.loads(raw or '{}').get('__DEFAULT_SCOPE__',{}).get('webapp.'+key+'-detail',{})

def collect(page,name,limit,stop=None):
    found={}
    idle=0
    while len(found)<limit:
        if stop and stop.is_set(): break
        page.wait_for_timeout(1700)
        before=len(found)
        for url,views in page.locator('a[href*="/video/"]').evaluate_all("""els=>els.map(a=>[a.href,a.querySelector('[data-e2e="video-views"],strong')?.innerText])"""):
            match=re.fullmatch('https://www.tiktok.com/@'+re.escape(name)+r'/video/([0-9]+)',url.split('?')[0],re.I)
            if match:
                found[url.split('?')[0]]=views
                if len(found)>=limit: return found
        idle=idle+1 if len(found)==before else 0
        if idle >= (4 if found else 6): break
        page.mouse.move(500,500)
        page.mouse.wheel(0,850)
    return found

def open_page(page,url):
    for attempt in range(2):
        try:
            page.goto(url,wait_until='domcontentloaded',timeout=35000)
            return
        except Error:
            if attempt or page.is_closed(): raise
            page.wait_for_timeout(1800)

def discover(page,name,n,info,links):
    user=info.get('user',{})
    if user.get('uniqueId','').lower()!=name.lower() or user.get('privateAccount'):
        return {},'Perfil privado o sin verificar'
    count=info.get('stats',{}).get('videoCount')
    if count==0 and not links: return {},'Perfil sin publicaciones'
    source='Perfil actual'
    if len(links)<min(n,count or n):
        before=len(links)
        try:
            open_page(page,'https://www.tiktok.com/embed/@'+name)
            try:
                page.locator('a[href*="/video/"]').first.wait_for(state='attached',timeout=8000)
            except Error:
                pass
            for url in page.locator('a[href*="/video/"]').evaluate_all('els=>els.map(a=>a.href.split("?")[0])'):
                if re.fullmatch('https://www.tiktok.com/@'+re.escape(name)+r'/video/[0-9]+',url,re.I):
                    links.setdefault(url,None)
                    if len(links)>=n: break
        except Error:
            pass
        if len(links)>before:
            source=('Perfil y vista pública insertable' if before else 'Vista pública insertable de TikTok')
    if len(links)<min(n,count or n):
        before=len(links)
        folder=Path(__file__).parent/'Resultados'
        for file in sorted(folder.glob(name+'_*/Videos.csv'),reverse=True):
            with file.open(encoding='utf-8-sig') as stream:
                for row in csv.DictReader(stream,delimiter=';'):
                    url=row.get('URL') or ''
                    if re.fullmatch('https://www.tiktok.com/@'+re.escape(name)+r'/video/[0-9]+',url,re.I):
                        links.setdefault(url,None)
                        if len(links)>=min(n,count or n): break
            if len(links)>=min(n,count or n): break
        if len(links)>before:
            source=(source+' y ' if before else '')+'enlaces anteriores del mismo perfil con métricas consultadas de nuevo'
    if len(links)<min(n,count or n):
        source+=' · Lista parcial de videos accesibles' if links else 'TikTok no mostró enlaces públicos. Intenta de nuevo más tarde.'
    return links,source

def video(page,url,views,cap):
    row=dict(URL=url,Vistas=None,Me_gusta=None,Comentarios=None,Guardados=None,Compartidos=None,Interacciones=None,Muestra=0,Favorables=0,Desfavorables=0,Miniatura=views,Descripcion='',Estado='')
    texts=[]
    try:
        open_page(page,url)
        try: page.wait_for_selector('#__UNIVERSAL_DATA_FOR_REHYDRATION__',state='attached',timeout=3500)
        except Error: pass
        item=embedded(page,'video').get('itemInfo',{}).get('itemStruct',{})
        author=(item.get('author') or {}).get('uniqueId','')
        if author and author.lower()!=url.split('/')[3][1:].lower():
            raise ValueError('El autor no coincide con el perfil')
        if str(item.get('id'))!=url.split('/')[-1]:
            raise ValueError('Ficha no disponible o requiere verificación')
        stats={**(item.get('stats') or {}), **(item.get('statsV2') or {})}
        row['Descripcion']=item.get('desc','')
        for field,key in zip(list(row)[1:6],['playCount','diggCount','commentCount','collectCount','shareCount']):
            if str(stats.get(key)).isdigit(): row[field]=int(stats[key])
        total=list(row.values())[2:6]
        if None not in total: row['Interacciones']=sum(total)
        row['Estado']='OK' if None not in list(row.values())[1:6] else 'Datos parciales'
        if cap and row['Comentarios']!=0:
            comments=page.locator('[data-e2e="comment-level-1"]:visible')
            page.wait_for_timeout(2500)
            btn=page.locator('[data-e2e="comment-icon"]:visible').first
            if not comments.count() and btn.count(): btn.click(timeout=2500)
            for _ in range(5):
                page.wait_for_timeout(1300)
                texts=[x.strip() for x in comments.all_inner_texts() if x.strip()][:cap]
                if len(texts)>=min(cap,row['Comentarios'] or cap): break
                if not texts and _>=1: break
                if texts: comments.last.scroll_into_view_if_needed(timeout=2000)
            if not texts: row['Estado']+=' · Sin textos visibles'
    except (Error,ValueError) as exc:
        row['Estado']='Métricas disponibles · Sin textos visibles' if row['Me_gusta'] is not None else str(exc).splitlines()[0][:130]
    sample=[]
    for t in texts:
        label=sentiment(t)
        sample.append(dict(URL=url,Texto=t,Resultado=label))
        if label in row: row[label]+=1
    row['Muestra']=len(sample)
    return row,sample

def save(folder,profile,rows,comments):
    ranked=sorted(rows,key=lambda r:r['Vistas'] if r['Vistas'] is not None else -1,reverse=True)
    from informe import render
    report=render(folder,profile,ranked,comments)
    for title,data in [('Perfil',[profile]),('Videos',ranked),('Comentarios',comments)]:
        if not data: continue
        with (folder/(title+'.csv')).open('w',encoding='utf-8-sig',newline='') as f:
            writer=csv.writer(f,delimiter=';')
            writer.writerow(data[0])
            for r in data:
                writer.writerow(["'"+x if isinstance(x,str) and x.lstrip().startswith(('=','+','-','@')) else x for x in r.values()])
    path=folder/'Informe.html'
    path.write_text(report,encoding='utf8')
    return path

def captcha(page):
    try:
        if page.locator('#captcha_container:visible, [id*="captcha-verify"]:visible, iframe[src*="captcha"]:visible, .captcha_verify_container:visible').count():
            return True
        text=page.locator('body').inner_text(timeout=1500)
        return bool(re.search(r'drag the slider|fit the puzzle|arrastra.{0,65}(deslizador|rompecabezas|pieza)|verifica que eres humano|verify you are human',text,re.I))
    except Error:
        return False

def needs_check(challenge,info,links,n):
    count=info.get('stats',{}).get('videoCount')
    return challenge and not info.get('user',{}).get('privateAccount') and len(links)<min(n,count if count is not None else n)

def verify_profile(w,name,n,stop,progress):
    window=None
    try:
        progress('TikTok pide un CAPTCHA. Resuélvelo en Chrome o cierra esa ventana para continuar con lo disponible.')
        window=w.chromium.launch(channel='chrome',headless=False)
        tab=window.new_page()
        open_page(tab,'https://www.tiktok.com/@'+name)
        idle=0
        for tick in range(120):
            if stop.is_set() or tab.is_closed(): break
            tab.wait_for_timeout(1000)
            if captcha(tab):
                idle=0
                continue
            idle+=1
            if tab.locator('a[href*="/video/"]').count():
                info=embedded(tab,'user').get('userInfo') or {}
                if info.get('user',{}).get('uniqueId','').lower()!=name.lower(): break
                progress('Verificación terminada. Leyendo publicaciones…')
                links=collect(tab,name,n,stop)
                if links:
                    try:
                        session=tab.context.new_cdp_session(tab)
                        wid=session.send('Browser.getWindowForTarget')['windowId']
                        session.send('Browser.setWindowBounds',{'windowId':wid,'bounds':{'windowState':'minimized'}})
                    except Error: pass
                    return window,tab,info,links
            if idle>=16: break
    except (Error,ValueError):
        pass
    if window:
        try: window.close()
        except Error: pass
    progress('Continuando con los datos públicos disponibles…')
    return None

def coverage(row):
    return sum(row.get(k) is not None for k in ('Vistas','Me_gusta','Comentarios','Guardados','Compartidos'))

def complete(row):
    return coverage(row)==5

def read_single(browser,link,views,cap):
    # La pestaña del perfil puede quedar minimizada tras el CAPTCHA.
    # Cada publicación se lee en una página independiente en segundo plano.
    tab=browser.new_page()
    try:
        return video(tab,link,views,cap)
    finally:
        tab.close()

def analizar(usuario,n=None,cap=20,*,guardar=False,progress=lambda msg:None,stop=None,visible=False):
    """Consulta pública síncrona. visible=True permite solicitar un CAPTCHA solo si faltan videos. Devuelve un diccionario compatible con JSON."""
    name=usuario.strip().removeprefix('@')
    if not re.fullmatch('[a-zA-Z0-9_.]{1,24}',name) or name.endswith('.') or (n is not None and (not isinstance(n,int) or n<1)) or not 0<=cap<=20:
        raise ValueError('Usuario o límites incorrectos')
    stop=stop or threading.Event()
    try:
        with sync_playwright() as w:
            browser=w.chromium.launch(channel='chrome',headless=True)
            page=browser.new_page()
            url='https://www.tiktok.com/@'+name
            progress('Leyendo perfil y buscando videos…')
            open_page(page,url)
            progress('Buscando publicaciones del usuario…')
            initial=embedded(page,'user').get('userInfo') or {}
            all_public=n is None
            if all_public:
                n=int(initial.get('stats',{}).get('videoCount') or 0) or 2**63-1
            links=collect(page,name,n,stop)
            info=embedded(page,'user').get('userInfo') or {}
            challenge=captcha(page)
            links,source=discover(page,name,n,info,links)
            if visible and not stop.is_set() and needs_check(challenge or captcha(page),info,links,n):
                verified=verify_profile(w,name,n,stop,progress)
                if verified:
                    window,_,info,fresh=verified
                    window.close()
                    for link,views in links.items():
                        if len(fresh)>=n: break
                        fresh.setdefault(link,views)
                    links=fresh
                    source='Perfil tras verificación' if len(fresh)>=n else 'Perfil tras verificación · '+source
                else:
                    source+=' · Verificación pendiente' 
            u=info.get('user',{})
            if not u or u.get('uniqueId','').lower()!=name.lower(): raise ValueError('Perfil no disponible. Comprueba el usuario o el acceso en TikTok.')
            s=info.get('stats',{})
            profile=dict(Usuario=name,Nombre=u.get('nickname'),Biografía=u.get('signature'),Seguidores=s.get('followerCount'),Seguidos=s.get('followingCount'),Me_gusta=s.get('heartCount',s.get('heart')),Publicaciones=s.get('videoCount'),Solicitados=(s.get("videoCount") if all_public else n),Encontrados=len(links),Origen=source)
            folder=Path(__file__).parent/'Resultados'/(name+datetime.now().strftime('_%Y%m%d_%H%M%S'))
            if guardar: folder.mkdir(parents=True,exist_ok=True)
            rows,comments=[],[]
            path=save(folder,profile,rows,comments) if guardar else None
            page.close()
            for i,(link,views) in enumerate(links.items(),1):
                if stop.is_set(): break
                progress(f'Procesando video {i} de {len(links)}')
                row,sample=read_single(browser,link,views,cap)
                rows.append(row)
                comments.extend(sample)
                if guardar: save(folder,profile,rows,comments)
            pending=[i for i,r in enumerate(rows) if not complete(r)]
            for j,i in enumerate(pending,1):
                if stop.is_set(): break
                progress(f'Reintentando video {i+1} · {j} de {len(pending)} pendientes')
                old=rows[i]
                row,sample=read_single(browser,old['URL'],old['Miniatura'],cap)
                if coverage(row)>coverage(old):
                    if old['Muestra'] and not sample:
                        for key in ('Muestra','Favorables','Desfavorables'): row[key]=old[key]
                    else:
                        comments[:]=[c for c in comments if c['URL']!=old['URL']]
                        comments.extend(sample)
                    rows[i]=row
                    if guardar: save(folder,profile,rows,comments)
            browser.close()
            target=min(n,s.get('videoCount') if s.get('videoCount') is not None else n)
            partial=len(rows)<target or any(r['Interacciones'] is None or r['Vistas'] is None or (cap and r['Comentarios'] and not r['Muestra']) for r in rows)
            rows.sort(key=lambda r:r['Vistas'] if r['Vistas'] is not None else -1,reverse=True)
            return dict(estado='cancelado' if stop.is_set() else 'parcial' if partial else 'ok',perfil=profile,videos=rows,comentarios=comments,informe=path.as_uri() if path else None)
    except (Error,ValueError) as exc:
        return dict(estado='no_disponible',error=str(exc)[:170],perfil=None,videos=[],comentarios=[],informe=None)

def run(name,n,cap,visible=False):
    try:
        data=analizar(name,n,cap,guardar=True,progress=status.set,stop=stop,visible=visible)
        if data['informe']:
            status.set(f"{sum(map(complete,data['videos']))} de {len(data['videos'])} con métricas · {len(data['comentarios'])} textos · Estado {data['estado']}")
            webbrowser.open(data['informe'])
        else:
            status.set(data['error'])
    except Exception as exc:
        status.set(str(exc)[:170])
    finally:
        cancel.config(state='disabled')
        button.config(state='normal')

def start():
    name=entry.get().strip().removeprefix('@')
    if not re.fullmatch('[a-zA-Z0-9_.]{1,24}',name) or name.endswith('.'):
        return status.set('Escribe solo el nombre de usuario.')
    if button.instate(['disabled']): return
    stop.clear()
    n,c=None,20
    cancel.config(state='normal')
    button.config(state='disabled')
    threading.Thread(target=run,args=(name,n,c,manual.get()),daemon=True).start()

if __name__=='__main__':
    root=tk.Tk()
    root.title('TikTok | Análisis de perfiles públicos')
    frame=ttk.Frame(root,padding=26)
    frame.pack()
    ttk.Label(frame,text='Analizar perfil público',font=('Segoe UI',18,'bold')).pack(anchor='w')
    def field(label,value):
        ttk.Label(frame,text=label).pack(anchor='w',pady=(12,3))
        box=ttk.Entry(frame,width=52,font=('Segoe UI',11))
        box.insert(0,value)
        box.pack(fill='x')
        return box
    entry=field('Usuario de TikTok','')
    stop=threading.Event()
    manual=tk.BooleanVar(value=True)
    ttk.Checkbutton(frame,text='Abrir Chrome solo si TikTok pide un CAPTCHA y faltan videos',variable=manual).pack(anchor='w',pady=8)
    entry.bind('<Return>',lambda event:start())
    button=ttk.Button(frame,text='Analizar perfil',command=start)
    button.pack(fill='x',pady=10)
    cancel=ttk.Button(frame,text='Finalizar y guardar al terminar el paso actual',command=stop.set,state='disabled')
    cancel.pack(fill='x',pady=5)
    status=tk.StringVar(value='Todos los videos accesibles y hasta 20 textos por video. Informes en Resultados.')
    ttk.Label(frame,textvariable=status,wraplength=410).pack()
    entry.focus()
    root.mainloop()

