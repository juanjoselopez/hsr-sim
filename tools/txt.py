import json,sys,re,glob
R='./tbgd/'; X=lambda n:json.load(open(R+'ExcelOutput/'+n+'.json'))
T=json.load(open(R+('TextMap/TextMapEN.json' if True else '')))
def xxh64(s):
    P1,P2,P3,P4,P5=11400714785074694791,14029467366897019727,1609587929392839161,9650029242287828579,2870177450012600261; M=(1<<64)-1
    b=s.encode(); n=len(b); rot=lambda x,r:((x<<r)|(x>>(64-r)))&M; i=0
    if n>=32:
        v=[(P1+P2)&M,P2,0,(-P1)&M]
        while i<=n-32:
            for j in range(4): v[j]=(rot((v[j]+int.from_bytes(b[i:i+8],'little')*P2)&M,31)*P1)&M; i+=8
        x=(rot(v[0],1)+rot(v[1],7)+rot(v[2],12)+rot(v[3],18))&M
        for w in v: x=((x^((rot((w*P2)&M,31)*P1)&M))*P1+P4)&M
    else: x=P5
    x=(x+n)&M
    while i<=n-8: x=(rot(x^((rot((int.from_bytes(b[i:i+8],'little')*P2)&M,31)*P1)&M),27)*P1+P4)&M; i+=8
    if i<=n-4: x=(rot(x^((int.from_bytes(b[i:i+4],'little')*P1)&M),23)*P2+P3)&M; i+=4
    while i<n: x=(rot(x^((b[i]*P5)&M),11)*P1)&M; i+=1
    x^=x>>33; x=(x*P2)&M; x^=x>>29; x=(x*P3)&M; x^=x>>32; return x
def tx(h):
    h=h.get('Hash') if isinstance(h,dict) else (xxh64(h) if isinstance(h,str) else h)
    return T.get(str(h),'')
def fmt(s,p):
    s=re.sub(r'<[^>]+>','',s.replace('\\n',' ').replace('\n',' '))
    def f(m):
        i=int(m.group(1))-1; 
        if i>=len(p): return '?'
        v=p[i]; v=v.get('Value') if isinstance(v,dict) else v; return ('%g'%(round(v*100,3)) if m.group(3) else '%g'%round(v,3))+(m.group(3) or '')
    return re.sub(r'#(\d+)\[(\w+)\](%?)',f,s)
if __name__=='__main__':
    P=json.load(open('./dist/pack.json')); nm=sys.argv[1]; enh=len(sys.argv)>2
    c=P['ch'].get(nm) or [c for c in P['ch'].values() if c['n']==nm][0]; s=c['enh'] if enh else c
    ids={q['id']:k for k,q in s['sk'].items()}
    for sv in P['sv'].values():
        pass
    for f in ['AvatarSkillConfig','AvatarSkillConfigLD','AvatarServantSkillConfig']:
        try: D=X(f)
        except Exception: continue
        best={}
        for r in D:
            i=r.get('SkillID')
            if i in ids or (f=='AvatarServantSkillConfig' and str(i).startswith('1'+c['id'])):
                if r['Level']<=(6 if r.get('AttackType')=='Normal' else 10): best[i]=r
        for i,r in best.items():
            print(f"[{ids.get(i,'servant')}] {tx(r['SkillName'])} ({r.get('AttackType','')} sp{(r.get('SPBase') or {}).get('Value','')} bp{(r.get('BPNeed') or {}).get('Value','')}): {fmt(tx(r.get('SkillDesc') or {}),r.get('ParamList',[]))}\n")
    for f in ['AvatarSkillTreeConfig','AvatarSkillTreeConfigLD']:
        try: D=X(f)
        except Exception: continue
        for r in D:
            if str(r['AvatarID'])==c['id'] and r['Level']==1 and r.get('PointTriggerKey','').startswith('PointB') and bool(r.get('EnhancedID'))==bool(enh and any(q.get('EnhancedID') and str(q['AvatarID'])==c['id'] for q in D)):
                print(f"[{r['PointTriggerKey']}] {tx(r['PointName'])}: {fmt(tx(r['PointDesc']),r.get('ParamList',[]))}\n")
    for f in ['AvatarRankConfig','AvatarRankConfigLD']:
        try: D=X(f)
        except Exception: continue
        for r in D:
            if str(r['RankID']).startswith(c['id'] if not enh else '1'+c['id']) and len(str(r['RankID']))==(6 if not enh else 7): 
                t=r.get('Desc'); t=tx(t or {}); print(f"[E{r['Rank']}] {fmt(t,r['Param'])}\n")
