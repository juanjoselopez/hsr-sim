import sys,time; sys.path.insert(0,'test'); from web import *
async def main():
    async with async_playwright() as p:
        b,g=await abrir(p); await cargar(g,FILES); keys=await g.evaluate("SCEN.map(s=>[s.key,s.mode])"); print(keys)
        pf=[k for k,m in keys if m=='pf'][0]; asx=[k for k,m in keys if m=='as'][0]
        for team,key in [(['Acheron','Robin • Summeretto','Silver Wolf','Gallagher'],'11-aa-2'),(['Himeko • Nova','Robin','Tribbie','Huohuo'],pf),(['Firefly','Trailblazer • Harmony','Ruan Mei','Gallagher'],asx),(['Sparxie','Yao Guang','Aeon ★ Aha','Aventurine • Waveflair'],'1037-moc-2')]:
            await g.click('#nav button[data-t=sim]'); await g.evaluate("([t,k])=>{ loadTeam(t); loadScen(k); }",[team,key]); await g.wait_for_timeout(200)
            t=time.time(); await g.click('#run'); await g.wait_for_function("document.querySelector('#t-res').classList.contains('on')",timeout=90000); x=await g.inner_text('#t-res'); print('\n##',team,key,round(time.time()-t,1),'s'); print(x[:520].replace('\n',' | ')); i=x.find('Verdadero'); print(x[i:i+420].replace('\n',' | ')); print(g.errs); g.errs.clear()
        # verificación
        await g.click('#nav button[data-t=ver]'); await g.click('[data-vm=team]'); await g.wait_for_timeout(1500); print(len(await g.query_selector_all('.vf-a')),'acciones equipo'); await g.click('[data-vm=solo]'); await g.wait_for_timeout(800); await g.evaluate("()=>{ VF.id='1308'; VF.build=''; renderVerify(); }"); await g.wait_for_timeout(500)
        v=await g.evaluate("()=>{ const n=vfNum(VF.acts[0].hits[0].l); return n.cr||n.nc; }"); inp=(await g.query_selector_all('[data-vf]'))[0]; await inp.fill(str(int(v*0.9))); await inp.press('Tab'); await g.wait_for_timeout(200); await (await g.query_selector_all('.vf-d details summary'))[0].click(); await g.screenshot(path='tmp/v1.png',full_page=True); print(await g.evaluate("vfReport()")); print(g.errs)
        await g.set_viewport_size({'width':400,'height':860}); await g.click('#nav button[data-t=cat]'); await g.evaluate("showChar('1413',2,false)"); await g.wait_for_timeout(300); await g.screenshot(path='tmp/m1.png'); w=await g.evaluate("document.documentElement.scrollWidth"); print('ancho móvil',w)
        await g.evaluate("document.querySelectorAll('.seg button')[1].click()"); await g.wait_for_timeout(200); 
        await b.close()
asyncio.run(main())
