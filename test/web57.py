# Arbitraje de Anomalías en la app: ciclos de 300/100, textos y Excel
import sys; sys.path.insert(0,'test'); from web import *
N='./tmp/plantilla_inicial_4.8.xlsx'; H='./dist/simulador-hsr.html'
async def main():
    async with async_playwright() as p:
        b,g=await abrir(p,html=H); er=[]; g.on('pageerror',lambda e:er.append(str(e))); await cargar(g,[N,FILES[1]])
        await g.click('#nav button[data-t=sim]'); await g.evaluate("([t,k])=>{ loadTeam(t); loadScen(k); }",[['Evanescia','Yao Guang','Aeon ★ Aha','Huohuo'],'12-aa-3']); await g.select_option('#prof','0'); print('ciclos',await g.input_value('#cycles'))
        await g.click('#run'); await g.wait_for_function("!document.querySelector('#run').disabled",timeout=300000); T=await g.inner_text('#t-res'); print(T[:260].replace('\n',' | '))
        print([l[:260] for l in T.split('\n') if any(q in l for q in('Furia','300 de valor','primeros 300','Comparada','salvo Exult'))])
        async with g.expect_download() as d: await g.click('#xlsSim')
        x=await d.value; await x.save_as('/tmp/sim57.xlsx'); print('errores',er); await b.close()
asyncio.run(main())
