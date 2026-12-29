# Equipo del video (Acheron) en la app: búsqueda jugada a jugada, guion de la run y Excel.
import sys,time; sys.path.insert(0,'test'); from web import *
N='./tmp/plantilla_inicial_4.8.xlsx'; H='./dist/simulador-hsr.html'
async def main():
    async with async_playwright() as p:
        b,g=await abrir(p,html=H); await cargar(g,[N,FILES[1]])
        await g.click('#nav button[data-t=sim]'); await g.evaluate("([t,k])=>{ loadTeam(t); loadScen(k); }",[['Acheron','Robin • Summeretto','Silver Wolf','Gallagher'],'1037-moc-2']); await g.wait_for_timeout(300)
        t=time.time(); await g.click('#run'); await g.wait_for_function("!document.querySelector('#run').disabled",timeout=200000); print('s',round(time.time()-t))
        print((await g.inner_text('#t-res'))[:3500]); await g.screenshot(path='tmp/r52.png',full_page=True)
        async with g.expect_download() as d: await g.click('#xlsSim')
        x=await d.value; await x.save_as('tmp/sim52.xlsx'); print('errores',g.errs); await b.close()
asyncio.run(main())
