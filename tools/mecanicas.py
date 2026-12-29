#!/usr/bin/env python3
"""Mecánicas propias de enemigos que cambian cuánta VIT pierden: armadura de guerra, invocaciones y jefes compuestos.
Sale de los guiones y textos del juego → dist/mec.json (armar.py lo mete en el paquete como P.mec)."""
import sys,os,json,glob; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from enemigos import *
AB=ROOT+'/Config/ConfigAbility/Monster/'; EL=lambda x:x.replace('Thunder','Lightning')
CL={'MDF_MaxLayer':'n','MDF_CrackedEffect':'ret','MDF_CrackedDamage':'rot','MDF_DamageResistance':'red','MDF_CrackedDamageAfter':'gol','MDF_ModifySP':'sp','MDF_ActionDelayRatio':'ret','MDF_AllDamageReduce':'red','MDF_BPRecoverValue':'ph','MDF_DamageStanceValue':'ten'}
# 1. qué habilidad pasiva pone la armadura y con qué variables
PAS={}
def busca(o,ab):
    if isinstance(o,dict):
        if o.get('$type','').endswith('AddModifier') and isinstance(o.get('DynamicValues'),dict):
            dv=o['DynamicValues'].get('Floats',o['DynamicValues'])
            if 'MDF_CrackedDamage' in dv and 'MDF_CrackedDamageAfter' in dv and '_Phase0' not in ab:
                q={CL[k]:x['PostfixExpr']['DynamicHashes'][0] for k,x in dv.items() if k in CL and 'PostfixExpr' in x}
                if len(q)>len(PAS.get(ab,{})): PAS[ab]=q
        for x in o.values(): busca(x,o['Name'] if isinstance(o.get('Name'),str) and '$type' not in o else ab)
    elif isinstance(o,list):
        for x in o: busca(x,ab)
for f in glob.glob(AB+'*.json'):
    s=open(f,encoding='utf8').read()
    if 'MDF_CrackedDamageAfter' in s: busca(json.loads(s),'')
def armadura(mid):
    m=MC[mid]; t=MT[m['MonsterTemplateID']]; c=json.load(open(ROOT+'/'+t['JsonConfig'],encoding='utf8'))
    usa=set(c.get('AbilityList') or [])|{s.get('EntryAbility') for s in c.get('SkillList') or []}; F=(c.get('DynamicValues') or {}).get('Floats') or {}
    F=dict(F); 
    for s in (m.get('OverrideSkillParams') or []): pass
    for ab in usa&set(PAS):
        r={}
        for k,h in PAS[ab].items():
            q=(F.get(str(h)) or {}).get('ReadInfo') or {}
            sk=next((SK[s] for s in m['SkillList'] if s in SK and SK[s]['SkillTriggerKey']==q.get('TriggerKey')),None)
            if sk and q.get('Index',0)<len(sk['ParamList']): r[k]=round(v(sk['ParamList'][q.get('Index',0)]),5)
        if r.get('n') and 'rot' in r: return r
def base(mid):
    m=MC[mid]; t=MT[m['MonsterTemplateID']]; g=lambda a,b:v(t.get(a))*(v(m.get(b)) if m.get(b) is not None else 1)
    return dict(hp=g('HPBase','HPModifyRatio'),atk=g('AttackBase','AttackModifyRatio'),df=g('DefenceBase','DefenceModifyRatio'),spd=g('SpeedBase','SpeedModifyRatio'),ten=g('StanceBase','StanceModifyRatio')/3)
def ficha(mid):
    m=MC[mid]; t=MT[m['MonsterTemplateID']]; q=Lector(mid); r={EL(x['DamageType']):round(v(x['Value']),3) for x in m['DamageTypeResistance']}
    for x in m['StanceWeakList']: r.setdefault(EL(x),0)
    return dict(id=str(mid),name=tx(m['MonsterName']),nameEs=tx(m['MonsterName'],ES),weak=[EL(x) for x in m['StanceWeakList']],res=r,effRes=round(v(t.get('StatusResistanceBase')),3),rank=t['Rank'],type={'Elite':'elite','LittleBoss':'boss','BigBoss':'boss'}.get(t['Rank'],'normal'),tough=round(base(mid)['ten'],1),skills=q.habilidades(),logic=q.logica(),img='https://static.nanoka.cc/assets/hsr/monstermiddleicon/'+os.path.basename(t['ManikinImagePath']).replace('.png','.webp'))
def parte(padre,hijo,**k):
    a,b=base(padre),base(hijo); f=ficha(hijo); f.update({'hpR':b['hp']/a['hp'],'atkR':b['atk']/a['atk'],'spdR':(b['spd']/a['spd'])},**k); return f
MEC={}
for mid in MC:
    try: a=armadura(mid)
    except (KeyError,FileNotFoundError,TypeError): continue
    if a: MEC[str(mid)]={'arm':a}
P=lambda i,k:next(v(SK[s]['ParamList'][k[1]]) for s in MC[i]['SkillList'] if SK[s]['SkillTriggerKey']==k[0])
# 2. Pretor de la Furia: invoca 2 guerreros
MEC['4013010']['inv']={'Skill05':dict(n=2,max=2,p=parte(4013010,4012010))}
# 3. Grifo del Sol Oscuro: cada arquero caído le quita VIT; no actúan por su cuenta
MEC.setdefault('4033030',{})['inv']={'Skill02':dict(n=1,max=2,p=parte(4033030,403205002,cae=P(4033030,('Skill02',2)),quieto=1))}
# 4. Otorgador, Lanza de la Furia: el objetivo real es Nikador, con la misma VIT; las lanzas («Conquistar o ser conquistado») le quitan VIT al caer
h,n,l=4014020,4014012,4012060; f=ficha(n); a,b=base(h),base(n)
MEC[str(h)]={'arm':armadura(n),'main':dict({k:f[k] for k in('weak','res','effRes','tough','skills','logic')},spdR=b['spd']/a['spd']),'mods':['Monster W4 Nikadory 00 WithHearse'],
  'lanzas':dict(p=parte(h,l,cae=P(l,('Skill01',2)),doble=P(l,('Skill01',0)),quieto=1),vit=P(h,('Skill01',0))),
  'titan':dict(key='Skill05',n=int(P(n,('Skill05',1))),ret=P(n,('Skill05',2)),sp=P(n,('Skill05',3)),dmg=P(n,('PassiveSkill02',0)),max=int(P(n,('PassiveSkill02',1))),err=P(n,('PassiveSkill02',2)))}
MEC[str(h)]['main']['logic']['init']=1
json.dump(MEC,open(os.path.dirname(ROOT)+'/dist/mec.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
if __name__=='__main__':
    print(len(MEC),'enemigos con armadura o invocaciones'); usados={str(e['enemigo_id']) for e in json.load(open(os.path.dirname(ROOT)+'/tmp/plantilla.json',encoding='utf8'))['hojas']['SalaEnemigos']}
    for i in usados&set(MEC): print(i,tx(MC[int(i)]['MonsterName']),MEC[i].get('arm'),list(MEC[i]))
    for i in ('4014020','4013010','4033030'): print(i,json.dumps({k:({a:b for a,b in x.items() if a not in('skills','logic','p')} if isinstance(x,dict) else x) for k,x in MEC[i].items()},ensure_ascii=False)[:900])
    print({k:round(x,4) if isinstance(x,float) else x for k,x in MEC['4014020']['lanzas']['p'].items() if k in('hpR','cae','doble','tough','weak')}); print(os.path.getsize(os.path.dirname(ROOT)+'/dist/mec.json')//1024,'KB')
