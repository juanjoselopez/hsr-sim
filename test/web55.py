# Secuencia para jugar: variantes, marcar pasos, copiar, móvil y Excel (equipo de Acheron, nodo 2)
import sys,time; sys.path.insert(0,'test'); from web import *
N='./tmp/plantilla_inicial_4.8.xlsx'; H='./dist/simulador-hsr.html'
async def main():
    async with async_playwright() as p:
        b,g=await abrir(p,html=H); await cargar(g,[N,FILES[1]])
        await g.click('#nav button[data-t=sim]'); await g.evaluate("([t,k])=>{ loadTeam(t); const q=cur.team.find(z=>charById(z.id).name.includes('Aha')); if(q) q.eid=1; loadScen(k); }",[['Evanescia','Yao Guang','Aeon ★ Aha','Huohuo'],'1037-moc-3']); await g.wait_for_timeout(300)
        t=time.time(); await g.click('#run'); await g.wait_for_function("!document.querySelector('#run').disabled",timeout=300000); print('s',round(time.time()-t))
        print((await g.inner_text('#t-res'))[:900]); print('pasos',await g.evaluate("document.querySelectorAll('#sq .sq-t').length"))
        print(await g.evaluate("LAST.o.variantes.map(v=>v.id+' '+repartoTxt(v.suerte)).join(' || ')+' >> '+LAST.o.sel.id"))
        await g.click('#sq .sq-t >> nth=0'); print('marcado',await g.evaluate("document.querySelectorAll('#sq .sq-t.ok').length"))
        open('/tmp/sec_ach.txt','w').write(await g.evaluate("HSR.secuenciaTxt(LAST.det.secuencia,'x')"))
        await (await g.query_selector('#sq')).screenshot(path='tmp/sq.png')
        async with g.expect_download() as d: await g.click('#xlsSim')
        x=await d.value; await x.save_as('tmp/sim55.xlsx')
        o=await g.evaluate("LAST.o.variantes.find(v=>v.id!==LAST.o.sel.id).id"); await g.click(f'#sq [data-var={o}]'); await g.wait_for_timeout(1500); print('tras cambiar',await g.evaluate("LAST.o.sel.id+' '+document.querySelector('.kpi .v').textContent"))
        await g.set_viewport_size({'width':390,'height':844}); await g.wait_for_timeout(300); print('desborde',await g.evaluate("document.documentElement.scrollWidth")); await (await g.query_selector('#sq')).screenshot(path='tmp/sqm.png')
        print('errores',g.errs); await b.close()
asyncio.run(main())
