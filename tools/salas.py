"""Salas de contenido final desde los datos del juego. Usado por tools/plantilla.py."""
import json,os
ROOT=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'tbgd'); R=os.path.join(ROOT,'ExcelOutput/')
L=lambda f:json.load(open(R+f+'.json',encoding='utf8')); v=lambda x:(x or {}).get('Value',0)
EN=json.load(open(ROOT+'/TextMap/TextMapEN.json',encoding='utf8')); ES=json.load(open(ROOT+'/TextMap/TextMapES.json',encoding='utf8'))
def tx(h,m=EN): return m.get(str((h or {}).get('Hash')))
EL={x['EliteGroup']:v(x['HPRatio']) for x in L('EliteGroup')}; ELA={x['EliteGroup']:v(x['AttackRatio']) for x in L('EliteGroup')}; ELS={x['EliteGroup']:(v(x['SpeedRatio']),v(x['StanceRatio']),v(x['DefenceRatio'])) for x in L('EliteGroup')}
# Arbitraje de Anomalías: estos grupos no vienen en EliteGroup.json. El multiplicador de VIT se dedujo dividiendo la VIT publicada
# (namu.wiki; 378 por la VIT de Sam en bittopup.com) entre la VIT base; cada valor coincide en varios enemigos.
# Su multiplicador de ataque (1,1) lo aplica la app en web/05_base.js: aquí queda en 1.
EL_AA={345:4.7,349:8,350:4,352:4.7,358:5.6,361:6,367:7.2,368:6.8,369:6.2,370:8.6,374:6.3,375:5.8,376:13,377:9.5,378:10.5}
MC={x['MonsterID']:x for f in('MonsterConfig','MonsterUniqueConfig') for x in L(f)}; MT={x['MonsterTemplateID']:x for f in('MonsterTemplateConfig','MonsterTemplateUniqueConfig') for x in L(f)}
HL={(x['HardLevelGroup'],x['Level']):x for x in L('HardLevelGroup')}
ST={x['StageID']:x for x in L('StageConfig')}; G={x['WaveGroupID']:x for x in L('StageInfiniteGroup')}; W={x['InfiniteWaveID']:x for x in L('StageInfiniteWaveConfig')}; MG={x['InfiniteMonsterGroupID']:x for x in L('StageInfiniteMonsterGroup')}
MB={}
for x in L('MazeBuff'): MB.setdefault(x['ID'],x)
avisos=[]
def ratio(eg):
    if not eg: return 1
    if eg in EL: return EL[eg]
    if eg in EL_AA: return EL_AA[eg]
    avisos.append(f'grupo élite {eg} sin multiplicador'); return 1
def olas(ev):
    s=ST[ev]; h=(s['HardLevelGroup'],s['Level']); out=[]
    if ev in G:
        for wid in G[ev]['WaveIDList']:
            w=W[wid]; L1=[(m,MG[g]['EliteGroup'] if 'EliteGroup' in MG[g] else None) for g in w['MonsterGroupIDList'] for m in MG[g]['MonsterList']]; out.append((L1,1,w['MaxTeammateCount']))
    else:
        for o in s['MonsterList']: out.append(([(o[k],s.get('EliteGroup')) for k in sorted(o) if o[k]],0,None))
    return s['Level'],h,out
def stats(mid,eg,h):
    m=MC[mid]; q=MT[m['MonsterTemplateID']]; H=HL[h]; sr,tr,dr=ELS.get(eg,(1,1,1))
    return dict(hp=v(q['HPBase'])*v(m['HPModifyRatio'])*v(H['HPRatio'])*ratio(eg),atk=v(q['AttackBase'])*v(m['AttackModifyRatio'])*v(H['AttackRatio'])*ELA.get(eg,1),df=v(q['DefenceBase'])*v(m['DefenceModifyRatio'])*v(H['DefenceRatio'])*dr,spd=v(q.get('SpeedBase'))*v(m['SpeedModifyRatio'])*v(H['SpeedRatio'])*sr,tough=v(q.get('StanceBase'))*v(m['StanceModifyRatio'])*v(H['StanceRatio'])*tr/3)
MAZE={x['ID']:x for x in L('ChallengeMazeConfig')}; STORY={x['ID']:x for x in L('ChallengeStoryMazeConfig')}; BOSS={x['ID']:x for x in L('ChallengeBossMazeConfig')}
TIER={x['PHFMCACHFIJ']:x for f in('ChallengeMazeTierce','ChallengeStoryMazeTierce','ChallengeBossMazeTierce') for x in L(f)}
PK={x['ID']:x for x in L('ChallengePeakConfig')}; PKB={x['ID']:x for x in L('ChallengePeakBossConfig')}; PKG={x['ID']:x for x in L('ChallengePeakGroupConfig')}
def eventos(modo,g):
    if modo=='aa': return [('Knight (I)',PK[g*100+1]['EventIDList'][0],PK[g*100+1].get('TagList',[])),('Knight (II)',PK[g*100+2]['EventIDList'][0],PK[g*100+2].get('TagList',[])),('Knight (III)',PK[g*100+3]['EventIDList'][0],PK[g*100+3].get('TagList',[])),('King in Check',PK[g*100+4]['EventIDList'][0],PK[g*100+4].get('TagList',[])),('King in Check: Plight',PKB[g*100+4]['HardEventIDList'][0],PKB[g*100+4].get('HardTagList',[]))]
    C={'moc':MAZE,'pf':STORY,'as':BOSS}[modo]; last=max((c for c in C.values() if c['GroupID']==g),key=lambda c:c['Floor']); GC={x['GroupID']:x for x in L({'moc':'ChallengeGroupConfig','pf':'ChallengeStoryGroupConfig','as':'ChallengeBossGroupConfig'}[modo])}[g]
    b=[last['MazeBuffID']] if modo!='pf' else []; r=[('Nodo 1',last['EventIDList1'][0],b),('Nodo 2',last['EventIDList2'][0],b)]
    t=TIER.get(GC.get('TierceID')); 
    if t: r.append(('Starward',t['HFIAAGAKFMD'][0],b))
    return r
