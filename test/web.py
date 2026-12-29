# Prueba la página armada en un navegador real, con la plantilla y las builds del usuario.
import asyncio,sys,re,os,json
from playwright.async_api import async_playwright
R='.'; N=R+'/tmp/cdn/node_modules'; MAP={'sql-wasm.js':N+'/sql.js/dist/sql-wasm.js','sql-wasm.wasm':N+'/sql.js/dist/sql-wasm.wasm','exceljs.min.js':N+'/exceljs/dist/exceljs.min.js','paper-core.min.js':N+'/paper/dist/paper-core.min.js'}
async def abrir(p,w=1200,h=900,html=R+'/dist/simulador-hsr.html'):
    b=await p.chromium.launch(executable_path=os.environ.get('HSR_CHROME','/usr/bin/google-chrome'),args=['--no-sandbox']); c=await b.new_context(viewport={'width':w,'height':h},accept_downloads=True); g=await c.new_page(); g.errs=[]
    g.on('pageerror',lambda e:g.errs.append('PAGEERROR '+str(e)+' '+str(getattr(e,'stack',''))[:400])); g.on('console',lambda m:g.errs.append('CONSOLE '+m.text[:300]) if m.type=='error' and 'ERR_' not in m.text and 'Failed to load' not in m.text else None)
    async def rt(r):
        u=r.request.url
        if u.startswith('file:') or u.startswith('data:') or u.startswith('blob:'): return await r.continue_()
        for k,f in MAP.items():
            if u.endswith('/'+k): return await r.fulfill(path=f,content_type='application/wasm' if k.endswith('wasm') else 'text/javascript',headers={'access-control-allow-origin':'*'})
        await r.abort()
    await c.route('**/*',rt); await g.goto('file://'+os.path.abspath(html)); return b,g
async def cargar(g,files):
    await g.wait_for_selector('#impX',state='attached',timeout=30000); await g.set_input_files('#impX',files); await g.wait_for_function("document.querySelector('#impRep')&&/Listo/.test(document.querySelector('#impRep').textContent)",timeout=90000)
import os
UP=os.environ.get('HSR_ARCHIVOS','archivos/') # carpeta con tu plantilla y tu Excel de builds
if not UP.endswith('/'): UP+='/'
FILES=[UP+'plantilla_inicial_4.7.xlsx',UP+'hsr_builds_2026-11-29.xlsx']
