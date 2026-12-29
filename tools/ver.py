"""Imprime un modificador o habilidad de guion sin efectos visuales: python3 tools/ver.py archivo.json Nombre"""
import json,sys,struct
NO={'RemoveEffect','TriggerEffect','SetCharacterPartsVisibility','PlaySequence','TriggerSound','ShowBattleHint','CameraFocus','WaitSecond','AnimSetParameter','TriggerCustomString'}
d=json.load(open(sys.argv[1]))
def val(x):
    if x.get('IsDynamic') is False: return round(x.get('FixedValue',{}).get('Value',0),5)
    if 'PostfixExpr' in x: q=x['PostfixExpr']; return 'expr[%s fx=%s dyn=%s]'%(q.get('OpCodes'),[v.get('Value') for v in q.get('FixedValues',[])],q.get('DynamicHashes'))
    if 'Value' in x and len(x)==1: return x['Value']
def p(o,i,k=''):
    if isinstance(o,dict):
        t=o.get('$type','').split('.')[-1]
        if t in NO or t.startswith(('Camera','Anim','Play','UI')): return
        v=val(o)
        if v is not None: print(' '*i+k,'=',v); return
        at=' '.join(f'{a}={b}' for a,b in o.items() if not isinstance(b,(dict,list)) and a!='$type')
        print(' '*i+k,t,at)
        for a,b in o.items():
            if isinstance(b,(dict,list)): p(b,i+1,a)
    elif isinstance(o,list):
        if o and not isinstance(o[0],(dict,list)): print(' '*i+k,o); return
        if o: print(' '*i+k+':')
        for x in o: p(x,i+1)
def f(o):
    if isinstance(o,dict):
        for a,b in o.items():
            if a==sys.argv[2] and isinstance(b,dict): return b
            r=f(b)
            if r is not None: return r
        if o.get('Name')==sys.argv[2] and '$type' not in o: return o
    elif isinstance(o,list):
        for x in o:
            r=f(x)
            if r is not None: return r
p(f(d),0,sys.argv[2])
