#!/usr/bin/env python3
"""Arma simulador-hsr.html: un solo archivo con la interfaz, el motor y el paquete de datos comprimido."""
import gzip,base64,os,re,sys
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); rd=lambda p:open(os.path.join(R,p),encoding='utf8').read()
html=rd('web/index.html')
orden=['web/01_esquema.js','web/02_formulas.js','web/03_ia_enemigos.js']+['src/'+f for f in sorted(os.listdir(os.path.join(R,'src'))) if f.endswith('.js')]+['web/04_builds.js','web/05_base.js','web/055_varias_builds.js','web/06_excel.js','web/07_repeticion.js','web/075_mapa_y_verificacion.js','web/08_interfaz.js']
import json
pk=json.load(open(os.path.join(R,'dist/pack.json'),encoding='utf8')); pk['mec']=json.load(open(os.path.join(R,'dist/mec.json'),encoding='utf8')); pk['en']=json.load(open(os.path.join(R,'dist/en.json'),encoding='utf8')); pk['cob']=json.load(open(os.path.join(R,'dist/cob.json'),encoding='utf8')) if os.path.exists(os.path.join(R,'dist/cob.json')) else {}; pk['conf']=json.load(open(os.path.join(R,'dist/conf.json'),encoding='utf8')) if os.path.exists(os.path.join(R,'dist/conf.json')) else {}; raw=json.dumps(pk,ensure_ascii=False,separators=(',',':')).encode(); b=base64.b64encode(gzip.compress(raw,9,mtime=0)).decode()
cargador='''
window.HSR_LISTO=(async()=>{ const t=document.getElementById('paquete').textContent.trim(); const b=atob(t); const u=new Uint8Array(b.length); for(let i=0;i<b.length;i++) u[i]=b.charCodeAt(i);
  const txt=await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); window.HSR_PACK=JSON.parse(txt); document.getElementById('paquete').remove(); })();
'''
S=['<script type="application/octet-stream" id="paquete">\n'+b+'\n</script>','<script>'+cargador+'</script>']
for f in orden:
    c=rd(f); assert '</script' not in c.lower(),f
    S.append(f'<script>\n/* ==== {f} ==== */\n{c}\n</script>')
html=html.replace('<!--SCRIPTS-->','\n'.join(S)); out=os.path.join(R,'dist/simulador-hsr.html'); open(out,'w',encoding='utf8').write(html); print(out,round(len(html)/1e6,2),'MB')
