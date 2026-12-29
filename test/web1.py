import sys; sys.path.insert(0,'test'); from web import *
async def main():
    async with async_playwright() as p:
        b,g=await abrir(p); await cargar(g,FILES); print(await g.inner_text('#hdr')); print(g.errs[:6]); await g.click('#nav button[data-t=sim]'); await g.wait_for_timeout(500); await g.screenshot(path='tmp/s_sim.png',full_page=False)
        await g.click('#nav button[data-t=cat]'); await g.evaluate("showChar('1220',2,false)"); await g.wait_for_timeout(300); await g.screenshot(path='tmp/s_char.png'); await g.click('#nav button[data-t=ver]'); await g.wait_for_timeout(1500); await g.screenshot(path='tmp/s_ver.png'); print(g.errs[:8]); await b.close()
asyncio.run(main())
