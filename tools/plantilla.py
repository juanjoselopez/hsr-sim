#!/usr/bin/env python3
"""Genera los datos de la plantilla inicial (tmp/plantilla.json) para una versión del juego.
Uso: python3 tools/plantilla.py plantilla_anterior.xlsx  →  luego  node tools/plantilla_xlsx.js salida.xlsx
Parte de la plantilla anterior: conserva lo que no cambió, agrega lo nuevo y vuelve a calcular salas y enemigos."""
import sys,os,json,re,warnings,collections,datetime
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); warnings.simplefilter('ignore')
from enemigos import *; import openpyxl
VER='4.8'; HOY='2026-12-24'; RAIZ=os.path.dirname(ROOT)
w=openpyxl.load_workbook(sys.argv[1]); T_={}
for s in w:
    if s.title=='LEEME': continue
    r=list(s.iter_rows(values_only=True)); T_[s.title]=[dict(zip(r[0],x)) for x in r[1:] if any(z not in(None,'') for z in x)]
P=json.load(open(RAIZ+'/dist/pack.json',encoding='utf8')); ELES={'Physical':'Físico','Fire':'Fuego','Ice':'Hielo','Lightning':'Rayo','Wind':'Viento','Quantum':'Cuántico','Imaginary':'Imaginario'}
J=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':')); r6=lambda x:round(x,6) if isinstance(x,float) else x
def llena(t,Q):
    def f(m):
        x=Q[int(m[1])-1] if int(m[1])<=len(Q) else 0; pc=m[3]=='%' or '%' in m[0]; x=x*100 if pc else x; d=int(m[2][1:]) if m[2][0]=='f' else 0
        return (f'{x:.{d}f}'.rstrip('0').rstrip('.') if d else str(round(x)))+('%' if pc else '')
    return re.sub(r'#(\d+)\[(i|f\d)\](%?)',f,limpio(t))
# ---------- salas ----------
AGENDA={x['ID']:x for f in('ScheduleDataChallengeMaze','ScheduleDataChallengeStory','ScheduleDataChallengeBoss') for x in L(f)}
GRP={'moc':{x['GroupID']:x for x in L('ChallengeGroupConfig')},'pf':{x['GroupID']:x for x in L('ChallengeStoryGroupConfig')},'as':{x['GroupID']:x for x in L('ChallengeBossGroupConfig')}}
# Arbitraje de Anomalías no trae fechas en los datos: son las publicadas (4.6 y 4.7: hsrtierlist.net; 4.8: notas oficiales, dura toda la versión)
AA={10:('2026-09-28 04:00:00','2026-11-11 04:00:00'),11:('2026-11-11 04:00:00','2026-12-23 04:00:00'),12:('2026-12-23 04:00:00','2027-02-01 04:00:00')}
# vigente, próxima, anterior
ORDEN=[('moc',1037,'4.7'),('moc',1038,VER),('moc',1036,'4.6'),('pf',2028,'4.7'),('pf',2029,VER),('pf',2027,'4.6'),('as',3022,'4.7'),('as',3023,VER),('as',3021,'4.6'),('aa',12,VER),('aa',11,'4.7'),('aa',10,'4.6')]
CIC={'moc':lambda n:30,'pf':lambda n:4,'as':lambda n:4,'aa':lambda n:2 if 'Plight' in n else 6}
salas=[]; se=[]; usados=collections.OrderedDict(); fases={}
# «La función del pasado, presente y eternidad» no actúa ni recibe Ruptura por sí misma: comparte su VIT con tres marionetas.
# El simulador la representa como un solo enemigo con las debilidades, la tenacidad (suma) y la VEL (promedio) de sus marionetas.
def marionetas(m): return [MC[i] for i in m.get('SummonIDList') or [] if i in MC] if not MT[m['MonsterTemplateID']].get('SpeedBase') else []
def debil(m):
    L=[x.replace('Thunder','Lightning') for q in [m]+marionetas(m) for x in q['StanceWeakList']]; return '|'.join(sorted(set(L),key=list(ELES).index)) if marionetas(m) else '|'.join(L)
def resis(m):
    M=marionetas(m)
    if M:
        D=[{x['DamageType'].replace('Thunder','Lightning'):v(x['Value']) for x in q['DamageTypeResistance']} for q in M]; return J({e:round(min(d.get(e,0) for d in D),4) for e in ELES})
    r={x['DamageType'].replace('Thunder','Lightning'):round(v(x['Value']),4) for x in m['DamageTypeResistance']}; [r.setdefault(x.replace('Thunder','Lightning'),0.0) for x in m['StanceWeakList']]; return J(r)
for modo,g,ver in ORDEN:
    gc=PKG[g] if modo=='aa' else GRP[modo][g]; nom=gc.get('Title') if modo=='aa' else gc.get('GroupName'); ini,fin=AA[g] if modo=='aa' else (AGENDA[gc['ScheduleDataID']]['BeginTime'],AGENDA[gc['ScheduleDataID']]['EndTime'])
    for i,(nodo,ev,B) in enumerate(eventos(modo,g),1):
        k=f'{g}-{modo}-{i}'; mb=[MB[b] for b in B]; q=lambda x:[v(p) for p in x['ParamList']]
        salas.append(dict(sala_id=k,version=ver,modo=modo,grupo=tx(nom),grupo_es=tx(nom,ES),vigente=1 if ini<=HOY+' 12:00:00'<fin else 0,inicio=ini,fin=fin,nodo=nodo,ciclos=CIC[modo](nodo),efecto_nombre=' · '.join(tx(x['BuffName'],ES) for x in mb) or None,efecto_desc='\n'.join(llena(tx(x['BuffDesc']),q(x)) for x in mb) or None,efecto_desc_es='\n'.join(llena(tx(x['BuffDesc'],ES),q(x)) for x in mb) or None,orden=len(salas)+1))
        lv,h,ol=olas(ev)
        for wi,(L1,inf,campo) in enumerate(ol,1):
            for pi,(mid,eg) in enumerate(L1,1):
                m=MC[mid]; s=stats(mid,eg,h); usados[mid]=1; M=marionetas(m)
                if M: q=[stats(x['MonsterID'],eg,h) for x in M]; s['spd']=sum(x['spd'] for x in q)/len(q); s['tough']=sum(x['tough'] for x in q)
                if mid not in fases: fases[mid]=Lector(mid).fases()
                se.append(dict(sala_id=k,oleada=wi,pos=pi,enemigo_id=str(mid),nombre=tx(m['MonsterName']),nivel=lv,hp=round(s['hp']),atk=round(s['atk'],1),**{'def':round(s['df'])},vel=round(s['spd'],2),tenacidad=round(s['tough'],1),debilidades=debil(m) or None,res=resis(m),res_efecto=round(v(MT[m['MonsterTemplateID']].get('StatusResistanceBase')),4),fases=fases[mid],infinito=inf,campo=campo))
# ---------- enemigos ----------
viejos={str(e['id']):e for e in T_['Enemigos']}; TIPO={'Minion':'normal','MinionLv2':'normal','Elite':'elite','LittleBoss':'boss','BigBoss':'boss'}; enemigos=[]; nuevos=[]
for mid in usados:
    e=viejos.get(str(mid))
    if not e:
        q=Lector(mid); m=q.m; t=q.q; lo=q.logica()
        if lo.get('ai'):
            D=[d for d in lo['ai']['dec'] if d['s'] in lo['skills']]
            if D: lo['ai']['dec']=D
            else: del lo['ai']
        e=dict(id=str(mid),nombre=tx(m['MonsterName']),nombre_es=tx(m['MonsterName'],ES),tipo=TIPO[t['Rank']],rango=t['Rank'],debilidades=debil(m) or None,res=resis(m),res_efecto=round(v(t.get('StatusResistanceBase')),4),habilidades=J([dict(h,mult=h['mult']/4) if 'evenly distributed' in h['desc'] else h for x in marionetas(m) for h in Lector(x['MonsterID']).habilidades() if h.get('mult')] if marionetas(m) else q.habilidades()),logica=None if marionetas(m) else J(lo),imagen_url='https://static.nanoka.cc/assets/hsr/monstermiddleicon/'+os.path.basename(t['ManikinImagePath']).replace('.png','.webp')); nuevos.append(e['nombre'])
    enemigos.append(e)
# ---------- personajes, conos y sets nuevos ----------
icon=lambda i,s:{'Normal':'basic_atk','BPSkill':'skill','Ultra':'ultimate','Passive':'talent','Maze':'technique','MazeNormal':'basic_atk'}.get(s,'skill')
ROL={'1514':'DPS|Seguimiento|Invocación|Adelanto','1515':'Amplificador|Debilitador'}; ETI={'1514':'Ataque de seguimiento|Adelanto de acción|Vulnerabilidad|Puntos de habilidad','1515':'Vulnerabilidad|Daño adicional|Turno extra|Zona|Puntos de habilidad'}; MEN={'1514':'Astra Yao','1515':'Ellen'}
hay={str(p['id']) for p in T_['Personajes']}; add=[]
for i,c in P['ch'].items():
    if i in hay or not c['n'] or c['n']=='Trailblazer': continue
    add.append(i); b=c['base']; pth=c['path'].replace('The ',''); el=c['el'].replace('Thunder','Lightning')
    T_['Personajes'].append(dict(id=i,nombre=c['n'],nombre_es=c['es'],rareza=c['r'],via=pth,elemento=el,energia=c['sp'],hp=r6(b['hp']),atk=r6(b['atk']),**{'def':r6(b['def'])},vel=b['spd'],prob_crit=b['cr'],dmg_crit=b['cd'],provocacion=b['agg'],roles=ROL.get(i),etiquetas=ETI.get(i),menciones=MEN.get(i),icono=f'icon/character/{i}.png',retrato=f'image/character_preview/{i}.png',version=VER))
    acc=collections.OrderedDict()
    for t in c['tr']:
        for k,x in t['st']: acc[k]=acc.get(k,0)+x
        if re.fullmatch(r'PointB\d',t['k']): T_['Rastros'].append(dict(rastro_id=str(t['id']),personaje_id=i,variante='base',nombre=t['n'],descripcion=t['d'],parametros=J([t['p']] if t['p'] else []),operaciones='[]',icono=f"icon/skill/{i}_skilltree{t['k'][-1]}.png"))
    for k,x in acc.items(): T_['RastrosStats'].append(dict(personaje_id=i,propiedad=k,variante='base',valor=round(x,3)))
    for n,s in enumerate(c['sk'].values()):
        T_['Habilidades'].append(dict(habilidad_id=str(s['id']),personaje_id=i,variante='base',orden=n,tipo='Talent' if s['at']=='Passive' else s['at'],nombre=s['n'],nombre_es=s['es'],efecto=s['eff'],elemento=el if any(s['st']) else None,nivel_max=s['max'],energia=s['sp'],ph_costo=max(0,s['bp']),ph_gana=max(0,s['bpa']),costo_definitiva=c['sp'] if s['at']=='Ultra' else 0,tenacidad_principal=s['st'][0]/3,tenacidad_adyacente=s['st'][1]/3,tenacidad_todos=s['st'][2]/3,tipo_ataque=s['at'] if s['at'] in('Normal','BPSkill','Ultra') else None,descripcion=s['d'],descripcion_es=s['des'],parametros=J(s['p'] if any(s['p']) else []),operaciones='[]',icono=f"icon/skill/{i}_{icon(i,s['at'])}.png"))
    for r in c['rk']: T_['Eidolones'].append(dict(personaje_id=i,rango=r['r'],variante='base',nombre=r['n'],nombre_es=r['es'],descripcion=r['d'],descripcion_es=r['des'],parametros=J(r['p']) if r['p'] else None,niveles=J(r['add']),operaciones='[]',icono=f"icon/skill/{i}_"+({3:'skill',5:'ultimate'}.get(r['r']) or f"rank{r['r']}")+'.png'))
hc={str(x['id']) for x in T_['Conos']}; addc=[]
for i,l in P['lc'].items():
    if i in hc or not l.get('d'): continue
    addc.append(l['n']); T_['Conos'].append(dict(id=i,nombre=l['n'],nombre_es=l['es'],rareza=l['r'],via=l['path'].replace('The ',''),hp=r6(l['base']['hp']),atk=r6(l['base']['atk']),**{'def':r6(l['base']['def'])},efecto=l['sn'],efecto_es=l['snes'],descripcion=l['d'],descripcion_es=l['des'],parametros=J(l['p']),stats_incondicionales=J([[dict(type=a,value=b) for a,b in q] for q in l['st']]),icono=f'icon/light_cone/{i}.png',retrato=f'image/light_cone_preview/{i}.png',version=VER))
hs={str(x['id']) for x in T_['Sets']}; adds=[]; sinefecto=[]
for i,s in P['set'].items():
    if i in hs: continue
    if not any(f.get('d') for f in s['fx'].values()): sinefecto.append(s['n']); continue
    f=s['fx']; g=lambda n,k:llena(f[n][k],f[n]['p']) if n in f else None; st=lambda n:J([dict(type=a,value=b) for a,b in f[n]['st']]) if n in f else '[]'
    adds.append(s['n']); T_['Sets'].append(dict(id=i,nombre=s['n'],nombre_es=s['es'],tipo='planar' if s['planar'] else 'reliquia',desc_2p=g('2','d'),desc_4p=g('4','d'),desc_2p_es=g('2','des'),desc_4p_es=g('4','des'),stats_2p=st('2'),stats_4p=st('4'),icono=f'icon/relic/{i}.png',version=VER))
# ---------- consejos ----------
vig={s['sala_id']:s['modo'] for s in salas if s['vigente']}; V=[e for e in se if e['sala_id'] in vig]; MODN={'aa':'Arbitraje de Anomalías','pf':'Ficción Pura','moc':'Memoria del Caos','as':'Sombra Apocalíptica'}
def contenido(el):
    D=[e for e in V if el in (e['debilidades'] or '').split('|')]; pc=round(100*len(D)/len(V)); return f"Contenido vigente ({VER}): {len(D)} de {len(V)} enemigos ({pc}%) son débiles a {ELES[el]}; aparece en {', '.join(MODN[m] for m in ('aa','pf','moc','as') if any(vig[e['sala_id']]==m for e in D))}."+(' Buena elección esta versión.' if pc>=30 else '')
SIMT=f'El simulador ejecuta su guion de combate oficial ({VER}). En el Catálogo, su «Mapa del kit» muestra cuándo y cómo actúa cada parte.'
pe={str(p['id']):p for p in T_['Personajes']}
for x in T_['Insights']:
    if x['fuente']!='auto': continue
    if x['categoria']=='Contenido': x['texto']=contenido(pe[str(x['personaje_id'])]['elemento']); x['version']=VER
    if x['categoria']=='Simulador': x['texto']=SIMT; x['version']=VER
NUEVO={'1514':[('Rol','DPS de vía Destrucción: suele combinar daño alto con algo de aguante; prioriza Prob./DMG CRIT y el bono elemental en la esfera.'),('Estadísticas','Sus habilidades escalan principalmente con ATK: usa ATK% en las piezas sin crítico (cuerda/esfera según el rol) y prioriza esa secundaria después del crítico.'),('Velocidad','VEL base 96 (+5 por rastros). Con botas de VEL llega a 126; para 134 (2 acciones en el 1.er ciclo y 1 por ciclo después) necesita +8 de VEL en secundarias (~3 subidas), y para 160 +34 (~15).'),('Energía','Definitiva cara (240 de energía): una cuerda de Regen. de Energía o un apoyo que dé energía cambia mucho su frecuencia de definitivas.'),('Mecánica','Su daño sale del básico potenciado «Buceo en el mar de hielo»: se activa con 3 cargas y cada carga extra suma un golpe. Los ataques de sus aliados también le dan cargas.'),('Sinergia','Con Astra Yao activa «Conexión cero»: la definitiva de una hace actuar a la otra.'),('Equipo','Conos cuyo efecto coincide con sus mecánicas: No trabajo en días de lluvia (5★).')],
 '1515':[('Rol','Apoyo de Armonía: su valor está en los buffs y en la economía de turnos del equipo; VEL y Regen. de Energía suelen ser lo primero.'),('Estadísticas','Sus efectos escalan con ATK: refuérzalo en reliquias. Su rastro «Escala de fantasía» convierte el ATQ por sobre 2000 en Daño CRIT propio (máx. +200%).'),('Velocidad','VEL base 99 (+5 por rastros). Con botas de VEL llega a 129; para 134 (2 acciones en el 1.er ciclo y 1 por ciclo después) necesita +5 de VEL en secundarias (~2 subidas), y para 160 +31 (~13).'),('Energía','Energía 240: como apoyo, la cuerda de Regen. de Energía suele ser la mejor opción para mantener sus buffs.'),('Mecánica','Favorece a los DPS de ATQ básico: su talento sube el daño de los básicos del equipo y su definitiva añade daño adicional a cada básico aliado.'),('Sinergia','Con Ellen activa «Conexión cero»: la definitiva de una hace actuar a la otra.'),('Equipo','Conos cuyo efecto coincide con sus mecánicas: Como los haces de luz (5★).')]}
for i in add:
    for n,(c,t) in enumerate(NUEVO.get(i,[])+[('Contenido',contenido(pe[i]['elemento'])),('Simulador',SIMT)],1): T_['Insights'].append(dict(insight_id=f'auto-{i}-{n:02d}',personaje_id=i,orden=n,categoria=c,texto=t,fuente='auto',version=VER))
T_['Insights'].sort(key=lambda x:(int(x['personaje_id']),x['orden'] or 0))
T_['Versiones']=[dict(version='4.7',fecha='2026-11-11',notas='Carga base: 99 personajes, conos, sets y enemigos.'),dict(version=VER,fecha='2026-12-23',notas=f"Personajes nuevos: {', '.join(pe[i]['nombre'] for i in add)}. Conos nuevos: {', '.join(addc)}. Salas 4.8 y {len(nuevos)} enemigos nuevos. VIT corregida en Arbitraje de Anomalías.")]
T_['Enemigos']=enemigos; T_['Salas']=salas; T_['SalaEnemigos']=se
for k in ('Kits','ReglasKit'): T_.pop(k,None)
os.makedirs(RAIZ+'/tmp',exist_ok=True); json.dump(dict(version=VER,hojas=T_),open(RAIZ+'/tmp/plantilla.json','w',encoding='utf8'),ensure_ascii=False)
print({k:len(x) for k,x in T_.items()}); print('personajes',add,'conos',addc,'sets',adds,'sin efecto',sinefecto,'enemigos nuevos',len(nuevos),'avisos',set(avisos)); print([s['sala_id'] for s in salas if s['vigente']]); print(contenido('Ice'))
