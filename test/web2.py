import sys,time; sys.path.insert(0,'test'); from web import *
team=sys.argv[1].split(' / '); key=sys.argv[2]; tag=sys.argv[3]
async def main():
    async with async_playwright() as p:
        b,g=await abrir(p); await cargar(g,FILES); await g.click('#nav button[data-t=sim]')
        await g.evaluate("([t,k])=>{ loadTeam(t); loadScen(k); }",[team,key]); await g.wait_for_timeout(400); await g.screenshot(path=f'tmp/{tag}_sim.png',full_page=True)
        t=time.time(); await g.click('#run'); await g.wait_for_function("document.querySelector('#t-res').classList.contains('on')",timeout=90000); print('tiempo',round(time.time()-t,1))
        await g.wait_for_timeout(600); print((await g.inner_text('#t-res'))[:2600]); await g.screenshot(path=f'tmp/{tag}_res.png',full_page=True); print(g.errs[:8])
        async with g.expect_download(timeout=60000) as d: await g.click('#xlsSim')
        await (await d.value).save_as(f'tmp/{tag}.xlsx'); print(g.errs[:8]); await b.close()
asyncio.run(main())
