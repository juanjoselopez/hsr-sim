# Puesta en marcha con la plantilla 4.8: base vacía y base que ya tenía la 4.7.
import sys,time; sys.path.insert(0,'test'); from web import *
N='./tmp/plantilla_inicial_4.8.xlsx'; H='./dist/simulador-hsr.html'
async def estado(g,t):
    print('##',t,await g.evaluate("({v:D.versions.map(v=>v.version).join(),pj:D.chars.length,conos:D.lcs.length,ene:D.enemies.length,salas:D.scenarios.length,vig:D.scenarios.filter(s=>s.current).map(s=>s.key).join(' '),builds:DBX.rows('builds').length,err:HSR.DB.errors.length})"),g.errs); g.errs.clear()
async def sim(g,team,key):
    await g.click('#nav button[data-t=sim]'); await g.evaluate("([t,k])=>{ loadTeam(t); loadScen(k); }",[team,key]); await g.wait_for_timeout(200); t=time.time(); await g.click('#run'); await g.wait_for_function("document.querySelector('#t-res').classList.contains('on')",timeout=120000); x=await g.inner_text('#t-res'); print('  ',team[0],key,round(time.time()-t,1),'s |',x[:330].replace('\n',' | '),g.errs); g.errs.clear()
async def main():
    async with async_playwright() as p:
        b,g=await abrir(p,html=H); print((await g.inner_text('#t-data'))[:160].replace('\n',' ')); await cargar(g,[N,FILES[1]]); await estado(g,'base vacía + 4.8'); print((await g.inner_text('#impRep'))[:900].replace('\n',' | ') if await g.query_selector('#impRep') else '')
        await g.click('#nav button[data-t=data]'); await g.screenshot(path='tmp/d48.png'); 
        for t,k in [(['Evernight','Cyrene','Robin • Summeretto','Hyacine'],'1037-moc-1'),(['Evernight','Cyrene','Robin • Summeretto','Hyacine'],'12-aa-2'),(['Ellen','Astra Yao','Robin • Summeretto','Huohuo'],'12-aa-1'),(['Ellen','Astra Yao','Robin • Summeretto','Huohuo'],'12-aa-4'),(['Acheron','Robin • Summeretto','Silver Wolf','Gallagher'],'11-aa-2'),(['Himeko • Nova','Robin','Tribbie','Huohuo'],'2028-pf-1'),(['Firefly','Trailblazer • Harmony','Ruan Mei','Gallagher'],'3022-as-3'),(['Ellen','Astra Yao','Robin • Summeretto','Huohuo'],'3023-as-2')]: await sim(g,t,k)
        await g.screenshot(path='tmp/r48.png')
        await g.click('#nav button[data-t=cat]'); await g.evaluate("showChar('1514',0,false)"); await g.wait_for_timeout(300); await g.screenshot(path='tmp/c48.png',full_page=True); print('cat',(await g.inner_text('#catDetail'))[:300].replace('\n',' | '),g.errs)
        await g.click('#nav button[data-t=ene]'); await g.wait_for_timeout(400); await g.screenshot(path='tmp/e48.png'); print('ene',(await g.inner_text('#t-ene'))[:500].replace('\n',' | '),g.errs); await b.close()
        b,g=await abrir(p,html=H); await cargar(g,FILES); await estado(g,'4.7'); await cargar(g,[N]); await estado(g,'4.7 → 4.8')
        print(await g.evaluate("(()=>{ const k={}; D.scenarios.forEach(s=>{ const w=s.waves.flat().map(e=>e.pool?e.pool.length:Math.round(e.hp/1e5)/10+'M').join('+'); if(/aa|1035|2026/.test(s.key)) k[s.key]=[s.current,s.nodeName,w]; }); return JSON.stringify(k); })()")); await b.close()
asyncio.run(main())
