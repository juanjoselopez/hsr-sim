# hojas de la plantilla → filas JSON (para probar el adaptador en Node)
import openpyxl,json,re,sys
# Uso: python3 tools/xlsx2rows.py SALIDA.json entrada1.xlsx [entrada2.xlsx…]
if len(sys.argv)<3 or not sys.argv[1].endswith('.json'): sys.exit('Uso: xlsx2rows.py SALIDA.json entrada.xlsx…')
import os; S=json.loads(re.search(r'^window\.HSR_SCHEMA=(\{.*\});?$',open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','web','01_esquema.js'),encoding='utf8').read(),re.M).group(1))
out={}
for fn in sys.argv[2:]:
    wb=openpyxl.load_workbook(fn,read_only=True)
    for t in S['tables']:
        if t['sheet'] not in wb.sheetnames: continue
        it=wb[t['sheet']].iter_rows(values_only=True); h=next(it); ty={c[0]:c[1] for c in t['cols']}; L=[]
        for r in it:
            o={}
            for k,v in zip(h,r):
                if k is None or v is None or str(k).startswith('_'): continue
                if ty.get(k)=='json' and isinstance(v,str):
                    try: v=json.loads(v)
                    except Exception: pass
                if ty.get(k)=='text' and not isinstance(v,str): v=str(int(v)) if isinstance(v,float) and v==int(v) else str(v)
                o[k]=v
            if o: L.append(o)
        out.setdefault(t['table'],[]).extend(L)
json.dump(out,open(sys.argv[1],'w'),ensure_ascii=False); print({k:len(v) for k,v in out.items()})
