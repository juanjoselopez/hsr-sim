# Selectores de corrosión y plan de técnicas en la pestaña Simular.
import sys; sys.path.insert(0,'test'); from web import *
N='./tmp/plantilla_inicial_4.8.xlsx'; H='./dist/simulador-hsr.html'
async def main():
    async with async_playwright() as p:
        b,g=await abrir(p,html=H); await cargar(g,[N,FILES[1]]); await g.click('#nav button[data-t=sim]')
        await g.evaluate("([t,k])=>{ loadTeam(t); loadScen(k); }",[['Evanescia','Yao Guang','Aeon ★ Aha','Huohuo'],'1037-moc-3']); await g.wait_for_timeout(400)
        print(await g.input_value('#corroN'),await g.input_value('#corroA')); await g.evaluate("loadScen('1037-moc-1')"); print(await g.input_value('#corroN'),await g.input_value('#corroA')); await g.evaluate("loadScen('1037-moc-3')")
        await g.screenshot(path='tmp/r54b.png',full_page=True); print(g.errs); await b.close()
asyncio.run(main())
