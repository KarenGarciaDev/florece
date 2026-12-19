from datetime import datetime
from html import escape
import re

def e(x):
    return escape(str(x or ''))

def num(x):
    return f'{int(x):,}'.replace(',','.') if str(x).isdigit() else '—'

STYLE="""
*{box-sizing:border-box}body{margin:0;background:#f3f6f9;color:#162d43;font:15px/1.5 "Segoe UI",sans-serif;font-variant-numeric:tabular-nums}
main{width:min(1280px,94%);margin:26px auto 60px}nav,header,.line{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
nav{margin-bottom:16px;color:#486074}nav b{letter-spacing:2px;font-size:12px;color:#116962}
header{background:#102d43;color:white;padding:26px 30px;border-radius:18px;border-left:6px solid #2dd4bf}
article{flex:1 1 360px;min-width:0;overflow-wrap:anywhere}h1,h2,p{margin:0}h1{font-size:clamp(21px,3vw,31px);line-height:1.25}article b{color:#72e4d6}article p{color:#d5e5ef;font-size:14px;margin-top:9px;white-space:pre-line}
.profile,.cards{display:grid;gap:12px;grid-template-columns:repeat(2,1fr)}.profile{flex:1 1 350px;max-width:470px}
.profile div{padding:10px 16px;background:#ffffff0d;border-radius:10px;color:#c6dee8}
strong{display:block;font-size:23px;color:white;white-space:nowrap}
h2{font-size:21px}.line{margin:23px 0 12px}small,footer,.line span{color:#52697b;font-size:13px}
.cards{grid-template-columns:repeat(auto-fit,minmax(155px,1fr))}
.cards div,.box,footer{background:white;border:1px solid #dee6ec;border-radius:13px}
.cards div{padding:14px 16px;color:#516579;font-size:14px}.cards strong{color:#12304a;font-size:24px}.cards div:first-child{background:#dbf6f0;border-color:#ace7dd}.cards div:first-child strong,a{color:#006e65}
a{font-weight:600;text-decoration:none}a:hover{text-decoration:underline}
.box{overflow:auto}table{border-collapse:collapse;width:100%;font-size:14px}
th,td{text-align:right;padding:12px;white-space:nowrap;border-bottom:1px solid #e7edf2}
th{background:#e5edf3;font-size:13px}th:nth-child(-n+2),td:nth-child(-n+2){text-align:left}
td:nth-child(3){font-weight:700;color:#006e65}tbody tr:hover{background:#f2fbfa}
td:nth-child(2){width:32%;white-space:normal;min-width:210px;max-width:350px}
summary{cursor:pointer;color:#183b55;font-weight:600}td summary{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}td summary:before{content:"＋ ";color:#008579}details[open] summary:before{content:""}
td p,footer p{margin:8px 0;overflow-wrap:anywhere;white-space:pre-wrap}td p{font-size:13px}
footer{margin-top:18px;padding:16px}button{border:0;background:none;color:inherit;font:inherit;cursor:pointer;padding:0}
@media(max-width:760px){header{padding:18px}.profile{max-width:none}.cards{grid-template-columns:repeat(2,minmax(0,1fr))}.cards div,.profile div{padding:10px}strong,.cards strong{font-size:clamp(16px,4vw,22px)}.line{gap:5px}nav{gap:5px}}
@media(max-width:1100px){th,td{padding:9px 6px}} @media(max-width:900px){table,tbody,thead{display:block}tr{display:grid;grid-template-columns:repeat(3,1fr);padding:8px;border-bottom:2px solid #dde6ee}th:first-child,th:nth-child(2){display:none}td:first-child{display:none}td:nth-child(2){grid-column:1/-1;width:100%;max-width:none;min-width:0}th,td{text-align:center;font-size:12px;padding:7px 1px}th button{font-size:11px}td[data-n]:before{display:block;content:attr(data-label);font-size:11px;color:#516579;font-weight:400}td details{max-width:calc(94vw - 24px)}} @media print{main{width:100%}th,td{padding:4px;font-size:10px}header{print-color-adjust:exact}tr{break-inside:avoid}}
"""

def render(folder,profile,rows,comments):
    def link(url):
        if re.fullmatch(r'https://www\.tiktok\.com/@[\w.]+/video/\d+',url):
            return f'<a target="_blank" rel="noopener" href="{e(url)}">Ver en TikTok ↗</a>'
        return ''
    try:
        date=datetime.strptime(folder.name[-15:],'%Y%m%d_%H%M%S').strftime('%d/%m/%Y · %H:%M')
    except ValueError:
        date=''
    metrics={'Vistas':'Vistas','Me_gusta':'Likes','Comentarios':'Comentarios','Guardados':'Guardados','Compartidos':'Compartidos','Interacciones':'Interacciones'}
    user=e(profile['Usuario'])
    out=f"""<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>@{user} · Informe de TikTok</title><style>{STYLE}</style><main>
    <nav><b>TIKTOK &nbsp; / &nbsp; INFORME DE PERFIL</b><span>{date}</span></nav>
    <header><article><h1>@{user}</h1><b>{e(profile.get('Nombre'))}</b><p>{e(profile.get('Biografía'))}</p></article><div class="profile">"""
    for k,label in [('Seguidores','Seguidores'),('Seguidos','Seguidos'),('Me_gusta','Likes del perfil'),('Publicaciones','Publicaciones')]:
        out+=f'<div>{label}<strong>{num(profile.get(k))}</strong></div>'
    out+=f"""</div></header><div class="line"><h2>Rendimiento de los videos</h2><span>{sum(all(str(r.get(k)).isdigit() for k in metrics) for r in rows)} con métricas completas · {len(rows)} revisados · {num(profile.get('Encontrados'))} encontrados · {num(profile.get('Solicitados'))} solicitados</span></div><div class="cards">"""
    for k,label in metrics.items():
        values=[int(r[k]) for r in rows if str(r.get(k)).isdigit()]
        note=f'<small>{len(values)} de {len(rows)} videos</small>' if len(values)!=len(rows) else ''
        out+=f'<div>{label}<strong>{num(sum(values)) if values else "—"}</strong>{note}</div>'
    out+=f"""</div><p><small>Origen · {e(profile.get('Origen'))}</small></p>
    <div class="line"><h2>Videos por rendimiento</h2><span>Selecciona una columna para ordenar o un título para ver detalles.</span></div>
    <div class="box"><table><thead><tr><th>#</th><th>Publicación</th>"""
    for i,label in enumerate(metrics.values(),2):
        out+=f'<th><button onclick="sortBy(this,{i})">{label} <span>{"↓" if i==2 else "↕"}</span></button></th>'
    out+='</tr></thead><tbody>'
    for i,r in enumerate(rows,1):
        desc=e(r.get('Descripcion')) or 'Video '+str(i)
        out+=f"""<tr><td>{i:02}</td><td><details><summary>{desc[:65]}</summary><p>{desc}</p>{link(r['URL'])}<p>{e(r.get('Estado'))} · Contador de miniatura {e(r.get('Miniatura')) or '—'}</p>"""
        if int(r.get('Muestra') or 0):
            out+=f"<p>{num(r['Muestra'])} analizados · {num(r['Favorables'])} favorables · {num(r['Desfavorables'])} desfavorables</p>"
        if not str(r.get('Vistas')).isdigit(): out+='<small>Sin datos de vistas</small>'
        out+='</details></td>'
        for k in metrics:
            x=num(r.get(k))
            out+=f'<td data-label="{metrics[k]}" data-n="{x.replace(".","")}">{x}</td>'
        out+='</tr>'
    out+='</tbody></table></div><footer>'
    if comments:
        out+=f'<details><summary>Comentarios analizados · {len(comments)}</summary>'
        for c in comments:
            out+=f"<p><b>{e(c['Resultado'])}</b> · {e(c['Texto'])} · {link(c['URL'])}</p>"
        out+='</details>'
    else: out+='<p>No se recuperaron textos de comentarios para evaluar opiniones.</p>'
    return out+"""<details><summary>Cómo interpretar las cifras</summary>
    <p>Los totales corresponden a los videos con datos disponibles. El guion indica un dato ausente. Las interacciones suman likes, comentarios, guardados y compartidos.</p>
    <p>La clasificación de comentarios visibles se estima mediante palabras y emojis. Puede fallar con ironía. TikTok no publica un contador de dislikes.</p></details></footer></main>
    <script>
    function sortBy(btn,i){
      const body=document.querySelector('tbody'), d=btn.querySelector('span').textContent==='↓'?1:-1;
      document.querySelectorAll('button span').forEach(s=>s.textContent='↕');
      btn.querySelector('span').textContent=d===1?'↑':'↓';
      const val=r=>Number(r.cells[i].dataset.n);
      [...body.rows].sort((a,b)=>Number(isNaN(val(a)))-Number(isNaN(val(b)))||d*(val(a)-val(b))).forEach((r,j)=>{r.cells[0].textContent=String(j+1).padStart(2,'0');body.append(r)});
    }</script></html>"""

